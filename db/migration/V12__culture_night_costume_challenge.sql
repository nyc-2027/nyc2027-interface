-- Culture Night is isolated from event ticketing and the Impactor Challenge.
create table public.culture_chapters (
 id integer primary key check(id between 1 and 17), name text not null unique,
 logo_url text check(logo_url is null or length(logo_url)<=1000)
);
insert into public.culture_chapters(id,name,logo_url) values
 (1,'JCI East Saigon',null),(2,'JCI South Saigon',null),(3,'JCI Central Saigon',null),(4,'JCI Hà Nội',null),
 (5,'JCI Khánh Hoà',null),(6,'JCI Đà Nẵng',null),(7,'JCI Đà Lạt',null),(8,'JCI Hải Phòng',null),
 (9,'JCI Thăng Long','/images/logo_ThangLong.png'),(10,'JCI Huế',null),(11,'JCI Bình Thuận',null),
 (12,'JCI Wonder Woman',null),(13,'JCI Grace',null),(14,'JCI Cần Thơ',null),(15,'JCI Trevi',null),(16,'JCI Hội An',null),(17,'JCI Green',null);
create table public.culture_settings (
 id boolean primary key default true check(id), enabled boolean not null default true,
 opens_at timestamptz, closes_at timestamptz, rehearsal_at timestamptz,
 scoring_confirmed boolean not null default false, version bigint not null default 1,
 check(opens_at is null or closes_at is null or opens_at<closes_at)
);
insert into public.culture_settings(id) values(true);
create table public.culture_registrations (
 id uuid primary key default gen_random_uuid(), chapter_id integer not null references public.culture_chapters,
 contact_name text not null check(length(trim(contact_name)) between 1 and 120),
 phone text not null check(phone ~ '^[+0-9 ()-]{8,30}$' and length(regexp_replace(phone,'[^0-9]','','g'))>=8),
 participants integer not null check(participants>=1),
 edit_token_hash text not null check(edit_token_hash ~ '^[a-f0-9]{64}$'),
 script_vi text not null default '' check(length(script_vi)<=20000),
 script_en text not null default '' check(length(script_en)<=20000),
 performance_order integer not null check(performance_order>=1),
 rules_version text not null, consent_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), cancelled_at timestamptz
);
create unique index culture_one_active_chapter on public.culture_registrations(chapter_id) where cancelled_at is null;
create table public.culture_allocations (
 sdg_id integer primary key check(sdg_id between 1 and 17),
 registration_id uuid not null references public.culture_registrations(id) on delete cascade
);
create index culture_allocations_registration on public.culture_allocations(registration_id);
create table public.culture_audit (
 id bigint generated always as identity primary key, actor text not null, action text not null,
 registration_id uuid references public.culture_registrations, created_at timestamptz not null default now(),
 data jsonb not null default '{}'::jsonb
);
alter table public.culture_chapters enable row level security;
alter table public.culture_settings enable row level security;
alter table public.culture_registrations enable row level security;
alter table public.culture_allocations enable row level security;
alter table public.culture_audit enable row level security;
revoke all on public.culture_chapters,public.culture_settings,public.culture_registrations,public.culture_allocations,public.culture_audit from public,anon,authenticated;

create function public.culture_public_state() returns jsonb
language sql stable security definer set search_path=pg_catalog,public as $$
 select jsonb_build_object(
 'settings',(select to_jsonb(s)-'id' from public.culture_settings s where id),
 'chapters',(select coalesce(jsonb_agg(to_jsonb(c) order by c.id),'[]') from public.culture_chapters c),
 'allocations',(select coalesce(jsonb_agg(jsonb_build_object('sdg_id',a.sdg_id,'chapter_id',r.chapter_id) order by a.sdg_id),'[]') from public.culture_allocations a join public.culture_registrations r on r.id=a.registration_id where r.cancelled_at is null),
 'server_time',now());
$$;
create function public.culture_entry(p_id uuid) returns jsonb
language sql stable security definer set search_path=pg_catalog,public as $$
 select (to_jsonb(r)-'edit_token_hash') || jsonb_build_object('sdgs',(select coalesce(jsonb_agg(sdg_id order by sdg_id),'[]') from public.culture_allocations where registration_id=r.id))
 from public.culture_registrations r where r.id=p_id;
$$;

