-- One persistent, printable token per hall challenge. Personal QR remains short-lived.
create unique index game_qr_printable_event on public.game_qr(challenge_id)
where challenge_id is not null and expires_at='infinity'::timestamptz;

create function public.game_hall_qr(p_challenge text,p_admin text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare tok text;
begin
 perform pg_advisory_xact_lock(20270115);
 if p_admin is null or trim(p_admin)='' then raise exception 'UNAUTHORIZED'; end if;
 if not exists(select 1 from game_challenges where id=p_challenge and kind='event') then raise exception 'INVALID_CHALLENGE'; end if;
 select token into tok from game_qr where challenge_id=p_challenge and expires_at='infinity'::timestamptz;
 if tok is null then
  insert into game_qr(challenge_id,expires_at) values(p_challenge,'infinity') returning token into tok;
  insert into game_audit(actor,action,data) values(p_admin,'printable_hall_qr',jsonb_build_object('challenge',p_challenge));
 end if;
 return jsonb_build_object('token',tok,'expiresAt',null,'permanent',true);
end $$;
revoke all on function public.game_hall_qr(text,text) from public,anon,authenticated;
grant execute on function public.game_hall_qr(text,text) to service_role;

-- Preserve the installed scoring function and existing privileges; patch only these
-- guarded fragments so unrelated game logic is not replaced with an older copy.
do $migration$
declare definition text; required_time text; require_start text; rotating_qr text;
begin
 select pg_get_functiondef('public.game_run(uuid,text,jsonb,text)'::regprocedure) into definition;
 definition:=replace(definition,E'\r\n',E'\n');
 required_time:=$fragment$   if ch.kind='event' and ch.status='ACTIVE' and (ch.event_start is null or ch.open_at is null or ch.close_at is null) then raise exception 'EVENT_NEEDS_TIME'; end if;$fragment$;
 require_start:=$fragment$  if ch.event_start is null then raise exception 'NOT_OPEN'; end if;
  if cid='P01' then$fragment$;
 rotating_qr:=$fragment$   insert into game_qr(challenge_id,expires_at) values(cid,now()+interval '60 seconds') returning token into tok;
   return jsonb_build_object('token',tok,'expiresAt',now()+interval '60 seconds');$fragment$;
 if strpos(definition,required_time)=0 or strpos(definition,require_start)=0 or strpos(definition,rotating_qr)=0 then
  raise exception 'Unexpected game_run definition. Review event-time rules before applying V11.';
 end if;
 definition:=replace(definition,required_time,'   -- Event times are optional; ACTIVE/PAUSED/CLOSED remains authoritative.');
 definition:=replace(definition,require_start,$fragment$  if ch.event_start is null then pts:=ch.max_points;
  elsif cid='P01' then$fragment$);
 definition:=replace(definition,rotating_qr,'   return public.game_hall_qr(cid,p_admin);');
 execute definition;
end $migration$;
notify pgrst,'reload schema';
