'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useSearchParams } from 'next/navigation';
import { jciChapters } from '@/lib/chapters';
import { gameRequest, type GameState, type GameBoard, type GameChallenge } from '@/lib/game-types';
import { LocalizedLink as Link, useLocale } from './locale-provider';
import GameChallengePanel from './game-challenge';
import GameScanner from './game-scanner';
import GameNavigation from './game-navigation';
import GameToastHost, { useGameFeedback } from './game-toast';
import { Compass, Ticket } from './icon';
import GameScene from './game-scene';
import { scanFeedback, type GameScanResult } from '@/lib/game-scan-feedback';
import GameSkeleton from './game-skeleton';
import { useGameTab } from './use-game-tab';
import { gameChallengeUrl, gameTabUrl, playerGameTabs } from '@/lib/game-tabs';
import './impactor-game.css';
import './game-layout.css';

export default function ImpactorGame() {
  const { locale } = useLocale(); const en=locale==='en';
  const [state,setState]=useState<GameState|null>(null); const [loading,setLoading]=useState(true);
  const [auth,setAuth]=useState<'login'|'register'>('register'); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const [tab,setTab]=useGameTab(playerGameTabs,'passport'); const [filter,setFilter]=useState('all');
  const params=useSearchParams();
  const selected=tab==='tasks'?state?.challenges.find(ch=>ch.id===params.get('challenge'))??null:null;
  function openChallenge(ch:GameChallenge|null) {
    const current=window.location.href;
    const listUrl=gameTabUrl(current,'tasks');
    // Shortcuts from Passport first add the task list, so Back exits to that list.
    if(ch&&new URL(current).searchParams.get('tab')!=='tasks')window.history.pushState(null,'',listUrl);
    const next=ch?gameChallengeUrl(current,ch.id):listUrl;
    if(next!==window.location.pathname+window.location.search+window.location.hash)window.history.pushState(null,'',next);
    setNotice('');
  }
  const [board,setBoard]=useState<GameBoard|null>(null); const [qr,setQr]=useState<{token:string;expiresAt:string}|null>(null);
  const [boardLoading,setBoardLoading]=useState(true);const [qrLoading,setQrLoading]=useState(false);
  const [notice,setNotice]=useState('');
  useGameFeedback(notice,error);
  const [category,setCategory]=useState('all');
  const loadVersion=useRef(0);
  const load = useCallback(async () => {
    const version=++loadVersion.current;
    const response=await fetch('/api/game',{cache:'no-store'});
    if(version!==loadVersion.current)return;
    if(response.status===401){setState(null);return;}
    const result=await response.json(); if(!response.ok)throw new Error(result.error); if(version===loadVersion.current)setState(result);
  },[]);
  const loadBoard=useCallback(async()=>{
    try{setBoard(await gameRequest<GameBoard>('/api/game?view=leaderboard'));}finally{setBoardLoading(false);}
  },[]);
  const refreshProgress=useCallback(async()=>{
    await Promise.all([load(),loadBoard().catch(()=>{})]);
  },[load,loadBoard]);
  async function scanToken(token:string) {
    setNotice('');setError('');
    const result=await gameRequest<GameScanResult>('/api/game',{action:'scan',token});
    setNotice(scanFeedback(result,en));await refreshProgress();
  }
  useEffect(()=>{load().catch(e=>setError(e.message)).finally(()=>setLoading(false));},[load]);
  useEffect(()=>{
    if(!state)return;
    const refresh=()=>{if(!document.hidden)load().catch(()=>{});};
    const timer=setInterval(refresh,15000); document.addEventListener('visibilitychange',refresh);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[!!state,load]);
  useEffect(()=>{
    if(!state)return;
    const refresh=()=>{if(!document.hidden)loadBoard().catch(()=>{});};
    refresh();const timer=setInterval(refresh,30000);return()=>clearInterval(timer);
  },[!!state,loadBoard]);
  useEffect(()=>{
    if(!state || tab!=='qr')return;
    let active=true;
    const refresh=()=>{setQrLoading(true);return gameRequest<{token:string;expiresAt:string}>('/api/game?view=my_qr').then(value=>{if(active)setQr(value);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setQrLoading(false);});};
    void refresh();const timer=setInterval(refresh,60000);return()=>{active=false;clearInterval(timer);};
  },[!!state,tab]);
  useEffect(()=>{
    if(!state)return;
    const params=new URLSearchParams(window.location.search);const token=params.get('scan'); if(!token||params.has('tab'))return;
    setTab('scan'); setNotice(en?'A QR link is ready. Confirm the scan below.':'Đã nhận link QR. Xác nhận đọc mã bên dưới.');
  },[!!state,en,setTab]);
  async function authenticate(form: HTMLFormElement) {
    const data=Object.fromEntries(new FormData(form)); setBusy(true);setError('');
    try{await gameRequest('/api/game/auth',{...data,action:auth,consent:data.consent==='on'});await load();}catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  const total=state?.points.reduce((sum,p)=>sum+p.points,0)||0;
  const capital=state?.points.filter(p=>p.challenge_id==='CAP').reduce((sum,p)=>sum+p.points,0)||0;
  const legendary=state?.points.filter(p=>['C02','T02'].includes(p.challenge_id)).reduce((sum,p)=>sum+p.points,0)||0;
  const earned=(id:string)=>state?.points.filter(p=>p.challenge_id===id).reduce((sum,p)=>sum+p.points,0)||0;
  const completed=state?.challenges.filter(ch=>earned(ch.id)>=ch.max_points||state.forms.includes(ch.id)).length||0;
  const taskStatus=(ch:GameChallenge)=>{
    if(state?.submissions.some(s=>s.challenge_id===ch.id&&s.status==='PENDING'))return en?'Pending review':'Chờ duyệt';
    if(earned(ch.id)>=ch.max_points)return en?'Completed':'Hoàn thành';
    if(state?.forms.includes(ch.id))return en?'Submitted':'Đã gửi';
    if(ch.status==='ACTIVE'&&(!ch.open_at||Date.parse(ch.open_at)<=Date.now())&&(!ch.close_at||Date.parse(ch.close_at)>Date.now()))return en?'Open':'Đang mở';
    return en?'Locked / closed':'Khóa / đã đóng';
  };
  return <main className="impactor-app"><GameToastHost/>
    <header className="game-header"><Link href="/" aria-label="NYC 2027"><img src="/images/logo_LFI.png" alt="Leading for Impact" width={48} height={48}/><span>NYC 2027 <small>Impactor Challenge</small></span></Link><Link href="/">{en?'Back to event':'Trang sự kiện'}</Link>{state&&<button className="game-text-button" onClick={async()=>{try{await gameRequest('/api/game/auth',{action:'logout'});setState(null);setBoard(null);setQr(null);}catch(e){setError((e as Error).message);}}}>{en?'Sign out':'Đăng xuất'}</button>}</header>
    <div className="game-shell">
      {loading?<GameSkeleton en={en}/>:!state?<div className="game-entry">
        <section className="game-entry-story"><span className="game-kicker">15–17.01.2027 · Ninh Bình</span><h1>The Impactor<br/>Challenge</h1><p>{en?'Every encounter can become a connection. Every action leaves an impact.':'Mỗi cuộc gặp mở ra một kết nối. Mỗi hành động để lại một tác động.'}</p><div className="game-entry-location"><span>Ninh Bình</span><p>Leading for Impact</p></div><div className="game-entry-score"><strong>750<small>XP</small></strong><p>{en?'12 challenges. Your own impact journey.':'12 thử thách. Một hành trình tạo tác động của riêng bạn.'}</p></div><p className="game-muted">{en?'50 activation XP + 500 regular XP + 200 Legendary XP. Free game account; no event order or OTP required. On-site challenges require COC check-in.':'50 XP kích hoạt + 500 XP thường + 200 XP Legendary. Tự đăng ký miễn phí, không cần đơn tham dự hay OTP. Cần BTC check-in để làm nhiệm vụ tại sự kiện.'}</p></section>
        <section className="game-auth"><div className="game-auth-tabs"><button aria-pressed={auth==='register'} onClick={()=>setAuth('register')}>{en?'Create Passport':'Tạo Passport'}</button><button aria-pressed={auth==='login'} onClick={()=>setAuth('login')}>{en?'Sign in':'Đăng nhập'}</button></div><h2>{auth==='register'?(en?'Your journey starts here.':'Hành trình bắt đầu từ bạn.'):(en?'Welcome back.':'Chào mừng bạn trở lại.')}</h2>
          <form onSubmit={e=>{e.preventDefault();void authenticate(e.currentTarget);}}>
            {auth==='register'&&<><label>{en?'Full name':'Họ và tên'}<input name="name" required minLength={2} maxLength={120} autoComplete="name"/></label><label>Chapter / {en?'Organisation':'Đơn vị'}<select name="chapter" required defaultValue=""><option value="" disabled>{en?'Choose Chapter':'Chọn Chapter'}</option>{[...jciChapters,'Khách / Guest'].map(ch=><option key={ch}>{ch}</option>)}</select></label></>}
            <label>{en?'Email or phone number':'Email hoặc số điện thoại'}<input name="contact" autoComplete="username" required maxLength={180} placeholder={en?'Email or +84…':'Email hoặc 09…'}/></label>
            <label>{en?'Password · at least 8 characters':'Mật khẩu · tối thiểu 8 ký tự'}<input type="password" name="password" minLength={8} maxLength={128} required autoComplete={auth==='register'?'new-password':'current-password'}/></label>
            {auth==='register'&&<label className="game-check"><input name="consent" type="checkbox" required/>{en?'I accept the game rules and agree to store my game activity. My name, Chapter and score appear on the player leaderboard.':'Tôi đồng ý thể lệ và lưu hoạt động game. Tên, Chapter và điểm sẽ hiển thị trên bảng xếp hạng người chơi.'}</label>}
            <button className="game-button" disabled={busy}>{busy?'…':auth==='register'?(en?'Create my Passport':'Tạo Passport của tôi'):(en?'Sign in':'Đăng nhập')}</button>
          </form><p className="game-muted">{en?'No verification code is sent. Keep your password; contact the COC for account recovery.':'Không gửi mã xác minh. Hãy ghi nhớ mật khẩu; liên hệ BTC nếu cần khôi phục tài khoản.'} <a href="tel:0941752949">0941752949</a></p>
          <details className="game-rules"><summary>{en?'Game rules':'Thể lệ game'}</summary><p>{en?'Activation before 23:59 on 14 January earns 50 XP once. At the event, complete 12 challenges for up to 700 XP after COC check-in. Only confirmed points count; photo reviews may change the score. No payment or early-payment points. Ties use event points, Meet points, correct quiz answers and quiz time; remaining ties share a rank. Awards require COC confirmation and on-site attendance.':'Kích hoạt trước 23:59 ngày 14/01 nhận 50 XP một lần. Sau check-in, tham gia 12 thử thách để nhận tối đa 700 XP tại sự kiện. Chỉ điểm xác nhận được tính; BTC có thể rà soát ảnh. Không có điểm theo đơn/thanh toán. Đồng điểm xét điểm tại sự kiện, điểm Meet, số câu đúng và thời gian quiz; còn bằng nhau thì đồng hạng. Giải thưởng cần BTC xác nhận và có mặt thực tế.'}</p></details>
        </section>
      </div>:<>
        <div className="game-workspace">
          <aside className="game-rail">
            <div className="game-rail-profile"><span className="game-avatar">{state.player.name.trim().charAt(0).toUpperCase()}</span><div><strong>{state.player.name}</strong><small>{state.player.chapter}</small></div></div>
            <p className="game-rail-label">{en?'Your journey':'Hành trình của bạn'}</p>
            <GameNavigation label={en?'Game navigation':'Điều hướng game'} active={tab} onChange={id=>{setTab(id);setNotice('');}} items={[
              {id:'passport',label:'Passport',description:en?'Your impact at a glance':'Tổng quan hành trình'},
              {id:'tasks',label:en?'Challenges':'Nhiệm vụ',description:en?'Explore the six IMPACT paths':'Khám phá 6 nhóm IMPACT'},
              {id:'qr',label:en?'My QR':'QR của tôi'}, {id:'scan',label:en?'Scan a QR':'Quét mã'},
              {id:'connections',label:en?'Connections':'Kết nối',count:state.connections.length},
              {id:'ranking',label:en?'Rankings':'Bảng xếp hạng'}, {id:'history',label:en?'Point history':'Lịch sử điểm'},
            ]}/>
            <div className="game-rail-help"><span>15–17.01.2027</span><p>Wyndham Grand Vedana<br/>Ninh Bình</p><a href="tel:0941752949">{en?'Contact the COC':'Liên hệ BTC'} · 0941752949</a></div>
          </aside>
          <GameScene scene={tab} id="game-content">
            <div className="game-context-bar"><span>Impactor Challenge <span aria-hidden="true">/</span> {({passport:'Passport',tasks:en?'Challenges':'Nhiệm vụ',qr:en?'My QR':'QR của tôi',scan:en?'Scan':'Quét mã',connections:en?'Connections':'Kết nối',ranking:en?'Rankings':'Xếp hạng',history:en?'History':'Lịch sử'} as Record<string,string>)[tab]}</span><span className={`game-live-status ${state.settings.finalized?'finalized':''}`}><i/>{state.settings.finalized?(en?'Final results':'Kết quả đã chốt'):state.settings.paused?(en?'Paused':'Tạm dừng'):(en?'Your NYC journey':'Hành trình NYC')}</span></div>
        {(state.settings.paused||state.settings.finalized)&&<p className="game-notice">{state.settings.finalized?(en?'Results finalized.':'Kết quả đã chốt.'):(en?'Challenges are temporarily paused by the COC.':'BTC đang tạm dừng nhiệm vụ.')}</p>}
        {notice&&<p className="game-success" role="status">{notice}</p>}
        {tab==='passport'&&<>
          <section className="game-passport"><div><span className="game-kicker">Impactor Passport</span><h1>{state.player.name}</h1><p>{state.player.chapter}</p><div className="game-badges"><span>{en?'Self-registered':'Tự đăng ký'}</span><span>{state.player.checkedIn?(en?'Event checked-in':'Đã check-in sự kiện'):(en?'Awaiting event check-in':'Chưa check-in sự kiện')}</span></div><button className="game-button" onClick={()=>setTab('tasks')}>{en?'Explore challenges':'Khám phá nhiệm vụ'}</button></div><div className="game-passport-total"><strong>{total}<small>/ 750 XP</small></strong><p>{en?'Rank':'Thứ hạng'} {state.ranking?.rank ? `#${state.ranking.rank}`:'—'}</p></div></section>
          <div className="game-score-breakdown">{[[capital,50,en?'Activation':'Kích hoạt'],[total-capital-legendary,500,en?'Regular':'Thử thách thường'],[legendary,200,'Legendary']].map(([score,max,label])=><div key={label}><span>{label}</span><strong>{score}<small> / {max} XP</small></strong><progress value={Number(score)} max={Number(max)} aria-label={String(label)}/></div>)}</div>
          <div className="game-quick-actions">
            <div><span className="game-kicker">{en?'Your progress':'Tiến độ của bạn'}</span><strong>{completed}<small>/ 12 {en?'challenges':'nhiệm vụ'}</small></strong><progress value={completed} max={12} aria-label={en?'Completed challenges':'Nhiệm vụ hoàn thành'}/></div>
            <button onClick={()=>setTab('qr')}><span><Ticket size={25} loop={false}/></span><div><strong>{en?'My personal QR':'Mã QR cá nhân'}</strong><small>{en?'Check in & make connections':'Check-in & kết nối đại biểu'}</small></div><b aria-hidden="true">↗</b></button>
            <button onClick={()=>setTab('scan')}><span><Compass size={25} loop={false}/></span><div><strong>{en?'Scan & connect':'Quét mã kết nối'}</strong><small>{en?'Meet someone from a new Chapter':'Gặp gỡ một Chapter mới'}</small></div><b aria-hidden="true">↗</b></button>
          </div>
          {!state.player.checkedIn&&<div className="game-checkin-callout"><div><strong>{en?'Your next step: event check-in':'Bước tiếp theo: check-in sự kiện'}</strong><p>{en?'Show your personal QR at the COC desk to unlock on-site challenges.':'Đưa QR cá nhân cho BTC tại bàn check-in để mở các nhiệm vụ tại sự kiện.'}</p></div><button className="game-button secondary" onClick={()=>setTab('qr')}>{en?'Show my QR':'Mở QR của tôi'}</button></div>}
          <section className="game-overview-tasks"><div className="game-section-heading"><h2>{en?'Continue your journey':'Tiếp nối hành trình'}</h2><button className="game-text-button" onClick={()=>setTab('tasks')}>{en?'View all challenges':'Xem tất cả nhiệm vụ'} ↗</button></div>{state.challenges.filter(ch=>earned(ch.id)<ch.max_points&&!state.forms.includes(ch.id)).slice(0,3).map(ch=><button className="game-mission-row" key={ch.id} onClick={()=>{openChallenge(ch);}}><span className="game-mission-letter">{ch.category}</span><span><strong>{ch.name}</strong><small>{taskStatus(ch)}</small></span><b>{ch.max_points} XP</b><span aria-hidden="true">↗</span></button>)}{completed===12&&<p className="game-success">{en?'You have completed your challenge journey. View the rankings for your impact.':'Bạn đã hoàn thành hành trình thử thách. Xem bảng xếp hạng để theo dõi dấu ấn của mình.'}</p>}</section>
          <details className="game-rules"><summary>{en?'Rules & activation points':'Thể lệ & điểm kích hoạt'}</summary><p>{state.settings.rules}</p><p>{en?'Activation deadline':'Hạn nhận điểm kích hoạt'}: {new Date(state.settings.activation_deadline).toLocaleString(en?'en-GB':'vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (UTC+7)</p></details>
          <section className="game-next"><h2>{en?'Your next encounters':'Những kết nối tiếp theo'}</h2><div className="game-category-strip">{['Initiative','Meet','Participation','Awareness','Creativity','Together'].map(name=><span key={name}><b>{name[0]}</b>{name}</span>)}</div></section>
        </>}
        {tab==='tasks'&&<>
          <div className="game-section-heading"><div><span className="game-kicker">12 challenges</span><h1>{en?'Make your impact.':'Tạo dấu ấn của bạn.'}</h1></div><select aria-label={en?'Filter challenges':'Lọc nhiệm vụ'} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{en?'All':'Tất cả'}</option><option value="open">{en?'Open':'Đang mở'}</option><option value="done">{en?'Completed':'Đã hoàn thành'}</option><option value="locked">{en?'Locked / closed':'Khóa / đã đóng'}</option></select></div>
          {!selected&&<div className="game-category-filters" aria-label={en?'Challenge categories':'Nhóm nhiệm vụ'}>{[['all',en?'All paths':'Tất cả'],['I','Initiative'],['M','Meet'],['P','Participation'],['A','Awareness'],['C','Creativity'],['T','Together']].map(([id,label])=><button key={id} aria-pressed={category===id} onClick={()=>setCategory(id)}>{id!=='all'&&<b>{id}</b>}{label}</button>)}</div>}
          {selected?<><button className="game-text-button" onClick={()=>openChallenge(null)}>← {en?'All challenges':'Tất cả nhiệm vụ'}</button><GameChallengePanel key={selected.id} challenge={state.challenges.find(c=>c.id===selected.id)!} state={state} en={en} onComplete={refreshProgress} onReturn={()=>openChallenge(null)}/></>:<div className="game-task-grid">{state.challenges.filter(ch=>filter==='all'||(filter==='open'&&taskStatus(ch)===(en?'Open':'Đang mở'))||(filter==='done'&&(earned(ch.id)>=ch.max_points||state.forms.includes(ch.id)))||(filter==='locked'&&taskStatus(ch)===(en?'Locked / closed':'Khóa / đã đóng'))).filter(ch=>category==='all'||ch.category===category).map(ch=><button key={ch.id} className={`game-task-card ${ch.legendary?'legendary':''}`} onClick={()=>openChallenge(ch)}><span className="game-task-category">{ch.category}</span><span className="game-task-meta">{ch.id} <strong>{ch.max_points} XP</strong></span><h2>{ch.name}</h2><p className="game-task-description">{en&&ch.description_en?ch.description_en:ch.description}</p><p className="game-task-state">{taskStatus(ch)}</p><progress value={earned(ch.id)} max={ch.max_points} aria-label={ch.name}/><small>{earned(ch.id)} / {ch.max_points} XP</small></button>)}</div>}
        </>}
        {tab==='qr'&&<section className="game-qr-panel"><h1>{en?'A connection starts here.':'Kết nối bắt đầu từ đây.'}</h1><p>{en?'Show this QR to another Chapter or to the COC for check-in. The code refreshes automatically.':'Đưa QR cho bạn khác Chapter hoặc BTC để check-in. Mã được làm mới tự động.'}</p>{!qr&&qrLoading&&<GameSkeleton kind="qr" en={en}/>} {qr&&<><div className="game-qr"><QRCodeSVG value={`${window.location.origin}${en?'/en':''}/challenge?scan=${qr.token}`} size={240} marginSize={4}/></div><h2>{state.player.name}</h2><p>{state.player.chapter}</p><small>{en?'Expires':'Hết hạn'}: {new Date(qr.expiresAt).toLocaleTimeString()}</small><button className="game-text-button" onClick={()=>navigator.clipboard.writeText(`${window.location.origin}${en?'/en':''}/challenge?scan=${qr.token}`).then(()=>setNotice(en?'QR link copied':'Đã sao chép link QR')).catch(()=>setError(en?'Copy unavailable':'Không sao chép được'))}>{en?'Copy QR link':'Sao chép link QR'}</button></>}</section>}
        {tab==='scan'&&<section className="game-task-panel"><h1>{en?'Meet. Scan. Connect.':'Gặp gỡ. Quét mã. Kết nối.'}</h1><p>{en?'Use a fellow participant’s QR or the hall QR shown by the COC.':'Quét QR của đại biểu hoặc QR hội trường được BTC trình chiếu.'}</p>{!state.player.checkedIn?<p className="game-notice">{en?'Event check-in required.':'Bạn cần check-in tại sự kiện.'}</p>:<><GameScanner en={en} onScan={scanToken}/>{typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('scan')&&<button className="game-button" onClick={async()=>{try{await scanToken(new URLSearchParams(window.location.search).get('scan')||'');const url=new URL(window.location.href);url.searchParams.delete('scan');window.history.replaceState(null,'',url.pathname+url.search+url.hash);}catch(e){setError((e as Error).message);}}}>{en?'Confirm QR from link':'Xác nhận QR từ link'}</button>}</>}</section>}
        {tab==='connections'&&<section><h1>{en?'Your Chapter collection':'Bộ sưu tập Chapter'}</h1><p className="game-muted">{state.connections.length} {en?'connections':'kết nối'} · {new Set(state.connections.map(c=>c.chapter)).size} Chapter</p><div className="game-chapter-grid">{[...new Set(state.connections.map(c=>c.chapter))].map(ch=><article key={ch}><span>M</span><h2>{ch}</h2><p>{state.connections.filter(c=>c.chapter===ch).map(c=>c.name).join(', ')}</p></article>)}</div>{!state.connections.length&&<p className="game-notice">{en?'No connections yet. Meet a participant from another Chapter and scan their QR.':'Chưa có kết nối. Gặp một đại biểu khác Chapter và quét QR của nhau.'}</p>}</section>}
        {tab==='ranking'&&<section><div className="game-section-heading"><h1>{en?'The impact we create':'Dấu ấn cùng tạo nên'}</h1><span>{board?.finalized?(en?'Final':'Đã chốt'):'Live · 30s'}</span></div><p className="game-muted">{en?'Only checked-in participants are included in final rankings. Live rankings are provisional.':'Kết quả cuối chỉ tính người đã check-in. Bảng trực tiếp là kết quả tạm tính.'}</p>{!board&&boardLoading?<GameSkeleton kind="ranking" en={en}/>:!board?<button className="game-button secondary" onClick={()=>{setBoardLoading(true);void loadBoard().catch(e=>setError(e.message));}}>{en?'Retry loading rankings':'Tải lại bảng xếp hạng'}</button>:<div className="game-ranking-grid"><div><h2>{en?'Individual ranking':'Xếp hạng cá nhân'}</h2><ol className="game-ranks">{board?.players.map(p=><li key={p.id}><b>#{p.rank}</b><span>{p.public_name}<small>{p.chapter}</small></span><strong>{p.points} XP</strong></li>)}</ol></div><div><h2>Chapter</h2><p className="game-muted">{en?'Combined game points, not early-payment capital.':'Tổng điểm chơi game; không phải điểm thanh toán sớm.'}</p><ol className="game-ranks">{board?.chapters.map(p=><li key={p.chapter}><span>{p.chapter}<small>{p.players} {en?'players':'người chơi'}</small></span><strong>{p.points} XP</strong></li>)}</ol></div></div>}</section>}
        {tab==='history'&&<section><h1>{en?'Every point has a story.':'Mỗi điểm là một dấu ấn.'}</h1><ol className="game-history">{state.points.map(p=><li key={p.id}><span>{p.challenge_id}<small>{new Date(p.created_at).toLocaleString(en?'en-GB':'vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</small></span><p>{p.reason}</p><strong>{p.points>0?'+':''}{p.points} XP</strong></li>)}</ol>{!state.points.length&&<p>{en?'No points recorded yet.':'Chưa có giao dịch điểm.'}</p>}</section>}
          </GameScene></div>
      </>}
      {error&&<p className="game-error" role="alert">{error}</p>}
    </div>
    <footer className="game-footer">NYC 2027 · Leading for Impact <a href="tel:0941752949">{en?'COC support':'Hỗ trợ BTC'} · 0941752949</a></footer>
  </main>;
}
