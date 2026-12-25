-- Keep the existing transactional admin/editor behaviour private. Only the new
-- entry point is exposed to the application service role.
alter function public.culture_run(text,jsonb,text,text) rename to culture_run_internal;
revoke all on function public.culture_run_internal(text,jsonb,text,text) from public,anon,authenticated,service_role;

create function public.culture_run(p_action text,p_data jsonb default '{}',p_hash text default null,p_admin text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
declare cfg public.culture_settings; goals integer[]; requested integer; cid integer;
begin
 if p_action='register' then
  -- The same lock is held through random selection AND the original insertion.
  -- Concurrent chapters therefore draw from the latest committed available pool.
  select * into cfg from public.culture_settings where id for update;
  if not cfg.enabled or (cfg.opens_at is not null and now()<cfg.opens_at) or (cfg.closes_at is not null and now()>=cfg.closes_at) then raise exception 'CLOSED'; end if;
  if jsonb_typeof(p_data->'sdg_count') is distinct from 'number' or
     (p_data->>'sdg_count') !~ '^[123]$' or p_data ? 'sdgs' then raise exception 'INVALID'; end if;
  requested:=(p_data->>'sdg_count')::integer;
  cid:=(p_data->>'chapter_id')::integer;
  if exists(select 1 from public.culture_registrations where chapter_id=cid and cancelled_at is null) then raise exception 'CHAPTER_REGISTERED'; end if;
  select array_agg(sdg_id order by sdg_id) into goals from (
   select g.sdg_id from generate_series(1,17) g(sdg_id)
   where not exists(select 1 from public.culture_allocations a where a.sdg_id=g.sdg_id)
   order by random() limit requested
  ) draw;
  if coalesce(cardinality(goals),0)<>requested then raise exception 'SDG_UNAVAILABLE'; end if;
  p_data:=(p_data-'sdg_count') || jsonb_build_object('sdgs',to_jsonb(goals));
 end if;
 return public.culture_run_internal(p_action,p_data,p_hash,p_admin);
end $$;

revoke all on function public.culture_run(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.culture_run(text,jsonb,text,text) to service_role;
notify pgrst,'reload schema';
