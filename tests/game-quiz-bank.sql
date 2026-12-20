-- Run after V6 + V7 on an isolated empty test database. Fixtures roll back.
\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_bank(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAILED: %',label; end if; end $$;
select pg_temp.assert_bank((select count(*)=20 from public.game_questions),'20 seeded questions');
select pg_temp.assert_bank((select count(*)=2 from (select challenge_id from public.game_questions where published group by challenge_id having count(*)=10) q),'10 published questions per quiz');
select pg_temp.assert_bank(not exists(select 1 from public.game_questions q where length(trim(prompt))=0 or prompt not like '% / %' or (select count(distinct value) from jsonb_array_elements_text(q.choices))<>4 or jsonb_typeof(q.choices->q.correct_index)<>'string'),'Bilingual prompts, four distinct choices, valid answer');
select pg_temp.assert_bank((select bool_and(status='LOCKED') from public.game_challenges where id in ('A01','A02')),'Seeding does not open quizzes');
\ir ../db/migration/V7__impactor_quiz_bank.sql
select pg_temp.assert_bank((select count(*)=20 from public.game_questions),'Rerunning does not duplicate questions');
insert into public.game_players(id,contact,password_hash,full_name,public_name,chapter,checked_in_at)
values('77777777-7777-4777-a777-777777777777','quiz-bank@example.invalid','unused','Quiz Test','Quiz Test','JCI Test',now());
update public.game_challenges set status='ACTIVE' where id='A01';
select public.game_run('77777777-7777-4777-a777-777777777777','quiz_start','{"challenge":"A01"}');
select pg_temp.assert_bank((select jsonb_array_length(questions)=5 from public.game_attempts where player_id='77777777-7777-4777-a777-777777777777'),'Quiz draws five from the seeded bank');
select pg_temp.assert_bank(not exists(select 1 from jsonb_array_elements(public.game_run('77777777-7777-4777-a777-777777777777','quiz_start','{"challenge":"A01"}')->'questions') q where q ? 'correct' or q ? 'correct_index'),'Answer key is not returned to players');
-- Deliberately remove the bank in this rolled-back test to prove guards prevent reseeding.
delete from public.game_questions;
\ir ../db/migration/V7__impactor_quiz_bank.sql
select pg_temp.assert_bank(not exists(select 1 from public.game_questions where challenge_id='A01'),'Started quiz is not changed');
select pg_temp.assert_bank((select count(*)=10 from public.game_questions where challenge_id='A02'),'Unstarted quiz still receives seeds');
delete from public.game_questions;
update public.game_settings set finalized=true;
\ir ../db/migration/V7__impactor_quiz_bank.sql
select pg_temp.assert_bank(not exists(select 1 from public.game_questions),'Finalized game is not changed');
rollback;
