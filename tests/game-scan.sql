-- Isolated DB after V6 and V10. Fixtures roll back.
\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_scan(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAILED: %',label; end if; end $$;
insert into public.game_players(id,contact,password_hash,full_name,public_name,chapter,checked_in_at) values
 ('66666666-6666-4666-a666-666666666666','scan-a@example.invalid','test','Scan A','Scan A','JCI A',now()),
 ('55555555-5555-4555-a555-555555555555','scan-b@example.invalid','test','Scan B','Scan B','JCI B',now()),
 ('44444444-4444-4444-a444-444444444444','scan-c@example.invalid','test','Scan C','Scan C','JCI B',now());
update public.game_challenges set status='ACTIVE' where id in ('M01','M02');
insert into public.game_qr(token,player_id,expires_at) values(repeat('d',64),'55555555-5555-4555-a555-555555555555',now()+interval '1 minute'),(repeat('e',64),'44444444-4444-4444-a444-444444444444',now()+interval '1 minute');
create temporary table feedback as select public.game_scan('66666666-6666-4666-a666-666666666666',jsonb_build_object('token',repeat('d',64))) as result;
select pg_temp.assert_scan((select result->>'pointsEarned'='40' and result->>'reason'='awarded' from feedback),'First connection reports 25 + 15 XP');
update feedback set result=public.game_scan('66666666-6666-4666-a666-666666666666',jsonb_build_object('token',repeat('d',64)));
select pg_temp.assert_scan((select result->>'pointsEarned'='0' and result->>'reason'='already_recorded' from feedback),'Duplicate connection reports zero XP');
update public.game_challenges set status='PAUSED' where id='M01';
update feedback set result=public.game_scan('66666666-6666-4666-a666-666666666666',jsonb_build_object('token',repeat('e',64)));
select pg_temp.assert_scan((select result->>'pointsEarned'='0' and result->>'reason'='no_new_progress' from feedback),'Same collected chapter with only M02 active adds no XP');
update public.game_challenges set status='ACTIVE',open_at=now()-interval '1 hour',close_at=now()+interval '1 hour',event_start=now()-interval '1 minute' where id='I01';
insert into public.game_qr(token,challenge_id,expires_at) values(repeat('f',64),'I01',now()+interval '1 minute');
update feedback set result=public.game_scan('66666666-6666-4666-a666-666666666666',jsonb_build_object('token',repeat('f',64)));
select pg_temp.assert_scan((select result->>'pointsEarned'='0' and result->>'reason'='late' and result->>'challengeId'='I01' from feedback),'Late event scan is explicitly zero XP');
delete from public.game_forms where player_id='66666666-6666-4666-a666-666666666666' and challenge_id='I01';
update public.game_challenges set event_start=now()+interval '16 minutes' where id='I01';
update feedback set result=public.game_scan('66666666-6666-4666-a666-666666666666',jsonb_build_object('token',repeat('f',64)));
select pg_temp.assert_scan((select result->>'pointsEarned'='30' and result->>'reason'='awarded' from feedback),'Early event scan reports exact 30 XP');
select pg_temp.assert_scan(not has_function_privilege('authenticated','public.game_scan(uuid,jsonb)','EXECUTE'),'Only backend can invoke scan RPC');
rollback;
