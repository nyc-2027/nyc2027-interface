'use client';
import { useCallback,useEffect,useRef,useState,type FormEvent } from 'react';
import { cultureOpen,cultureSubmitted,sdgs,type CultureAccess,type CultureEntry,type CulturePublic } from '@/lib/culture-night';
import { cultureRequest,parseCultureAccess,readCultureAccess,saveCultureAccess,clearCultureAccess } from '@/lib/culture-night-client';
import { LocalizedLink as Link,useLocale } from './locale-provider';
import Brand from './brand';
import CultureSdgGrid from './culture-sdg-grid';
import CultureSdgDraw from './culture-sdg-draw';
import EventUpdates from './event-updates';
import CultureToast from './culture-toast';
import './culture-night.css';

export default function CultureNight(){
  const {locale}=useLocale();const en=locale==='en';
  const [state,setState]=useState<CulturePublic|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const [toast,setToast]=useState<{id:number;text:string}|null>(null);const toastSequence=useRef(0);
  const dismissToast=useCallback(()=>setToast(null),[]);
  const notify=(text:string)=>setToast({id:++toastSequence.current,text});
  const [drawCount,setDrawCount]=useState(1);const [draw,setDraw]=useState<{count:number;result:number[]|null;done:boolean}|null>(null);const [access,setAccess]=useState<CultureAccess|null>(null);const [entry,setEntry]=useState<CultureEntry|null>(null);
  const [scripts,setScripts]=useState({script_vi:'',script_en:''});const [recovery,setRecovery]=useState('');const [live,setLive]=useState(false);const success=useRef<HTMLHeadingElement>(null);
  const [showKey,setShowKey]=useState(false);
  const [connectionError,setConnectionError]=useState('');
  const applyState=useCallback((next:CulturePublic)=>setState(next),[]);
  const load=useCallback(async()=>{applyState(await cultureRequest<CulturePublic>('/api/culture-night',locale));setConnectionError('');},[applyState,locale]);
  const restore=useCallback(async(saved:CultureAccess)=>{
    const item=await cultureRequest<CultureEntry>(`/api/culture-night?id=${saved.id}`,locale,{headers:{Authorization:`Bearer ${saved.token}`}});
    setEntry(item);setAccess(saved);setScripts({script_vi:item.script_vi,script_en:item.script_en});saveCultureAccess(saved);
  },[locale]);
  useEffect(()=>{
    let active=true;
    load().catch(e=>{if(active)setConnectionError(e.message);});
    const saved=readCultureAccess();if(saved)restore(saved).catch(()=>{});
    const events=new EventSource('/api/culture-night/live');
    events.onmessage=e=>{if(active){try{applyState(JSON.parse(e.data));setConnectionError('');setLive(true);}catch{setLive(false);}}};
    events.onerror=()=>setLive(false);events.addEventListener('unavailable',()=>setLive(false));
    const interval=setInterval(()=>{if(!document.hidden)load().catch(()=>setLive(false));},15000);
    return()=>{active=false;events.close();clearInterval(interval);};
  },[applyState,load,restore]);
  useEffect(()=>{if(entry&&(!draw||draw.done)){success.current?.focus({preventScroll:true});success.current?.scrollIntoView({block:'nearest'});}},[entry?.id,draw?.done]);
  async function register(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy)return;setError('');dismissToast();
    const form=new FormData(event.currentTarget);setBusy(true);setDraw({count:drawCount,result:null,done:false});
    try{
      const saved=await cultureRequest<{entry:CultureEntry;token:string}>('/api/culture-night',locale,{method:'POST',body:JSON.stringify({chapter_id:Number(form.get('chapter')),contact_name:form.get('name'),phone:form.get('phone'),participants:Number(form.get('participants')),sdg_count:drawCount,consent:form.get('consent')==='on'})});
      const key={id:saved.entry.id,token:saved.token};saveCultureAccess(key);setAccess(key);setEntry(saved.entry);setScripts({script_vi:saved.entry.script_vi,script_en:saved.entry.script_en});setDraw({count:saved.entry.sdgs.length,result:saved.entry.sdgs,done:false});void load().catch(()=>{});
    }catch(e){setDraw(null);setError(e instanceof Error?e.message:'Error');void load().catch(()=>{});}finally{setBusy(false);}
  }
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!access||busy)return;setBusy(true);setError('');dismissToast();
    try{const updated=await cultureRequest<CultureEntry>('/api/culture-night',locale,{method:'PATCH',headers:{Authorization:`Bearer ${access.token}`},body:JSON.stringify({id:access.id,...scripts})});setEntry(updated);notify(en?'Narration saved.':'Đã lưu bản thuyết minh.');}catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  async function copyCode(){
    if(!access)return;
    try{await navigator.clipboard.writeText(`${access.id}.${access.token}`);setError('');notify(en?'Management code copied.':'Đã sao chép mã quản lý.');}
    catch{setShowKey(true);setError(en?'Copy the code manually.':'Vui lòng sao chép mã trong ô.');}
  }
  const registered=new Set(state?.allocations.map(a=>a.chapter_id));const drawnGoals=new Set(state?.allocations.map(a=>a.sdg_id)).size;
  return <main className="culture-page">
    {toast&&<CultureToast key={toast.id} text={toast.text} en={en} onDismiss={dismissToast}/>}
    <header className="culture-nav"><Brand variant="lfi"/><Link href="/">{en?'Back to NYC 2027':'Về NYC 2027'}</Link></header>
    <section className="culture-hero"><p className="eyebrow">CULTURE NIGHT · 15.01.2027</p><h1>17 SDGs<br/><em>Costume Challenge</em></h1><p className="culture-tagline">17 Colors – One Shared Impact</p><p>Wyndham Grand Vedana · {en?'Ninh Binh':'Ninh Bình'}</p><p>{en?'Celebrate creativity, local identity and a shared sustainable future through costume and storytelling.':'Lan tỏa sáng tạo, bản sắc địa phương và tương lai bền vững qua trang phục và câu chuyện của Chi hội.'}</p><a href="#culture-register" className="button gold">{entry?(en?'Manage registration':'Quản lý đăng ký'):(en?'Register your chapter':'Đăng ký cho Chi hội')}</a></section>
    <div className="culture-shell">
      <section className="culture-rules"><h2>{en?'One chapter. One performance. A shared impact.':'Một Chi hội. Một tiết mục. Chung tác động.'}</h2><ul>
        <li>{en?'Voluntary participation for 17 JCI Vietnam chapters. One performance per chapter; a maximum of 3 performers on stage.':'17 Chi hội JCI Vietnam tham gia tự nguyện. Mỗi Chi hội tối đa 01 tiết mục; tối đa 03 thành viên lên sân khấu.'}</li>
        <li>{en?'Choose how many SDGs to draw (1–3). The server draws from all 17 goals independently for each chapter. Different chapters may draw the same SDGs. Confirmed results cannot be redrawn.':'Chọn số lượng 01–03 SDGs muốn bốc. Mỗi Chi hội bốc ngẫu nhiên từ đủ 17 mục tiêu. Các Chi hội có thể bốc trùng SDGs với nhau. Không bốc lại sau khi xác nhận.'}</li>
        <li>{en?'Costume presentation and narration together must not exceed 90 seconds. Local culture, SDG colours and eco-friendly materials are encouraged.':'Trình diễn trang phục và thuyết minh tối đa 01 phút 30 giây. Khuyến khích bản sắc địa phương, màu sắc SDG và vật liệu thân thiện môi trường.'}</li>
        <li>{en?'Vietnamese and English narration may be added after registration. No concept, video, music or costume photos are required to register. The COC supplies visuals and music.':'Bổ sung thuyết minh tiếng Việt và tiếng Anh sau khi đăng ký. Không cần khai báo ý tưởng, tải video, nhạc hay ảnh trang phục khi đăng ký. BTC phụ trách video trình chiếu và nhạc nền.'}</li>
        <li>{en?'To change drawn SDGs, contact the COC at 0941752949.':'Muốn đổi SDG sau đăng ký, vui lòng liên hệ BTC 0941752949.'}</li>
      </ul><p>{state?.settings.rehearsal_at?(en?'Confirmed rehearsal: ':'Tổng duyệt đã xác nhận: ')+new Date(state.settings.rehearsal_at).toLocaleString(en?'en-GB':'vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):(en?'Rehearsal time will be confirmed by the COC.':'Thời gian tổng duyệt sẽ được BTC xác nhận.')}</p>
      <div className="culture-rule-columns"><div><h3>{en?'Scoring · 100 points':'Chấm điểm · 100 điểm'}</h3>{!state?.settings.scoring_confirmed&&<p className="culture-badge">{en?'Proposed · Awaiting COC confirmation':'Đề xuất · Chờ BTC xác nhận'}</p>}<ul><li>{en?'Idea & creativity: 30':'Ý tưởng & sáng tạo: 30'}</li><li>{en?'SDG meaning & message: 30':'Ý nghĩa & thông điệp SDGs: 30'}</li><li>{en?'Costume design & aesthetics: 25':'Thiết kế & thẩm mỹ: 25'}</li><li>{en?'Performance & narration: 15':'Trình diễn & thuyết minh: 15'}</li></ul><p>{en?'No extra points for selecting more SDGs; 1, 2 and 3 SDGs are assessed equally.':'Không cộng điểm theo số SDG; lựa chọn 1, 2 hoặc 3 SDGs đều được đánh giá công bằng.'}</p></div><div><h3>{en?'Awards · 6,000,000 VND':'Giải thưởng · 6.000.000 VNĐ'}</h3><p>01 · {en?'First prize':'Giải Nhất'}: 3.000.000 VNĐ</p><p>02 · {en?'Second prize':'Giải Nhì'}: 2.000.000 VNĐ</p><p>03 · {en?'Third prize':'Giải Ba'}: 1.000.000 VNĐ</p></div></div></section>
      <section id="culture-register" className="culture-registration"><h2>{draw&&!draw.done?(en?'Drawing your SDGs':'Đang bốc thăm SDGs'):entry?(en?'Your chapter is registered':'Chi hội đã đăng ký thành công'):(en?'Discover your impact':'Bốc sắc màu, tạo tác động')}</h2>
        <div className="culture-stats" aria-live="polite"><span>{en?'SDGs to draw':'Số SDG muốn bốc'} <b>{drawCount}/3</b></span><span>{en?'SDGs represented':'SDG có Chi hội'} <b>{state?`${drawnGoals}/17`:'—'}</b></span><span>{en?'Draw pool':'Mục tiêu bốc thăm'} <b>17</b></span><span>{en?'Chapters':'Chi hội đã đăng ký'} <b>{state?registered.size:'—'}</b></span></div>
        <p className="culture-live">{live?(en?'● Live allocation updates':'● Đang cập nhật phân bổ trực tiếp'):(en?'Allocation updates refresh automatically.':'Danh sách phân bổ tự động cập nhật.')} <button type="button" onClick={()=>load().catch(e=>setError(e.message))}>{en?'Refresh':'Làm mới'}</button></p>
        {(error||connectionError)&&<p className="form-error" role="alert">{error||connectionError}</p>}
        {draw&&<CultureSdgDraw count={draw.count} result={draw.result} en={en} onComplete={()=>setDraw(current=>current&&!current.done?{...current,done:true}:current)}/>}
        {!entry&&<form onSubmit={register} hidden={!!draw}><div className="form-grid">
          <label className="field">{en?'Chapter *':'Chi hội *'}<select name="chapter" required disabled={busy||!state} defaultValue=""><option value="" disabled>{en?'Select your chapter':'Chọn Chi hội'}</option>{state?.chapters.map(c=><option key={c.id} value={c.id} disabled={registered.has(c.id)}>{c.name}{registered.has(c.id)?(en?' · Registered':' · Đã đăng ký'):''}</option>)}</select></label>
          <label className="field">{en?'Person in charge *':'Họ tên người phụ trách *'}<input name="name" required maxLength={120} pattern=".*\S.*" autoComplete="name" disabled={busy}/></label>
          <label className="field">{en?'Contact phone *':'Số điện thoại liên hệ *'}<input name="phone" required type="tel" pattern="[+0-9 \(\)\-]{8,30}" maxLength={30} autoComplete="tel" disabled={busy}/></label>
          <label className="field">{en?'Expected performers (1–3) *':'Số thành viên trình diễn dự kiến (1–3) *'}<input name="participants" type="number" min={1} max={3} step={1} required disabled={busy}/></label>
        </div><fieldset className="culture-draw-choice" disabled={busy||!state||!cultureOpen(state.settings,new Date(state.server_time))}><legend>{en?'How many SDGs will you draw?':'Bạn muốn bốc bao nhiêu SDGs?'}</legend><div className="culture-draw-options">{[1,2,3].map(count=><label key={count}><input type="radio" name="sdg_count" value={count} checked={drawCount===count} onChange={()=>setDrawCount(count)}/><span>{count} SDG{count>1?'s':''}</span></label>)}</div><p>{en?'All 17 goals have an equal chance; different chapters can draw the same goals. The draw and registration happen together; there is no preview or reroll.':'Cả 17 mục tiêu đều có cơ hội như nhau; các Chi hội có thể bốc trùng mục tiêu. Bốc thăm đồng thời xác nhận đăng ký; không bốc thử hoặc bốc lại.'}</p></fieldset><details><summary>{en?'View all 17 SDGs and allocations':'Xem 17 SDGs và các Chi hội đã đăng ký'}</summary><CultureSdgGrid state={state} en={en}/></details>
        <label className="consent"><input name="consent" type="checkbox" required disabled={busy}/>{en?'I have read and agree to the competition rules above.':'Tôi đã đọc và đồng ý với thể lệ cuộc thi ở trên.'}</label>
        {state&&!cultureOpen(state.settings,new Date(state.server_time))&&<p className="culture-message">{en?'Registration is not currently open.':'Đăng ký hiện chưa mở hoặc đã đóng.'}</p>}
        <p>{en?'Only chapter names, logos and drawn SDGs are public. Contact details and narration remain private.':'Chỉ công khai tên, logo Chi hội và SDGs được bốc. Thông tin liên hệ và thuyết minh được bảo mật.'}</p>
        <button className="button navy full" disabled={busy||!state||!cultureOpen(state.settings,new Date(state.server_time))}>{busy?(en?'Drawing…':'Đang bốc thăm…'):(en?'Draw SDGs & register':'Bốc thăm SDGs & đăng ký')}</button></form>}
        {entry&&(!draw||draw.done)&&<div className="culture-entry"><h3 ref={success} tabIndex={-1}>{state?.chapters.find(c=>c.id===entry.chapter_id)?.name}</h3><p>{en?'Drawn SDGs':'SDGs đã bốc'}: {entry.sdgs.map(id=>`${id}. ${en?sdgs[id-1].en:sdgs[id-1].vi}`).join(' · ')}</p><p>{en?'Expected performers':'Số thành viên dự kiến'}: {entry.participants}</p>
          {access&&<div className="culture-access"><label className="field">{en?'Private management code · save this securely':'Mã quản lý riêng · vui lòng lưu giữ'}<input readOnly type={showKey?'text':'password'} value={`${access.id}.${access.token}`} onFocus={e=>e.currentTarget.select()}/></label><label className="consent"><input type="checkbox" checked={showKey} onChange={e=>setShowKey(e.target.checked)}/>{en?'Show management code':'Hiện mã quản lý'}</label><button type="button" onClick={copyCode}>{en?'Copy code':'Sao chép mã'}</button><p>{en?'This code grants access to your narration. Share it only with authorised chapter representatives.':'Mã này cấp quyền cập nhật thuyết minh. Chỉ chia sẻ với người phụ trách được Chi hội ủy quyền.'}</p></div>}
          <form onSubmit={save}><h3>{en?'Bilingual narration':'Thuyết minh song ngữ'}</h3><p>{en?'Submit both languages here. Save drafts at any time; the submission is complete when both fields contain text. The entire performance including narration must fit within 90 seconds.':'Gửi nội dung Việt – Anh tại đây. Có thể lưu bản nháp; được tính đã nộp khi đủ cả hai ngôn ngữ. Tổng trình diễn và thuyết minh tối đa 90 giây.'}</p><p className="culture-badge">{cultureSubmitted(entry)?(en?'Both languages submitted':'Đã nộp đủ hai ngôn ngữ'):(en?'Narration incomplete':'Chưa nộp đủ thuyết minh')}</p><label className="field">Tiếng Việt<textarea rows={7} maxLength={20000} value={scripts.script_vi} onChange={e=>setScripts({...scripts,script_vi:e.target.value})}/></label><label className="field">English<textarea rows={7} maxLength={20000} value={scripts.script_en} onChange={e=>setScripts({...scripts,script_en:e.target.value})}/></label><button className="button navy" disabled={busy}>{busy?'…':en?'Save narration':'Lưu thuyết minh'}</button></form>
          <button type="button" className="culture-close" onClick={()=>{clearCultureAccess();setEntry(null);setAccess(null);setScripts({script_vi:'',script_en:''});setRecovery('');setShowKey(false);setDraw(null);}}>{en?'Close private session':'Đóng phiên quản lý'}</button><CultureSdgGrid state={state} en={en}/>
        </div>}
        {!entry&&<details className="culture-recover"><summary>{en?'Already registered? Update your narration':'Đã đăng ký? Cập nhật thuyết minh'}</summary><form onSubmit={async e=>{e.preventDefault();const saved=parseCultureAccess(recovery);if(!saved){setError(en?'Invalid management code.':'Mã quản lý không hợp lệ.');return;}setBusy(true);setError('');try{await restore(saved);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}><label className="field">{en?'Private management code':'Mã quản lý riêng'}<input type="password" autoComplete="off" required value={recovery} onChange={e=>setRecovery(e.target.value)}/></label><button className="button navy" disabled={busy}>{en?'Open registration':'Mở đăng ký'}</button></form></details>}
      </section>
      <p className="culture-attribution"><a href="https://www.un.org/sustainabledevelopment/" target="_blank" rel="noopener noreferrer">United Nations Sustainable Development Goals</a>. The content of this publication has not been approved by the United Nations and does not reflect the views of the United Nations or its officials or Member States.</p>
      <EventUpdates en={en}/>
    </div>
  </main>;
}
