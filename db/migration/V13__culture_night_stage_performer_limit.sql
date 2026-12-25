-- Preserve existing registrations while enforcing the revised stage limit.
-- Only participant-count changes are checked so legacy entries can still save
-- narration, be cancelled or have their management code rotated by the COC.
create function public.culture_check_stage_performers() returns trigger
language plpgsql set search_path=pg_catalog,public as $$
begin
 if new.participants is null or new.participants not between 1 and 3 then
  raise exception 'INVALID';
 end if;
 return new;
end $$;

create trigger culture_stage_performer_limit
before insert or update of participants on public.culture_registrations
for each row execute function public.culture_check_stage_performers();

revoke all on function public.culture_check_stage_performers() from public,anon,authenticated;
notify pgrst,'reload schema';
