-- Run AFTER V6 on an isolated PostgreSQL test database. All fixtures roll back.
\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_game(ok boolean, label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAILED: %',label; end if; end $$;
update public.game_settings set activation_deadline='2030-01-01',finalized=false,paused=false;
insert into public.game_players(id,contact,password_hash,full_name,public_name,chapter) values
 ('11111111-1111-4111-a111-111111111111','test-one@example.invalid','not-used','Player One','Player One','JCI Hà Nội'),
 ('22222222-2222-4222-a222-222222222222','test-two@example.invalid','not-used','Player Two','Player Two','JCI Thăng Long'),
 ('33333333-3333-4333-a333-333333333333','test-three@example.invalid','not-used','Player Three','Player Three','JCI Huế');
select pg_temp.assert_game((select sum(points)=50 from public.game_points where player_id='11111111-1111-4111-a111-111111111111'),'Activation gives 50');
select pg_temp.assert_game(not exists(select 1 from jsonb_array_elements(public.game_run('11111111-1111-4111-a111-111111111111','state')->'challenges') c where c->>'id'='T02' and c->>'name'<>'Mystery Challenge'),'Mystery content is hidden');
do $$ begin
 begin perform public.game_run('11111111-1111-4111-a111-111111111111','form','{"challenge":"P02","choice":"happy"}'); raise exception 'CHECKIN_NOT_BLOCKED';
 exception when others then if sqlerrm<>'CHECKIN_REQUIRED' then raise; end if; end;
end $$;
select public.game_run(null,'checkin','{"player":"11111111-1111-4111-a111-111111111111"}','admin@test.invalid');
select public.game_run(null,'checkin','{"player":"22222222-2222-4222-a222-222222222222"}','admin@test.invalid');
select public.game_run(null,'checkin','{"player":"33333333-3333-4333-a333-333333333333"}','admin@test.invalid');
update public.game_challenges set status='ACTIVE' where id in ('M01','M02','P02','T01','C01','C02','T02');
insert into public.game_qr(token,player_id,expires_at) values(repeat('a',64),'22222222-2222-4222-a222-222222222222',now()+interval '5 minutes');
select public.game_run('11111111-1111-4111-a111-111111111111','scan',jsonb_build_object('token',repeat('a',64)));
select public.game_run('11111111-1111-4111-a111-111111111111','scan',jsonb_build_object('token',repeat('a',64)));
select pg_temp.assert_game((select sum(points)=40 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id in ('M01','M02')),'No duplicate meet points');
select pg_temp.assert_game((select sum(points)=40 from public.game_points where player_id='22222222-2222-4222-a222-222222222222' and challenge_id in ('M01','M02')),'Connection awards both sides');
insert into public.game_qr(token,player_id,expires_at) values(repeat('f',64),'22222222-2222-4222-a222-222222222222',now()-interval '1 second');
do $$ begin
 begin perform public.game_run('11111111-1111-4111-a111-111111111111','scan',jsonb_build_object('token',repeat('f',64))); raise exception 'EXPIRED_QR_ACCEPTED';
 exception when others then if sqlerrm<>'QR_EXPIRED' then raise; end if; end;
end $$;
select public.game_run('11111111-1111-4111-a111-111111111111','form','{"challenge":"P02","choice":"tired","text":"Một buổi sáng với rất nhiều kết nối thú vị"}');
select pg_temp.assert_game((select sum(points)=30 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='P02'),'Mood awards 30 regardless of positivity');
select public.game_run('11111111-1111-4111-a111-111111111111','upload','{"challenge":"C01","path":"11111111-1111-4111-a111-111111111111/test.jpg","caption":"Một ngày rất vui tại sự kiện #NYC2027 #JCIVietnam #LeadingForImpact #ImpactorChallenge"}');
select pg_temp.assert_game((select sum(points)=50 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='C01'),'C01 full points');
select public.game_run('11111111-1111-4111-a111-111111111111','upload','{"challenge":"C02","path":"11111111-1111-4111-a111-111111111111/chain.jpg","caption":"Chain photo"}');
select pg_temp.assert_game((select count(*)=0 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='C02'),'Legendary does not award before approval');
select public.game_run(null,'review','{"player":"11111111-1111-4111-a111-111111111111","challenge":"C02","status":"APPROVED","reason":"Photo station"}','admin@test.invalid');
select public.game_run(null,'review','{"player":"11111111-1111-4111-a111-111111111111","challenge":"C02","status":"APPROVED","reason":"Second reviewer"}','admin@test.invalid');
select pg_temp.assert_game((select sum(points)=80 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='C02'),'Duplicate staff/review only awards once');
select public.game_run(null,'review','{"player":"11111111-1111-4111-a111-111111111111","challenge":"C02","status":"REJECTED","reason":"Invalid photo"}','admin@test.invalid');
select pg_temp.assert_game((select sum(points)=0 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='C02'),'Rejection records compensating transaction');
select pg_temp.assert_game((select count(*)=2 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='C02'),'Historical points retained');
insert into public.game_questions(challenge_id,prompt,choices,correct_index,published)
select 'A01','Question '||i,'["one","two","three","four"]'::jsonb,0,true from generate_series(1,5) i;
update public.game_challenges set status='ACTIVE' where id='A01';
select public.game_run('11111111-1111-4111-a111-111111111111','quiz_start','{"challenge":"A01"}');
select pg_temp.assert_game(not exists(select 1 from jsonb_array_elements(public.game_run('11111111-1111-4111-a111-111111111111','quiz_start','{"challenge":"A01"}')->'questions') q where q ? 'correct'),'Quiz hides correct answers');
select public.game_run('11111111-1111-4111-a111-111111111111','quiz_answer',jsonb_build_object('challenge','A01','question',q->>'id','answer',(q->>'correct')::integer)) from public.game_attempts a, jsonb_array_elements(a.questions) q where a.player_id='11111111-1111-4111-a111-111111111111' and a.challenge_id='A01';
select public.game_run('11111111-1111-4111-a111-111111111111','quiz_finish','{"challenge":"A01"}');
select public.game_run('11111111-1111-4111-a111-111111111111','quiz_finish','{"challenge":"A01"}');
select pg_temp.assert_game((select sum(points)=50 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='A01'),'Quiz 5/5 under 20 sec gives exactly 50 once');
select public.game_run('22222222-2222-4222-a222-222222222222','quiz_start','{"challenge":"A01"}');
update public.game_attempts set started_at=now()-interval '61 seconds',deadline=now()-interval '1 second' where player_id='22222222-2222-4222-a222-222222222222';
select public.game_run('22222222-2222-4222-a222-222222222222','state');
select pg_temp.assert_game((select finished_at is not null and correct_count=0 from public.game_attempts where player_id='22222222-2222-4222-a222-222222222222'),'Reconnect settles expired quiz');
update public.game_challenges set status='ACTIVE',open_at=now()-interval '1 hour',close_at=now()+interval '1 hour',event_start=now()+interval '16 minutes' where id='I01';
insert into public.game_qr(token,challenge_id,expires_at) values(repeat('b',64),'I01',now()+interval '60 seconds');
select public.game_run('11111111-1111-4111-a111-111111111111','scan',jsonb_build_object('token',repeat('b',64)));
select public.game_run('11111111-1111-4111-a111-111111111111','scan',jsonb_build_object('token',repeat('b',64)));
select pg_temp.assert_game((select sum(points)=30 from public.game_points where player_id='11111111-1111-4111-a111-111111111111' and challenge_id='I01'),'Early arrival scores 30 once');
select public.game_run(null,'finalize','{}','admin@test.invalid');
select pg_temp.assert_game((select finalized from public.game_settings where id),'Finalization snapshot');
do $$ begin
 begin perform public.game_run('11111111-1111-4111-a111-111111111111','form','{"challenge":"T01","choice":"training"}'); raise exception 'FINALIZE_NOT_BLOCKED';
 exception when others then if sqlerrm<>'FINALIZED' then raise; end if; end;
end $$;
select pg_temp.assert_game(not has_table_privilege('anon','public.game_players','SELECT'),'Anonymous cannot read contacts');
select pg_temp.assert_game(not has_function_privilege('authenticated','public.game_run(uuid,text,jsonb,text)','EXECUTE'),'Browser cannot call scoring RPC');
select pg_temp.assert_game(has_function_privilege('service_role','public.game_run(uuid,text,jsonb,text)','EXECUTE'),'Backend can call scoring RPC');
rollback;
