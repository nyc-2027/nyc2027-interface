-- Durable queue: registration writes succeed independently of Google availability.
create table public.registration_sheet_sync (
 registration_id text primary key references public.registrations(id) on delete cascade,
 version bigint not null default 1,
 synced_version bigint not null default 0,
 attempts integer not null default 0,
 synced_at timestamptz,
 last_error text
);
create table public.registration_sheet_worker (
 id boolean primary key default true check(id),
 token uuid, expires_at timestamptz
);
insert into public.registration_sheet_worker(id) values(true);
alter table public.registration_sheet_sync enable row level security;
alter table public.registration_sheet_worker enable row level security;
revoke all on public.registration_sheet_sync, public.registration_sheet_worker from anon, authenticated;

create function public.queue_registration_sheet() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into registration_sheet_sync(registration_id) values(new.id)
 on conflict(registration_id) do update set version=registration_sheet_sync.version+1;
 return new;
end $$;
create trigger registration_sheet_changed after insert or update of order_data,payment_data,status,receipt_path,reported_at,confirmed_at
on public.registrations for each row execute function public.queue_registration_sheet();
-- Backfill registrations made before this integration was installed.
insert into public.registration_sheet_sync(registration_id) select id from public.registrations;

create function public.registration_sheets(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=public as $$
declare lease uuid; items jsonb; result jsonb; changed integer;
begin
 if p_action='enqueue' then
  insert into registration_sheet_sync(registration_id) select id from registrations
  on conflict(registration_id) do update set version=registration_sheet_sync.version+1;
  get diagnostics changed=row_count;
  return jsonb_build_object('queued',changed);
 elsif p_action='status' then
  select jsonb_build_object('pending',count(*) filter(where version>synced_version),
   'total',count(*),'lastSyncedAt',max(synced_at),
   'lastError',max(last_error) filter(where version>synced_version)) into result from registration_sheet_sync;
  return result;
 elsif p_action='claim' then
  lease:=gen_random_uuid();
  update registration_sheet_worker set token=lease,expires_at=clock_timestamp()+interval '180 seconds'
  where id and (token is null or expires_at<clock_timestamp());
  if not found then return jsonb_build_object('busy',true); end if;
  select coalesce(jsonb_agg(to_jsonb(batch)),'[]') into items from (
   select q.registration_id,q.version,r.id,r.status,r.created_at,r.reported_at,r.receipt_path,r.order_data,r.payment_data
   from registration_sheet_sync q join registrations r on r.id=q.registration_id
   where q.version>q.synced_version order by q.synced_at nulls first,q.registration_id limit 50
  ) batch;
  return jsonb_build_object('token',lease,'items',items);
 elsif p_action in ('ack','fail','release') then
  perform 1 from registration_sheet_worker where id and token=(p_data->>'token')::uuid and expires_at>clock_timestamp() for update;
  if not found then raise exception 'SHEETS_LEASE_EXPIRED'; end if;
  if p_action='ack' then
   update registration_sheet_sync q set synced_version=greatest(q.synced_version,x.version),synced_at=now(),last_error=null,attempts=0
   from jsonb_to_recordset(p_data->'items') x(registration_id text,version bigint)
   where q.registration_id=x.registration_id and x.version<=q.version;
  elsif p_action='fail' then
   update registration_sheet_sync q set attempts=attempts+1,last_error=left(p_data->>'error',250)
   where registration_id in(select x->>'registration_id' from jsonb_array_elements(p_data->'items') x);
  end if;
  update registration_sheet_worker set token=null,expires_at=null where id;
  return '{"ok":true}';
 else raise exception 'INVALID_SHEETS_ACTION'; end if;
end $$;
revoke all on function public.queue_registration_sheet(),public.registration_sheets(text,jsonb) from public,anon,authenticated;
grant execute on function public.registration_sheets(text,jsonb) to service_role;
notify pgrst,'reload schema';
