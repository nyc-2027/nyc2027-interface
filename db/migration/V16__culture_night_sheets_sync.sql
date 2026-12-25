-- Durable queue: registration writes succeed independently of Google availability.
create table public.culture_sheet_sync (
 registration_id uuid primary key references public.culture_registrations(id) on delete cascade,
 version bigint not null default 1,
 synced_version bigint not null default 0,
 attempts integer not null default 0,
 synced_at timestamptz,
 last_error text
);
create table public.culture_sheet_worker (
 id boolean primary key default true check(id),
 token uuid, expires_at timestamptz
);
insert into public.culture_sheet_worker(id) values(true);
alter table public.culture_sheet_sync enable row level security;
alter table public.culture_sheet_worker enable row level security;
revoke all on public.culture_sheet_sync, public.culture_sheet_worker from public, anon, authenticated;

create function public.queue_culture_sheet() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 insert into culture_sheet_sync(registration_id) values(new.id)
 on conflict(registration_id) do update set version=culture_sheet_sync.version+1;
 return new;
end $$;
create trigger culture_sheet_changed after insert or update of chapter_id,contact_name,phone,participants,script_vi,script_en,performance_order,cancelled_at
on public.culture_registrations for each row execute function public.queue_culture_sheet();
-- Backfill registrations made before this integration was installed.
insert into public.culture_sheet_sync(registration_id) select id from public.culture_registrations;

create function public.culture_sheets(p_action text,p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare lease uuid; items jsonb; result jsonb; changed integer;
begin
 if p_action='enqueue' then
  insert into culture_sheet_sync(registration_id) select id from culture_registrations
  on conflict(registration_id) do update set version=culture_sheet_sync.version+1;
  get diagnostics changed=row_count;
  return jsonb_build_object('queued',changed);
 elsif p_action='status' then
  select jsonb_build_object('pending',count(*) filter(where version>synced_version),
   'total',count(*),'lastSyncedAt',max(synced_at),
   'lastError',max(last_error) filter(where version>synced_version)) into result from culture_sheet_sync;
  return result;
 elsif p_action='claim' then
  lease:=gen_random_uuid();
  update culture_sheet_worker set token=lease,expires_at=clock_timestamp()+interval '180 seconds'
  where id and (token is null or expires_at<clock_timestamp());
  if not found then return jsonb_build_object('busy',true); end if;
  select coalesce(jsonb_agg(to_jsonb(batch)),'[]') into items from (
   select q.registration_id,q.version,c.name as chapter_name,public.culture_entry(r.id) as entry_data
   from culture_sheet_sync q join culture_registrations r on r.id=q.registration_id join culture_chapters c on c.id=r.chapter_id
   where q.version>q.synced_version order by q.synced_at nulls first,q.registration_id limit 50
  ) batch;
  return jsonb_build_object('token',lease,'items',items);
 elsif p_action in ('ack','fail','release') then
  perform 1 from culture_sheet_worker where id and token=(p_data->>'token')::uuid and expires_at>clock_timestamp() for update;
  if not found then raise exception 'SHEETS_LEASE_EXPIRED'; end if;
  if p_action='ack' then
   update culture_sheet_sync q set synced_version=greatest(q.synced_version,x.version),synced_at=now(),last_error=null,attempts=0
   from jsonb_to_recordset(p_data->'items') x(registration_id uuid,version bigint)
   where q.registration_id=x.registration_id and x.version<=q.version;
  elsif p_action='fail' then
   update culture_sheet_sync q set attempts=attempts+1,last_error=left(p_data->>'error',250)
   where registration_id in(select (x->>'registration_id')::uuid from jsonb_array_elements(p_data->'items') x);
  end if;
  update culture_sheet_worker set token=null,expires_at=null where id;
  return '{"ok":true}';
 else raise exception 'INVALID_SHEETS_ACTION'; end if;
end $$;
revoke all on function public.queue_culture_sheet(),public.culture_sheets(text,jsonb) from public,anon,authenticated;
grant execute on function public.culture_sheets(text,jsonb) to service_role;
notify pgrst,'reload schema';

-- SDG assignments can change independently of contact/narration fields.
create function public.queue_culture_allocation_sheet() returns trigger
language plpgsql security definer set search_path=pg_catalog,public as $$
declare rid uuid;
begin
 rid:=case when tg_op='DELETE' then old.registration_id else new.registration_id end;
 if exists(select 1 from public.culture_registrations where id=rid) then
  insert into public.culture_sheet_sync(registration_id) values(rid)
  on conflict(registration_id) do update set version=culture_sheet_sync.version+1;
 end if;
 return null;
end $$;
create trigger culture_allocation_sheet_changed after insert or delete on public.culture_allocations
for each row execute function public.queue_culture_allocation_sheet();
revoke all on function public.queue_culture_allocation_sheet() from public,anon,authenticated;
notify pgrst,'reload schema';
