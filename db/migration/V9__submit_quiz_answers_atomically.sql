-- Submit locally selected answers and score in one transaction/request.
-- Preserve V6 for Flyway checksums and retain quiz_answer for older clients.
create function public.game_submit_quiz(p_actor uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path=public as $$
declare attempt game_attempts; entry record; expired boolean; result jsonb;
begin
 perform pg_advisory_xact_lock(20270115);
 select * into attempt from game_attempts where player_id=p_actor and challenge_id=p_data->>'challenge';
 if not found then raise exception 'NO_ATTEMPT'; end if;
 expired:=attempt.finished_at is null and clock_timestamp()>=attempt.deadline;
 if attempt.finished_at is null and not expired then
  if jsonb_typeof(p_data->'answers') is distinct from 'object' then raise exception 'INVALID_ANSWER'; end if;
  for entry in select * from jsonb_each(p_data->'answers') loop
   if jsonb_typeof(entry.value)<>'number' or entry.value::text not in ('0','1','2','3')
    or not exists(select 1 from jsonb_array_elements(attempt.questions) q where q->>'id'=entry.key)
   then raise exception 'INVALID_ANSWER'; end if;
  end loop;
  update game_attempts set answers=p_data->'answers' where id=attempt.id;
 end if;
 -- game_run enforces account/check-in/finalization checks; any rejection rolls back the answers too.
 result:=public.game_run(p_actor,'quiz_finish',p_data-'answers',null);
 return result||jsonb_build_object('expired',expired);
end $$;
revoke all on function public.game_submit_quiz(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.game_submit_quiz(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
