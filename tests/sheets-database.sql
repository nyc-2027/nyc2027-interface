-- Isolated test DB after V1,V3,V8; all fixtures roll back.
\set ON_ERROR_STOP on
begin;
create function pg_temp.assert_sheets(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAILED: %',label; end if; end $$;
insert into public.registrations(id,order_data,payment_data,access_token_hash)
values('NYC27-AAAAAAAAAAAAAAAA','{}','{}','test');
select pg_temp.assert_sheets((select version=1 and synced_version=0 from public.registration_sheet_sync where registration_id='NYC27-AAAAAAAAAAAAAAAA'),'Insert queues a new registration');
create temporary table claimed as select public.registration_sheets('claim') as data;
select pg_temp.assert_sheets((select jsonb_array_length(data->'items')=1 from claimed),'Claim includes pending registration');
select pg_temp.assert_sheets((public.registration_sheets('claim')->>'busy')::boolean,'Only one worker can claim');
update public.registrations set status='confirmed' where id='NYC27-AAAAAAAAAAAAAAAA';
select public.registration_sheets('ack',jsonb_build_object('token',data->>'token','items',data->'items')) from claimed;
select pg_temp.assert_sheets((select version=2 and synced_version=1 from public.registration_sheet_sync where registration_id='NYC27-AAAAAAAAAAAAAAAA'),'Concurrent change remains pending after older version ack');
update claimed set data=public.registration_sheets('claim');
select pg_temp.assert_sheets((select data->'items'->0->>'status'='confirmed' from claimed),'Retry reads current DB status');
select public.registration_sheets('fail',jsonb_build_object('token',data->>'token','items',data->'items','error','test error')) from claimed;
select pg_temp.assert_sheets((select version>synced_version and attempts=1 and last_error='test error' from public.registration_sheet_sync where registration_id='NYC27-AAAAAAAAAAAAAAAA'),'Failure retains pending work');
update claimed set data=public.registration_sheets('claim');
select public.registration_sheets('ack',jsonb_build_object('token',data->>'token','items',data->'items')) from claimed;
select pg_temp.assert_sheets((public.registration_sheets('status')->>'pending')::int=0,'Success clears queue');
select public.registration_sheets('enqueue');
select pg_temp.assert_sheets((public.registration_sheets('status')->>'pending')::int=1,'Full resync requeues historical registration');
select pg_temp.assert_sheets(not has_function_privilege('anon','public.registration_sheets(text,jsonb)','EXECUTE'),'Public cannot run sync');
select pg_temp.assert_sheets(not has_table_privilege('authenticated','public.registration_sheet_sync','SELECT'),'Browser cannot read sync data');
rollback;