create function public.culture_run(p_action text,p_data jsonb default '{}',p_hash text default null,p_admin text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare cfg public.culture_settings; r public.culture_registrations; goals integer[]; rid uuid; cid integer; item jsonb; n integer; result jsonb;
begin
 if p_action='public' then return public.culture_public_state(); end if;
 if p_action like 'admin_%' and coalesce(length(trim(p_admin)),0)=0 then raise exception 'UNAUTHORIZED'; end if;
 if p_action='admin_state' then
  return public.culture_public_state() || jsonb_build_object('entries',(select coalesce(jsonb_agg(public.culture_entry(id) order by cancelled_at nulls first,performance_order,created_at),'[]') from public.culture_registrations));
 end if;
 -- This one-row lock serializes every mutation, including settings, admin changes,
 -- cancellation and registration. Unique indexes independently enforce ownership.
 select * into cfg from public.culture_settings where id for update;
 if p_action='register' then
  if not cfg.enabled or (cfg.opens_at is not null and now()<cfg.opens_at) or (cfg.closes_at is not null and now()>=cfg.closes_at) then raise exception 'CLOSED'; end if;
  if p_data->>'consent' is distinct from 'true' or p_data->>'rules_version' is distinct from '2026-12-25' or p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'INVALID'; end if;
  cid:=(p_data->>'chapter_id')::integer;
  if exists(select 1 from public.culture_registrations where chapter_id=cid and cancelled_at is null) then raise exception 'CHAPTER_REGISTERED'; end if;
 elsif p_action in ('private','script') then
  rid:=(p_data->>'id')::uuid;
  select * into r from public.culture_registrations where id=rid and cancelled_at is null and edit_token_hash=p_hash;
  if not found then raise exception 'UNAUTHORIZED'; end if;
  if p_action='private' then return public.culture_entry(rid); end if;
  if p_data->>'script_vi' is null or p_data->>'script_en' is null then raise exception 'INVALID'; end if;
  update public.culture_registrations set script_vi=trim(p_data->>'script_vi'),script_en=trim(p_data->>'script_en'),updated_at=now() where id=rid;
 elsif p_action in ('admin_update','admin_cancel','admin_rotate') then
  rid:=(p_data->>'id')::uuid;
  select * into r from public.culture_registrations where id=rid and cancelled_at is null for update;
  if not found then raise exception 'INVALID'; end if;
  if p_action='admin_cancel' then
   delete from public.culture_allocations where registration_id=rid;
   update public.culture_registrations set cancelled_at=now(),updated_at=now() where id=rid;
  elsif p_action='admin_rotate' then
   if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'INVALID'; end if;
   update public.culture_registrations set edit_token_hash=p_hash,updated_at=now() where id=rid;
  end if;
 elsif p_action='admin_settings' then
  update public.culture_settings set enabled=(p_data->>'enabled')::boolean,opens_at=(p_data->>'opens_at')::timestamptz,closes_at=(p_data->>'closes_at')::timestamptz,rehearsal_at=(p_data->>'rehearsal_at')::timestamptz,scoring_confirmed=(p_data->>'scoring_confirmed')::boolean where id;
 elsif p_action='admin_chapter' then
  if p_data->>'logo_url' is not null and p_data->>'logo_url' !~ '^(https://|/images/)' then raise exception 'INVALID'; end if;
  update public.culture_chapters set logo_url=nullif(p_data->>'logo_url','') where id=(p_data->>'chapter_id')::integer;
  if not found then raise exception 'INVALID'; end if;
 elsif p_action='admin_order' then
  if jsonb_typeof(p_data->'ids') is distinct from 'array' then raise exception 'INVALID'; end if;
  if jsonb_array_length(p_data->'ids')<>(select count(*) from public.culture_registrations where cancelled_at is null) or
     jsonb_array_length(p_data->'ids')<>(select count(distinct value) from jsonb_array_elements_text(p_data->'ids')) or
     exists(select 1 from jsonb_array_elements_text(p_data->'ids') x where not exists(select 1 from public.culture_registrations where id=x.value::uuid and cancelled_at is null)) then raise exception 'INVALID'; end if;
  n:=0;
  for item in select value from jsonb_array_elements(p_data->'ids') loop
   n:=n+1; update public.culture_registrations set performance_order=n,updated_at=now() where id=(item#>>'{}')::uuid;
  end loop;
 else raise exception 'INVALID'; end if;
 if p_action in ('register','admin_update') then
  if jsonb_typeof(p_data->'sdgs') is distinct from 'array' then raise exception 'INVALID'; end if;
  select array_agg(value::integer order by value::integer) into goals from jsonb_array_elements_text(p_data->'sdgs');
  if coalesce(cardinality(goals),0) not between 1 and 3 or exists(select 1 from unnest(goals) g where g not between 1 and 17) or (select count(distinct g) from unnest(goals) g)<>cardinality(goals) then raise exception 'INVALID'; end if;
  if exists(select 1 from public.culture_allocations where sdg_id=any(goals) and (rid is null or registration_id<>rid)) then raise exception 'SDG_TAKEN'; end if;
  if p_action='register' then
   insert into public.culture_registrations(chapter_id,contact_name,phone,participants,edit_token_hash,performance_order,rules_version)
   values(cid,trim(p_data->>'contact_name'),trim(p_data->>'phone'),(p_data->>'participants')::integer,p_hash,(select coalesce(max(performance_order),0)+1 from public.culture_registrations where cancelled_at is null),'2026-12-25') returning id into rid;
  else
   if p_data->>'script_vi' is null or p_data->>'script_en' is null then raise exception 'INVALID'; end if;
   update public.culture_registrations set contact_name=trim(p_data->>'contact_name'),phone=trim(p_data->>'phone'),participants=(p_data->>'participants')::integer,script_vi=trim(p_data->>'script_vi'),script_en=trim(p_data->>'script_en'),updated_at=now() where id=rid;
   delete from public.culture_allocations where registration_id=rid;
  end if;
  insert into public.culture_allocations(sdg_id,registration_id) select g,rid from unnest(goals) g;
 end if;
 if p_admin is not null then insert into public.culture_audit(actor,action,registration_id,data) values(p_admin,p_action,rid,jsonb_build_object('sdgs',goals,'chapter_id',p_data->'chapter_id')); end if;
 update public.culture_settings set version=version+1 where id;
 if p_action in ('register','private','script','admin_rotate') then return public.culture_entry(rid); end if;
 return public.culture_public_state();
end $$;
revoke all on function public.culture_public_state(),public.culture_entry(uuid),public.culture_run(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.culture_run(text,jsonb,text,text) to service_role;
notify pgrst,'reload schema';
