-- Raise the stage limit without changing existing registrations.
create or replace function public.culture_check_stage_performers() returns trigger
language plpgsql set search_path=pg_catalog,public as $$
begin
 if new.participants is null or new.participants not between 1 and 5 then
  raise exception 'INVALID';
 end if;
 return new;
end $$;

revoke all on function public.culture_check_stage_performers() from public,anon,authenticated;
notify pgrst,'reload schema';
