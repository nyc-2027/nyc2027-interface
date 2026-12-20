-- Isolated database after V6,V10,V11. Fixtures roll back.
\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_hall(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAILED: %',label; end if; end $$;
insert into public.game_players(id,contact,password_hash,full_name,public_name,chapter,checked_in_at) values
 ('33333333-3333-4333-a333-333333333339','hall@example.invalid','test','Hall Test','Hall Test','JCI Test',now());
create temporary table hall as select public.game_hall_qr('I01','admin@test.invalid') as qr;
select pg_temp.assert_hall((select qr->>'token'=public.game_hall_qr('I01','admin@test.invalid')->>'token' and qr->>'expiresAt' is null from hall),'Hall QR persists across requests and has no expiry');
select pg_temp.assert_hall((select qr->>'token'=public.game_run(null,'event_qr','{"challenge":"I01"}','admin@test.invalid')->>'token' from hall),'Existing admin action also returns the persistent QR');
select pg_temp.assert_hall((select qr->>'token'<>public.game_hall_qr('I02','admin@test.invalid')->>'token' from hall),'Different challenges have distinct QR');
select pg_temp.assert_hall((select count(*)=1 from public.game_qr where challenge_id='I01' and expires_at='infinity'),'One persistent QR per challenge');
select public.game_run(null,'challenge','{"challenge":"I01","status":"ACTIVE","open_at":null,"close_at":null,"event_start":null}','admin@test.invalid');
select pg_temp.assert_hall((select status='ACTIVE' and event_start is null from public.game_challenges where id='I01'),'Challenge can open without scheduling');
create temporary table outcome as select public.game_scan('33333333-3333-4333-a333-333333333339',jsonb_build_object('token',qr->>'token')) as result from hall;
select pg_temp.assert_hall((select result->>'pointsEarned'='30' from outcome),'First untimed scan earns full XP');
update outcome set result=public.game_scan('33333333-3333-4333-a333-333333333339',jsonb_build_object('token',(select qr->>'token' from hall)));
select pg_temp.assert_hall((select result->>'pointsEarned'='0' and result->>'reason'='already_recorded' from outcome),'Printed QR never awards twice');
update public.game_challenges set status='CLOSED' where id='I01';
do $$ begin
 begin perform public.game_scan('33333333-3333-4333-a333-333333333339',jsonb_build_object('token',(select qr->>'token' from hall)));raise exception 'CLOSED_ALLOWED';
 exception when others then if sqlerrm<>'NOT_OPEN' then raise; end if; end;
end $$;
update public.game_challenges set status='ACTIVE' where id='I01';
select pg_temp.assert_hall((select qr->>'token'=public.game_hall_qr('I01','admin@test.invalid')->>'token' from hall),'Closing/reopening preserves the printed token');
select pg_temp.assert_hall((public.game_run('33333333-3333-4333-a333-333333333339','my_qr')->>'expiresAt')::timestamptz<'infinity'::timestamptz,'Personal QR still expires');
select pg_temp.assert_hall(not has_function_privilege('authenticated','public.game_hall_qr(text,text)','EXECUTE'),'Browser cannot create hall codes');
rollback;
