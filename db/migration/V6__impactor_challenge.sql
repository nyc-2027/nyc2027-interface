-- Independent, self-service game accounts. No dependency on registrations/payments.
create table public.game_players (
  id uuid primary key default gen_random_uuid(),
  contact text not null unique, password_hash text not null,
  full_name text not null check(length(full_name) between 2 and 120),
  chapter text not null, public_name text not null,
  checked_in_at timestamptz, checked_in_by text,
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.game_sessions (
  token_hash text primary key, player_id uuid not null references public.game_players(id),
  expires_at timestamptz not null, created_at timestamptz not null default now()
);
create index on public.game_sessions(player_id);
create table public.game_limits (subject text primary key, started_at timestamptz not null, hits integer not null);
create table public.game_settings (
  id boolean primary key default true check(id), paused boolean not null default false,
  finalized boolean not null default false, finalized_at timestamptz,
  activation_deadline timestamptz not null default '2027-01-14 23:59:59+07',
  rules text not null default 'Tự đăng ký, không OTP. 50 XP kích hoạt trước hạn + 500 XP nhiệm vụ thường + 200 XP Legendary = 750 XP. Cần check-in tại sự kiện để làm nhiệm vụ. Không thưởng theo đơn hoặc thanh toán. Đồng điểm: điểm tại sự kiện, điểm Meet, số câu quiz đúng, tổng thời gian quiz; nếu vẫn bằng nhau thì đồng hạng.'
);
insert into public.game_settings(id) values(true);
create table public.game_challenges (
  id text primary key, name text not null, description text not null, description_en text not null default '',
  category text not null check(category in ('I','M','P','A','C','T')),
  kind text not null check(kind in ('event','member','form','quiz','upload','review')),
  max_points integer not null check(max_points between 1 and 200),
  legendary boolean not null default false, mystery boolean not null default false,
  status text not null default 'LOCKED' check(status in ('DRAFT','LOCKED','ACTIVE','PAUSED','CLOSED')),
  open_at timestamptz, close_at timestamptz, event_start timestamptz,
  constraint valid_window check(close_at is null or open_at is null or close_at > open_at)
);
insert into public.game_challenges(id,name,description,category,kind,max_points,legendary,mystery) values
 ('I01','Early Bird','Có mặt tại hội trường trước giờ bắt đầu. Sớm từ 15 phút: 30 XP; từ 5 phút: 25 XP; trước giờ bắt đầu: 20 XP.','I','event',30,false,false),
 ('I02','Ready to Lead','Có mặt trước Lễ nhậm chức JCI Vietnam ngày 16/01. Sớm từ 15 phút: 30 XP; từ 5 phút: 25 XP; trước giờ bắt đầu: 20 XP.','I','event',30,false,false),
 ('M01','Find Your Mate','Kết nối 3 người khác Chapter, 25 XP/người. Hai bên đều phải check-in; quét tự nguyện, mỗi cặp một lần.','M','member',75,false,false),
 ('M02','Chapter Collector','Kết nối 5 Chapter khác Chapter mình, 15 XP/Chapter. Tiếp tục kết nối sau khi hoàn thành Find Your Mate.','M','member',75,false,false),
 ('P01','Back on Time','Quay lại hội trường trước hoặc đúng mốc BTC chọn sau giờ nghỉ để nhận 30 XP.','P','event',30,false,false),
 ('P02','NYC Mood Check','Chọn cảm xúc: 10 XP. Chia sẻ ít nhất 20 ký tự: thêm 20 XP. Mọi cảm xúc đều được tôn trọng.','P','form',30,false,false),
 ('A01','JCI in 60 Seconds','5 câu trong 60 giây, mỗi câu đúng 8 XP. Đúng cả 5: thưởng 10/6/3 XP theo thời gian 20/40/60 giây. Một lượt; tải lại không đặt lại đồng hồ.','A','quiz',50,false,false),
 ('A02','Heritage Mystery','5 câu về Ninh Bình trong 60 giây. Quy tắc điểm và một lượt thi như JCI in 60 Seconds.','A','quiz',50,false,false),
 ('C01','Capture Your Impact','Ảnh tại NYC: 20 XP; caption từ 30 ký tự: 15 XP; đủ #NYC2027 #JCIVietnam #LeadingForImpact #ImpactorChallenge: 15 XP. Không cần đăng mạng xã hội. BTC có thể rà soát.','C','upload',50,false,false),
 ('T01','Our Next Impact','Chọn lĩnh vực hợp tác 2027: 30 XP. Ý tưởng từ 30 ký tự: thêm 50 XP. Chỉ chia sẻ công khai khi bạn đồng ý.','T','form',80,false,false),
 ('C02','Capture the Legacy','Selfie/wefie cùng Presidential Chain do BTC chỉ định, đúng khu vực và khung giờ. Không tự ý cầm/đeo Chain. Chờ BTC duyệt hoặc Staff xác nhận tại trạm ảnh.','C','review',80,true,false),
 ('T02','The Final Connection','Ảnh cùng lãnh đạo JCI Vietnam do BTC công bố tại thời điểm mở nhiệm vụ. Tuân theo hướng dẫn, không ảnh hưởng nghi thức; không thưởng tốc độ.','T','review',120,true,true);
update public.game_challenges set description_en=case id
 when 'I01' then 'Scan the hall QR before the program begins. At least 15 minutes early: 30 XP; at least 5 minutes: 25 XP; before the start: 20 XP. One scan counts.'
 when 'I02' then 'Check in before the JCI Vietnam Inauguration Ceremony on 16 January. At least 15 minutes early: 30 XP; at least 5 minutes: 25 XP; before the start: 20 XP.'
 when 'M01' then 'Connect with three checked-in participants from different Chapters: 25 XP each. Both people earn points. No self-scans, same-Chapter or duplicate connections.'
 when 'M02' then 'Collect five Chapters other than your own: 15 XP per Chapter. Keep connecting after completing Find Your Mate.'
 when 'P01' then 'Return to the hall and scan before or at the time announced by the COC after the selected break: 30 XP.'
 when 'P02' then 'Choose your mood for 10 XP. Write at least 20 characters for another 20 XP. All feelings are welcome.'
 when 'A01' then 'Five questions in 60 seconds. Each correct answer earns 8 XP. All five correct: 10/6/3 bonus XP within 20/40/60 seconds. One attempt; reloading does not restart the timer.'
 when 'A02' then 'Five questions about Ninh Binh in 60 seconds. Same scoring and single-attempt rules as JCI in 60 Seconds.'
 when 'C01' then 'Upload an NYC photo: 20 XP. Caption of at least 30 characters: 15 XP. Include #NYC2027 #JCIVietnam #LeadingForImpact #ImpactorChallenge: 15 XP. Social posting is optional. Subject to COC review.'
 when 'T01' then 'Select a collaboration area for 2027: 30 XP. Write an idea of at least 30 characters: another 50 XP. Sharing with other participants requires your consent.'
 when 'C02' then 'Take a photo with the Presidential Chain designated by the COC, at the approved time and location. Do not wear or handle the Chain without permission. Requires photo review or staff verification.'
 when 'T02' then 'Take a photo with the JCI Vietnam leader announced when the challenge opens. Follow COC instructions and respect the ceremony. No speed bonus.' end;
create table public.game_points (
 id bigint generated always as identity primary key, player_id uuid not null references public.game_players(id),
 challenge_id text not null, points integer not null check(points <> 0), reason text not null,
 source_key text not null unique, actor text, created_at timestamptz not null default now()
);
create index on public.game_points(player_id,challenge_id);
create table public.game_connections (
 a uuid not null references public.game_players(id), b uuid not null references public.game_players(id),
 created_at timestamptz not null default now(), primary key(a,b), check(a < b)
);
create table public.game_qr (
 token text primary key default replace(gen_random_uuid()::text||gen_random_uuid()::text,'-',''),
 player_id uuid references public.game_players(id), challenge_id text references public.game_challenges(id),
 expires_at timestamptz not null, check((player_id is null) <> (challenge_id is null))
);
create index on public.game_qr(player_id);
create table public.game_forms (
 player_id uuid references public.game_players(id), challenge_id text references public.game_challenges(id),
 data jsonb not null, created_at timestamptz not null default now(), primary key(player_id,challenge_id)
);
create table public.game_questions (
 id uuid primary key default gen_random_uuid(), challenge_id text not null references public.game_challenges(id),
 prompt text not null, choices jsonb not null check(jsonb_array_length(choices)=4),
 correct_index integer not null check(correct_index between 0 and 3), published boolean not null default false
);
create table public.game_attempts (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.game_players(id),
 challenge_id text not null references public.game_challenges(id), questions jsonb not null,
 answers jsonb not null default '{}', started_at timestamptz not null default now(),
 deadline timestamptz not null, finished_at timestamptz, correct_count integer, elapsed_ms integer,
 unique(player_id,challenge_id)
);
create table public.game_submissions (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.game_players(id),
 challenge_id text not null references public.game_challenges(id), path text, caption text not null default '',
 status text not null default 'PENDING' check(status in ('PENDING','APPROVED','REJECTED')),
 reason text, reviewed_by text, created_at timestamptz not null default now(), unique(player_id,challenge_id)
);
create table public.game_audit (
 id bigint generated always as identity primary key, actor text not null, action text not null,
 data jsonb not null, created_at timestamptz not null default now()
);
create table public.game_final_rankings (player_id uuid primary key references public.game_players(id), data jsonb not null);

create function public.game_rate(p_subject text, p_limit integer, p_seconds integer) returns boolean
language plpgsql security definer set search_path=public as $$
declare n integer;
begin
 insert into game_limits values(p_subject,now(),1) on conflict(subject) do update
 set hits=case when game_limits.started_at < now()-make_interval(secs=>p_seconds) then 1 else game_limits.hits+1 end,
 started_at=case when game_limits.started_at < now()-make_interval(secs=>p_seconds) then now() else game_limits.started_at end
 returning hits into n;
 return n<=p_limit;
end $$;

-- All game writes share a short transactional lock: scoring + completion are atomic.
create function public.game_score(p_player uuid, p_challenge text, p_target integer, p_key text, p_reason text, p_actor text default null) returns void
language plpgsql security definer set search_path=public as $$
declare current_points integer; ceiling_points integer;
begin
 select coalesce(sum(points),0) into current_points from game_points where player_id=p_player and challenge_id=p_challenge;
 select case when p_challenge='CAP' then 50 else max_points end into ceiling_points from game_challenges where id=p_challenge;
 if p_challenge='CAP' then ceiling_points:=50; end if;
 if ceiling_points is null or p_target<0 or p_target>ceiling_points then raise exception 'INVALID_SCORE'; end if;
 if p_target<>current_points then
  insert into game_points(player_id,challenge_id,points,reason,source_key,actor)
  values(p_player,p_challenge,p_target-current_points,p_reason,p_key,p_actor) on conflict(source_key) do nothing;
 end if;
end $$;

create view public.game_ranks as
 with scores as (
 select p.id,p.public_name,p.chapter,p.checked_in_at,p.suspended,
 coalesce(sum(t.points),0)::integer as points,
 coalesce(sum(t.points) filter(where t.challenge_id<>'CAP'),0)::integer as event_points,
 coalesce(sum(t.points) filter(where t.challenge_id in ('M01','M02')),0)::integer as meet_points
 from game_players p left join game_points t on t.player_id=p.id group by p.id
 ), quizzes as (
 select player_id,sum(correct_count)::integer as correct_count,sum(elapsed_ms)::bigint as elapsed_ms
 from game_attempts where finished_at is not null group by player_id
 )
 select s.*,coalesce(q.correct_count,0) as correct_count,coalesce(q.elapsed_ms,0) as elapsed_ms,
 dense_rank() over(order by points desc,event_points desc,meet_points desc,coalesce(q.correct_count,0) desc,coalesce(q.elapsed_ms,0) asc) as rank
 from scores s left join quizzes q on q.player_id=s.id where not s.suspended;

-- Called only from the trusted Next.js backend. p_actor always comes from its session.
create function public.game_run(p_actor uuid, p_action text, p_data jsonb default '{}', p_admin text default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare
 player game_players; other game_players; ch game_challenges; cfg game_settings; code game_qr;
 attempt game_attempts; sub game_submissions; quiz_questions jsonb;
 target uuid; cid text:=p_data->>'challenge'; tok text; n integer; n2 integer; pts integer; ms integer;
begin
 perform pg_advisory_xact_lock(20270115);
 select * into cfg from game_settings where id;
 if p_admin is null then
  select * into player from game_players where id=p_actor and not suspended;
  if not found then raise exception 'UNAUTHORIZED'; end if;
 end if;

 -- Also settle abandoned attempts when the control room refreshes or finalizes.
 if p_action in ('state','admin_state','finalize') then
  for attempt in select * from game_attempts where finished_at is null and deadline<=clock_timestamp() and (player_id=p_actor or p_admin is not null) loop
   select count(*) into n from jsonb_array_elements(attempt.questions) q where attempt.answers->>(q->>'id')=q->>'correct';
   pts:=n*8+case when n=5 then 3 else 0 end;
   update game_attempts set finished_at=clock_timestamp(),correct_count=n,elapsed_ms=60000 where id=attempt.id;
   perform game_score(attempt.player_id,attempt.challenge_id,pts,'quiz:'||attempt.id::text,'Quiz hết giờ: '||n||'/5','system');
  end loop;
 end if;

 if p_action='state' then
  return jsonb_build_object('player',jsonb_build_object('id',player.id,'name',player.full_name,'publicName',player.public_name,'chapter',player.chapter,'checkedIn',player.checked_in_at,'createdAt',player.created_at),
   'settings',to_jsonb(cfg),'serverTime',clock_timestamp(),
   'challenges',(select coalesce(jsonb_agg(case when c.mystery and (c.status in ('DRAFT','LOCKED') or (c.open_at is not null and now()<c.open_at)) then to_jsonb(c)-'description'-'description_en'-'name'||jsonb_build_object('name','Mystery Challenge','description','BTC sẽ công bố khi mở nhiệm vụ.','description_en','The COC will reveal this challenge when it opens.') else to_jsonb(c) end order by c.id),'[]') from game_challenges c),
   'points',(select coalesce(jsonb_agg(to_jsonb(t)-'actor' order by t.created_at desc),'[]') from game_points t where player_id=p_actor),
   'forms',(select coalesce(jsonb_agg(challenge_id),'[]') from game_forms where player_id=p_actor),
   'submissions',(select coalesce(jsonb_agg(to_jsonb(s)-'path'-'reviewed_by'),'[]') from game_submissions s where player_id=p_actor),
   'connections',(select coalesce(jsonb_agg(jsonb_build_object('name',p.public_name,'chapter',p.chapter)),'[]') from game_connections c join game_players p on p.id=case when c.a=p_actor then c.b else c.a end where c.a=p_actor or c.b=p_actor),
   'ranking',case when cfg.finalized then (select data from game_final_rankings where player_id=p_actor) else (select to_jsonb(r) from game_ranks r where id=p_actor) end);
 end if;
 if p_action='leaderboard' then
  return jsonb_build_object('finalized',cfg.finalized,
   'players',case when cfg.finalized then (select coalesce(jsonb_agg(data order by (data->>'rank')::integer),'[]') from game_final_rankings) else (select coalesce(jsonb_agg(to_jsonb(r)-'checked_in_at'-'suspended'),'[]') from (select * from game_ranks order by rank,public_name limit 100) r) end,
   'chapters',(select coalesce(jsonb_agg(to_jsonb(c)),'[]') from (
    select chapter,count(*) as players,sum(points) as points from (
     select chapter,points from game_ranks where not cfg.finalized
     union all select data->>'chapter',(data->>'points')::integer from game_final_rankings where cfg.finalized
    ) scores where chapter not in ('Khách / Guest','Junior','Senator') group by chapter order by sum(points) desc,chapter) c));
 end if;
 if p_action='my_qr' then
  delete from game_qr where expires_at<now();
  select token into tok from game_qr where player_id=p_actor and expires_at>now()+interval '30 seconds' limit 1;
  if tok is null then insert into game_qr(player_id,expires_at) values(p_actor,now()+interval '5 minutes') returning token into tok; end if;
  return jsonb_build_object('token',tok,'expiresAt',(select expires_at from game_qr where token=tok));
 end if;

 if p_admin is not null then
  if p_action='admin_state' then return jsonb_build_object('settings',to_jsonb(cfg),
   'challenges',(select coalesce(jsonb_agg(to_jsonb(c) order by id),'[]') from game_challenges c),
   'players',(select coalesce(jsonb_agg(to_jsonb(p)-'password_hash'),'[]') from game_players p),
   'submissions',(select coalesce(jsonb_agg(to_jsonb(s)||jsonb_build_object('name',p.full_name)),'[]') from game_submissions s join game_players p on p.id=s.player_id),
   'questions',(select coalesce(jsonb_agg(to_jsonb(q)),'[]') from game_questions q),
   'audit',(select coalesce(jsonb_agg(to_jsonb(a)),'[]') from (select * from game_audit order by id desc limit 100) a)); end if;
  if p_action='checkin' then
   select * into code from game_qr where token=p_data->>'token' and player_id is not null and expires_at>now();
   target:=coalesce(code.player_id,(p_data->>'player')::uuid);
   update game_players set checked_in_at=coalesce(checked_in_at,now()),checked_in_by=coalesce(checked_in_by,p_admin) where id=target and not suspended;
   if not found then raise exception 'PLAYER_NOT_FOUND'; end if;
  elsif p_action='suspend' then
   update game_players set suspended=(p_data->>'suspended')::boolean where id=(p_data->>'player')::uuid;
   delete from game_sessions where player_id=(p_data->>'player')::uuid;
  elsif p_action='settings' then
   if p_data ? 'finalized' then raise exception 'USE_FINALIZE'; end if;
   update game_settings set paused=coalesce((p_data->>'paused')::boolean,paused), rules=coalesce(p_data->>'rules',rules) where id;
  elsif p_action='challenge' then
   if cfg.finalized then raise exception 'FINALIZED'; end if;
   update game_challenges set name=coalesce(p_data->>'name',name),description=coalesce(p_data->>'description',description),description_en=coalesce(p_data->>'description_en',description_en),
    status=coalesce(p_data->>'status',status),open_at=(p_data->>'open_at')::timestamptz,close_at=(p_data->>'close_at')::timestamptz,event_start=(p_data->>'event_start')::timestamptz
    where id=cid returning * into ch;
   if ch.kind='event' and ch.status='ACTIVE' and (ch.event_start is null or ch.open_at is null or ch.close_at is null) then raise exception 'EVENT_NEEDS_TIME'; end if;
   if ch.kind='quiz' and ch.status='ACTIVE' and (select count(*) from game_questions where challenge_id=cid and published)<5 then raise exception 'QUIZ_NEEDS_FIVE'; end if;
  elsif p_action='event_qr' then
   select * into ch from game_challenges where id=cid and kind='event';
   if not found then raise exception 'INVALID_CHALLENGE'; end if;
   insert into game_qr(challenge_id,expires_at) values(cid,now()+interval '60 seconds') returning token into tok;
   return jsonb_build_object('token',tok,'expiresAt',now()+interval '60 seconds');
  elsif p_action='question' then
   if cfg.finalized or exists(select 1 from game_attempts where challenge_id=cid) then raise exception 'QUIZ_ALREADY_STARTED'; end if;
   if not exists(select 1 from game_challenges where id=cid and kind='quiz') then raise exception 'INVALID_CHALLENGE'; end if;
   insert into game_questions(challenge_id,prompt,choices,correct_index,published) values(cid,p_data->>'prompt',p_data->'choices',(p_data->>'correct')::integer,true);
  elsif p_action='quiz_reset' then
   if cfg.finalized then raise exception 'FINALIZED'; end if;
   if not exists(select 1 from game_challenges where id=cid and kind='quiz') then raise exception 'INVALID_CHALLENGE'; end if;
   target:=(p_data->>'player')::uuid;
   perform game_score(target,cid,0,'reset:'||gen_random_uuid()::text,p_data->>'reason',p_admin);
   delete from game_attempts where player_id=target and challenge_id=cid;
  elsif p_action='review' then
   if cfg.finalized then raise exception 'FINALIZED'; end if;
   target:=(p_data->>'player')::uuid;
   select * into ch from game_challenges where id=cid and kind in ('review','upload');
   if not found then raise exception 'INVALID_CHALLENGE'; end if;
   if p_data->>'status'='APPROVED' and not exists(select 1 from game_players where id=target and checked_in_at is not null and not suspended) then raise exception 'CHECKIN_REQUIRED'; end if;
   select * into sub from game_submissions where player_id=target and challenge_id=cid;
   if not found then
    if ch.kind<>'review' or cfg.paused or ch.status<>'ACTIVE' or (ch.open_at is not null and now()<ch.open_at) or (ch.close_at is not null and now()>ch.close_at) then raise exception 'NOT_OPEN'; end if;
    insert into game_submissions(player_id,challenge_id,caption) values(target,cid,'Staff verification') returning * into sub;
   end if;
   pts:=case when p_data->>'status'='APPROVED' then ch.max_points else 0 end;
   if ch.kind='upload' and pts>0 then pts:=20+case when length(trim(sub.caption))>=30 then 15 else 0 end+case when lower(sub.caption) like '%#nyc2027%' and lower(sub.caption) like '%#jcivietnam%' and lower(sub.caption) like '%#leadingforimpact%' and lower(sub.caption) like '%#impactorchallenge%' then 15 else 0 end; end if;
   update game_submissions set status=p_data->>'status',reason=p_data->>'reason',reviewed_by=p_admin where id=sub.id;
   perform game_score(target,cid,pts,'review:'||gen_random_uuid()::text,coalesce(p_data->>'reason','BTC duyệt / Staff xác nhận'),p_admin);
  elsif p_action='adjust' then
   if cfg.finalized then raise exception 'FINALIZED'; end if;
   perform game_score((p_data->>'player')::uuid,cid,(p_data->>'points')::integer,'adjust:'||gen_random_uuid()::text,p_data->>'reason',p_admin);
  elsif p_action='finalize' then
   if exists(select 1 from game_submissions where status='PENDING') or exists(select 1 from game_attempts where finished_at is null) then raise exception 'PENDING_WORK'; end if;
   if not cfg.finalized then
    delete from game_final_rankings;
    insert into game_final_rankings select id,to_jsonb(r) from (
     select id,public_name,chapter,points,event_points,meet_points,correct_count,elapsed_ms,
     dense_rank() over(order by points desc,event_points desc,meet_points desc,correct_count desc,elapsed_ms asc) as rank
     from game_ranks where checked_in_at is not null
    ) r;
    update game_settings set finalized=true,finalized_at=now() where id;
   end if;
  elsif p_action='reopen' then
   if length(trim(coalesce(p_data->>'reason','')))<5 then raise exception 'REASON_REQUIRED'; end if;
   update game_settings set finalized=false,finalized_at=null,paused=true where id;
  else raise exception 'INVALID_ACTION'; end if;
  insert into game_audit(actor,action,data) values(p_admin,p_action,p_data-'password');
  return jsonb_build_object('ok',true);
 end if;

 -- All on-site actions below require a checked-in, active player.
 if player.checked_in_at is null then raise exception 'CHECKIN_REQUIRED'; end if;
 if cfg.finalized then raise exception 'FINALIZED'; end if;
 if p_action='scan' then
  select * into code from game_qr where token=p_data->>'token' and expires_at>now();
  if not found then raise exception 'QR_EXPIRED'; end if;
  if code.player_id is not null then
   if cfg.paused then raise exception 'PAUSED'; end if;
   select * into other from game_players where id=code.player_id and checked_in_at is not null and not suspended;
   if not found or other.id=player.id or other.chapter=player.chapter or other.chapter in ('Khách / Guest','Junior','Senator') or player.chapter in ('Khách / Guest','Junior','Senator') then raise exception 'INVALID_CONNECTION'; end if;
   if not exists(select 1 from game_challenges where id in ('M01','M02') and status='ACTIVE' and (open_at is null or now()>=open_at) and (close_at is null or now()<=close_at)) then raise exception 'NOT_OPEN'; end if;
   insert into game_connections(a,b) values(least(player.id,other.id),greatest(player.id,other.id)) on conflict do nothing;
   foreach target in array array[player.id,other.id] loop
    for ch in select * from game_challenges where id in ('M01','M02') and status='ACTIVE' and (open_at is null or now()>=open_at) and (close_at is null or now()<=close_at) loop
     select count(*),count(distinct p.chapter) into n,n2 from game_connections c join game_players p on p.id=case when c.a=target then c.b else c.a end where c.a=target or c.b=target;
     perform game_score(target,ch.id,case when ch.id='M01' then least(n,3)*25 else least(n2,5)*15 end,'meet:'||target::text||':'||ch.id||':'||n||':'||n2,'Kết nối xuyên Chapter');
    end loop;
   end loop;
   return jsonb_build_object('ok',true,'name',other.public_name);
  end if;
  cid:=code.challenge_id;
 end if;
 select * into ch from game_challenges where id=cid;
 if not found then raise exception 'INVALID_CHALLENGE'; end if;
 select * into attempt from game_attempts where player_id=p_actor and challenge_id=cid;
 -- Finishing an existing quiz always settles saved answers; no new attempts while paused.
 if p_action='quiz_finish' then
  if attempt.id is null then raise exception 'NO_ATTEMPT'; end if;
  if attempt.finished_at is not null then return jsonb_build_object('points',(select coalesce(sum(points),0) from game_points where player_id=p_actor and challenge_id=cid),'correct',attempt.correct_count); end if;
  ms:=least(60000,greatest(0,(extract(epoch from (clock_timestamp()-attempt.started_at))*1000)::integer));
  select count(*) into n from jsonb_array_elements(attempt.questions) q where attempt.answers->>(q->>'id')=q->>'correct';
  pts:=n*8+case when n=5 then case when ms<=20000 then 10 when ms<=40000 then 6 else 3 end else 0 end;
  update game_attempts set finished_at=clock_timestamp(),correct_count=n,elapsed_ms=ms where id=attempt.id;
  perform game_score(p_actor,cid,pts,'quiz:'||attempt.id::text,'Quiz: '||n||'/5');
  return jsonb_build_object('points',pts,'correct',n);
 end if;
 if cfg.paused then raise exception 'PAUSED'; end if;
 if ch.status<>'ACTIVE' or (ch.open_at is not null and now()<ch.open_at) or (ch.close_at is not null and now()>ch.close_at) then raise exception 'NOT_OPEN'; end if;
 if p_action='scan' and ch.kind='event' then
  if ch.event_start is null then raise exception 'NOT_OPEN'; end if;
  if cid='P01' then pts:=case when now()<=ch.event_start then 30 else 0 end;
  else pts:=case when now()<=ch.event_start-interval '15 minutes' then 30 when now()<=ch.event_start-interval '5 minutes' then 25 when now()<ch.event_start then 20 else 0 end; end if;
  insert into game_forms values(p_actor,cid,'{}',now()) on conflict do nothing;
  if found then perform game_score(p_actor,cid,pts,'event:'||p_actor::text||':'||cid,'QR hội trường'); end if;
 elsif p_action='form' and ch.kind='form' then
  if exists(select 1 from game_forms where player_id=p_actor and challenge_id=cid) then raise exception 'ALREADY_COMPLETED'; end if;
  if cid='P02' then
   if p_data->>'choice' not in ('happy','excited','calm','tired','other') or p_data->>'choice' is null then raise exception 'INVALID_FORM'; end if;
   pts:=10+case when length(trim(coalesce(p_data->>'text','')))>=20 then 20 else 0 end;
  elsif cid='T01' then
   if p_data->>'choice' not in ('training','leadership','community','sdgs','business','media','chapter','international') or p_data->>'choice' is null then raise exception 'INVALID_FORM'; end if;
   pts:=30+case when length(trim(coalesce(p_data->>'text','')))>=30 then 50 else 0 end;
  else raise exception 'INVALID_FORM'; end if;
  if length(coalesce(p_data->>'text',''))>2000 then raise exception 'INVALID_FORM'; end if;
  insert into game_forms values(p_actor,cid,p_data-'challenge',now());
  perform game_score(p_actor,cid,pts,'form:'||p_actor::text||':'||cid,'Hoàn thành form');
 elsif p_action='quiz_start' and ch.kind='quiz' then
  if attempt.id is null then
   select jsonb_agg(q.data) into quiz_questions from (
    select jsonb_build_object('id',bank.id,'prompt',bank.prompt,'choices',shuffled.choices,'correct',shuffled.correct) as data
    from game_questions bank cross join lateral (
     select jsonb_agg(item.value order by item.position) as choices,max(item.position-1) filter(where item.original=bank.correct_index) as correct
     from (select value,ordinality-1 as original,row_number() over(order by random()) as position from jsonb_array_elements(bank.choices) with ordinality) item
    ) shuffled where bank.challenge_id=cid and bank.published order by random() limit 5
   ) q;
   if coalesce(jsonb_array_length(quiz_questions),0)<>5 then raise exception 'QUIZ_NEEDS_FIVE'; end if;
   insert into game_attempts(player_id,challenge_id,questions,deadline) values(p_actor,cid,quiz_questions,clock_timestamp()+interval '60 seconds') returning * into attempt;
  end if;
  return jsonb_build_object('deadline',attempt.deadline,'serverTime',clock_timestamp(),'finished',attempt.finished_at is not null,'answers',attempt.answers,
   'questions',(select jsonb_agg(q-'correct') from jsonb_array_elements(attempt.questions) q));
 elsif p_action='quiz_answer' and ch.kind='quiz' then
  if attempt.id is null or attempt.finished_at is not null or clock_timestamp()>=attempt.deadline then raise exception 'QUIZ_EXPIRED'; end if;
  if not exists(select 1 from jsonb_array_elements(attempt.questions) q where q->>'id'=p_data->>'question') or (p_data->>'answer')::integer not between 0 and 3 then raise exception 'INVALID_ANSWER'; end if;
  update game_attempts set answers=jsonb_set(answers,array[p_data->>'question'],to_jsonb((p_data->>'answer')::integer),true) where id=attempt.id;
 elsif p_action='upload' and ch.kind in ('upload','review') then
  if p_data->>'path' not like p_actor::text||'/%' or length(coalesce(p_data->>'caption',''))>2000 then raise exception 'INVALID_MEDIA'; end if;
  select * into sub from game_submissions where player_id=p_actor and challenge_id=cid;
  if sub.id is not null and sub.status<>'REJECTED' then raise exception 'ALREADY_COMPLETED'; end if;
  insert into game_submissions(player_id,challenge_id,path,caption,status) values(p_actor,cid,p_data->>'path',coalesce(p_data->>'caption',''),case when ch.kind='upload' then 'APPROVED' else 'PENDING' end)
   on conflict(player_id,challenge_id) do update set path=excluded.path,caption=excluded.caption,status=excluded.status,reason=null,reviewed_by=null,created_at=now();
  if ch.kind='upload' then
   pts:=20+case when length(trim(coalesce(p_data->>'caption','')))>=30 then 15 else 0 end+case when lower(p_data->>'caption') like '%#nyc2027%' and lower(p_data->>'caption') like '%#jcivietnam%' and lower(p_data->>'caption') like '%#leadingforimpact%' and lower(p_data->>'caption') like '%#impactorchallenge%' then 15 else 0 end;
   perform game_score(p_actor,cid,pts,'upload:'||gen_random_uuid()::text,'Ảnh và caption hợp lệ; BTC có thể rà soát');
  end if;
 else raise exception 'INVALID_ACTION'; end if;
 return jsonb_build_object('ok',true);
end $$;

create function public.game_activate() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if exists(select 1 from game_settings where id and not finalized and now()<=activation_deadline) then
  perform game_score(new.id,'CAP',50,'activation:'||new.id::text,'Kích hoạt Passport trước hạn');
 end if;
 return new;
end $$;
create trigger game_activation after insert on public.game_players for each row execute function public.game_activate();

do $$ declare t text; begin
 foreach t in array array['game_players','game_sessions','game_limits','game_settings','game_challenges','game_points','game_connections','game_qr','game_forms','game_questions','game_attempts','game_submissions','game_audit','game_final_rankings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
revoke all on public.game_ranks from anon,authenticated;
grant select on public.game_ranks to service_role;
revoke all on function public.game_run(uuid,text,jsonb,text),public.game_score(uuid,text,integer,text,text,text),public.game_rate(text,integer,integer),public.game_activate() from public,anon,authenticated;
grant execute on function public.game_run(uuid,text,jsonb,text),public.game_rate(text,integer,integer) to service_role;
grant usage,select on sequence public.game_points_id_seq,public.game_audit_id_seq to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('game-media','game-media',false,5242880,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
notify pgrst, 'reload schema';
