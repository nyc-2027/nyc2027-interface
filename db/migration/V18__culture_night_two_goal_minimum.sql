-- Revised rules: new registrations and SDG edits require 2–3 goals.
-- Existing selections remain intact; narration, cancellation and token rotation
-- still work for legacy entries with one SDG. Presentation limit is now 2 minutes.
create or replace function public.culture_run(p_action text,p_data jsonb default '{}',p_hash text default null,p_admin text default null) returns jsonb
language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if p_action in ('register','admin_update') then
  if p_data ? 'sdg_count' or jsonb_typeof(p_data->'sdgs') is distinct from 'array' then raise exception 'INVALID'; end if;
  if jsonb_array_length(p_data->'sdgs') not between 2 and 3 then raise exception 'INVALID'; end if;
  if exists(select 1 from jsonb_array_elements(p_data->'sdgs') as elements(item)
    where jsonb_typeof(item) is distinct from 'number' or (item#>>'{}') !~ '^([1-9]|1[0-7])$') then raise exception 'INVALID'; end if;
 end if;
 -- The internal writer checks distinct goals, consent, chapter uniqueness and
 -- registration windows, then commits the exact selections atomically.
 return public.culture_run_internal(p_action,p_data,p_hash,p_admin);
end $$;
revoke all on function public.culture_run(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.culture_run(text,jsonb,text,text) to service_role;
notify pgrst,'reload schema';
