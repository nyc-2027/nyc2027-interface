-- Return the actual points delta and reason while preserving existing scoring rules.
create function public.game_scan(p_actor uuid,p_data jsonb) returns jsonb
language plpgsql security definer set search_path=public as $$
declare before_points integer; after_points integer; prior jsonb; awarded jsonb;
 code game_qr; ch game_challenges; duplicate boolean:=false; late boolean:=false; result jsonb; reason text;
begin
 perform pg_advisory_xact_lock(20270115);
 select coalesce(sum(points),0),coalesce(jsonb_object_agg(challenge_id,total),'{}') into before_points,prior
 from (select challenge_id,sum(points)::integer as points,sum(points)::integer as total from game_points where player_id=p_actor group by challenge_id) p;
 select * into code from game_qr where token=p_data->>'token';
 if code.player_id is not null then
  duplicate:=exists(select 1 from game_connections where a=least(p_actor,code.player_id) and b=greatest(p_actor,code.player_id));
 else
  select * into ch from game_challenges where id=code.challenge_id;
  duplicate:=exists(select 1 from game_forms where player_id=p_actor and challenge_id=code.challenge_id);
  late:=ch.event_start is not null and case when ch.id='P01' then now()>ch.event_start else now()>=ch.event_start end;
 end if;
 -- Validates session/player, check-in, QR expiry, chapter, opening window and game status.
 result:=public.game_run(p_actor,'scan',p_data,null);
 select coalesce(sum(points),0) into after_points from game_points where player_id=p_actor;
 select coalesce(jsonb_agg(jsonb_build_object('challengeId',challenge_id,'points',delta)),'[]') into awarded from (
  select challenge_id,sum(points)::integer-coalesce((prior->>challenge_id)::integer,0) as delta
  from game_points where player_id=p_actor group by challenge_id
 ) p where delta<>0;
 reason:=case when after_points>before_points then 'awarded' when after_points<before_points then 'adjusted'
  when duplicate then 'already_recorded' when late then 'late' when code.player_id is not null then 'no_new_progress' else 'recorded' end;
 return result||jsonb_build_object('pointsEarned',after_points-before_points,'pointsTotal',after_points,'reason',reason,'awards',awarded,'challengeId',ch.id,'challengeName',ch.name);
end $$;
revoke all on function public.game_scan(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.game_scan(uuid,jsonb) to service_role;
notify pgrst,'reload schema';
