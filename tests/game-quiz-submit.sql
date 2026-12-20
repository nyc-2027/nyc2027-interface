-- Run on isolated DB after V6,V7,V9. Never against production.
\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_quiz(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAILED: %',label; end if; end $$;
insert into public.game_players(id,contact,password_hash,full_name,public_name,chapter,checked_in_at) values
 ('99999999-9999-4999-a999-999999999999','quiz-submit@example.invalid','test','Quiz Test','Quiz Test','JCI Test',now()),
 ('88888888-8888-4888-a888-888888888888','quiz-expired@example.invalid','test','Late Test','Late Test','JCI Test',now());
update public.game_challenges set status='ACTIVE' where id='A01';
select public.game_run('99999999-9999-4999-a999-999999999999','quiz_start','{"challenge":"A01"}');
-- Invalid payload rolls back all changes, including valid answers in the same request.
do $$ begin
 begin perform public.game_submit_quiz('99999999-9999-4999-a999-999999999999','{"challenge":"A01","answers":{"fake-question":0}}');raise exception 'ACCEPTED_INVALID';
 exception when others then if sqlerrm<>'INVALID_ANSWER' then raise; end if; end;
end $$;
select pg_temp.assert_quiz((select answers='{}'::jsonb and finished_at is null from public.game_attempts where player_id='99999999-9999-4999-a999-999999999999'),'Invalid submission leaves attempt untouched');
select public.game_submit_quiz(player_id,jsonb_build_object('challenge','A01','answers',(select jsonb_object_agg(q->>'id',q->'correct') from jsonb_array_elements(questions) q))) from public.game_attempts where player_id='99999999-9999-4999-a999-999999999999';
select pg_temp.assert_quiz((select correct_count=5 and finished_at is not null from public.game_attempts where player_id='99999999-9999-4999-a999-999999999999'),'One request saves and scores five answers');
select public.game_submit_quiz('99999999-9999-4999-a999-999999999999','{"challenge":"A01","answers":{}}');
select pg_temp.assert_quiz((select sum(points)=50 and count(*)=1 from public.game_points where player_id='99999999-9999-4999-a999-999999999999' and challenge_id='A01'),'Retry cannot overwrite score or award twice');
select public.game_run('88888888-8888-4888-a888-888888888888','quiz_start','{"challenge":"A01"}');
update public.game_attempts set deadline=now()-interval '1 second' where player_id='88888888-8888-4888-a888-888888888888';
select public.game_submit_quiz(player_id,jsonb_build_object('challenge','A01','answers',(select jsonb_object_agg(q->>'id',q->'correct') from jsonb_array_elements(questions) q))) from public.game_attempts where player_id='88888888-8888-4888-a888-888888888888';
select pg_temp.assert_quiz((select correct_count=0 and answers='{}'::jsonb from public.game_attempts where player_id='88888888-8888-4888-a888-888888888888'),'Late answers never score');
select pg_temp.assert_quiz(not has_function_privilege('anon','public.game_submit_quiz(uuid,jsonb)','EXECUTE'),'Browser cannot bypass game API');
rollback;
