'use client';
import { useEffect, useRef, useState } from 'react';
import { gameRequest, type GameChallenge, type GameQuiz, type GameState } from '@/lib/game-types';
import GameScanner from './game-scanner';
export default function GameChallengePanel({ challenge, state, onComplete, en }: { challenge: GameChallenge; state: GameState; onComplete: () => Promise<void>; en: boolean }) {
  const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [quiz, setQuiz] = useState<GameQuiz|null>(null); const [remaining, setRemaining] = useState(60); const [result, setResult] = useState<{points: number;correct:number}|null>(null);
  const deadline = useRef(0); const finishing = useRef(false); const queue = useRef(Promise.resolve());
  const [saving, setSaving] = useState(false);
  const ch = challenge;
  const done = state.forms.includes(ch.id); const submission = state.submissions.find(s => s.challenge_id === ch.id);
  const now = new Date(state.serverTime).getTime();
  const open = !!state.player.checkedIn && !state.settings.paused && !state.settings.finalized && ch.status === 'ACTIVE' && (!ch.open_at || now >= Date.parse(ch.open_at)) && (!ch.close_at || now <= Date.parse(ch.close_at));
  async function perform(action: string, data: Record<string,unknown> = {}) {
    setBusy(true); setError(''); setMessage('');
    try { const value = await gameRequest('/api/game', { action, challenge: ch.id, ...data }); await onComplete(); setMessage(en ? 'Saved successfully.' : 'Đã ghi nhận thành công.'); return value; }
    catch(e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function finishQuiz() {
    if (finishing.current) return;
    finishing.current = true; setBusy(true); setError('');
    try { await queue.current; const value = await gameRequest<{points:number;correct:number}>('/api/game', { action:'quiz_finish', challenge: ch.id }); setResult(value); setQuiz(null); await onComplete(); }
    catch(e) { setError((e as Error).message); } finally { setBusy(false); finishing.current = false; }
  }
  useEffect(() => {
    if (!quiz || quiz.finished) return;
    const timer = setInterval(() => { const seconds = Math.max(0,Math.ceil((deadline.current-Date.now())/1000)); setRemaining(seconds); if (!seconds) void finishQuiz(); }, 250);
    return () => clearInterval(timer);
    // The server deadline remains authoritative; changing selection does not reset it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz?.deadline]);
  function saveAnswer(question: string, answer: number) {
    setSaving(true); setError('');
    queue.current = queue.current.catch(() => {}).then(async () => {
      try { await gameRequest('/api/game', { action:'quiz_answer', challenge: ch.id, question, answer }); setQuiz(previous => previous ? { ...previous, answers: { ...previous.answers, [question]: answer } } : previous); }
      catch(e) { setError((e as Error).message); }
      finally { setSaving(false); }
    });
  }
  async function upload(form: HTMLFormElement) {
    setBusy(true); setError(''); setMessage('');
    try {
      const data = new FormData(form); data.set('challenge',ch.id); data.set('consent','true');
      const file = data.get('file'); if (!(file instanceof File) || file.size > 5*1024*1024) throw new Error(en ? 'Please choose an image under 5 MB.' : 'Chọn ảnh dưới 5 MB.');
      await new Promise<void>((resolve,reject) => {
        const xhr = new XMLHttpRequest(); xhr.open('POST','/api/game/upload');
        xhr.upload.onprogress = e => { if (e.lengthComputable) setMessage(`${en ? 'Uploading' : 'Đang tải ảnh'} ${Math.round(e.loaded/e.total*100)}%`); };
        xhr.onerror = () => reject(new Error(en ? 'Connection lost. Please retry.' : 'Mất kết nối. Vui lòng thử lại.'));
        xhr.onload = () => { try { const response = JSON.parse(xhr.responseText); if (xhr.status>=400) reject(new Error(response.error)); else resolve(); } catch { reject(new Error('Upload unavailable')); } }; xhr.send(data);
      });
      await onComplete(); setMessage(ch.kind==='review' ? (en ? 'Submitted for review.' : 'Đã gửi, chờ BTC duyệt.') : (en ? 'Photo recorded.' : 'Đã ghi nhận ảnh.'));
    } catch(e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <section className="game-task-panel" aria-labelledby="game-task-title">
    <span className="game-kicker">{ch.id} · {ch.max_points} XP</span><h2 id="game-task-title">{ch.name}</h2><p>{en && ch.description_en ? ch.description_en : ch.description}</p>
    {ch.close_at && <p className="game-muted">{en ? 'Closes' : 'Hạn'}: {new Date(ch.close_at).toLocaleString(en?'en-GB':'vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (UTC+7)</p>}
    {!open && !quiz && <p className="game-notice">{!state.player.checkedIn ? (en ? 'Please check in with the COC to unlock on-site challenges.' : 'Đến bàn BTC check-in để mở quyền làm nhiệm vụ.') : (en ? 'This challenge is currently locked, paused or closed.' : 'Nhiệm vụ đang khóa, tạm dừng hoặc đã đóng.')}</p>}
    {open && (ch.kind==='event' || ch.kind==='member') && <GameScanner en={en} onScan={async token => { const res = await gameRequest('/api/game',{action:'scan',token}); setMessage(res.name ? `${en ? 'Connected with' : 'Đã kết nối'} ${res.name}` : (en ? 'Recorded.' : 'Đã ghi nhận.')); await onComplete(); }} />}
    {ch.kind==='form' && (done ? <p className="game-notice">{en ? 'Your response has been recorded.' : 'Đã ghi nhận câu trả lời của bạn.'}</p> : open && <form onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); void perform('form',{ choice:form.get('choice'),text:form.get('text'),share:form.get('share')==='on' }); }}>
      <label>{ch.id==='P02' ? (en ? 'How do you feel?' : 'Bạn cảm thấy thế nào?') : (en ? 'Collaboration area' : 'Lĩnh vực hợp tác')}<select name="choice" required defaultValue=""><option value="" disabled>{en ? 'Choose an option' : 'Chọn một mục'}</option>{(ch.id==='P02' ? [['happy','Vui vẻ / Happy'],['excited','Hào hứng / Excited'],['calm','Bình yên / Calm'],['tired','Mệt / Tired'],['other','Khác / Other']] : [['training','Đào tạo / Training'],['leadership','Lãnh đạo / Leadership'],['community','Cộng đồng / Community'],['sdgs','SDGs'],['business','Kinh doanh / Business'],['media','Truyền thông / Media'],['chapter','Phát triển Chapter / Chapter development'],['international','Quốc tế / International']]).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label>{en ? 'Your thoughts' : 'Chia sẻ của bạn'}<textarea name="text" maxLength={2000} rows={4} placeholder={en ? `At least ${ch.id==='P02'?20:30} characters for full points` : `Từ ${ch.id==='P02'?20:30} ký tự để nhận đủ điểm`} /></label>
      {ch.id==='T01' && <label className="game-check"><input type="checkbox" name="share" />{en ? 'I agree to share this idea with other participants.' : 'Tôi đồng ý chia sẻ ý tưởng với các đại biểu khác.'}</label>}
      <button className="game-button" disabled={busy}>{en ? 'Submit response' : 'Gửi câu trả lời'}</button>
    </form>)}
    {ch.kind==='quiz' && <>
      {!quiz && open && <button className="game-button" disabled={busy} onClick={async () => { setError(''); setBusy(true); try { const value = await gameRequest<GameQuiz>('/api/game',{action:'quiz_start',challenge:ch.id}); setQuiz(value); deadline.current=Date.now()+Date.parse(value.deadline)-Date.parse(value.serverTime); setRemaining(Math.max(0,Math.ceil((deadline.current-Date.now())/1000))); if(value.finished) setMessage(en?'You have already completed this quiz.':'Bạn đã hoàn thành quiz này.'); } catch(e){setError((e as Error).message);} finally{setBusy(false);} }}>{en ? 'Start / resume quiz · 60s' : 'Bắt đầu / tiếp tục quiz · 60 giây'}</button>}
      {quiz && !quiz.finished && <div className="game-quiz"><p className="game-timer" role="timer">{remaining}s <small>{saving ? (en?'Saving…':'Đang lưu…') : (en?'Answers saved after each selection':'Đáp án được lưu sau mỗi lựa chọn')}</small></p>
        {quiz.questions.map((q,index) => <fieldset key={q.id}><legend>{index+1}. {q.prompt}</legend>{q.choices.map((choice,i) => <label className="game-choice" key={i}><input type="radio" name={q.id} checked={quiz.answers[q.id]===i} disabled={busy || remaining===0} onChange={() => saveAnswer(q.id,i)} />{choice}</label>)}</fieldset>)}
        <button className="game-button" disabled={busy || saving} onClick={() => void finishQuiz()}>{en?'Submit saved answers':'Nộp các đáp án đã lưu'}</button>
      </div>}
      {result && <p className="game-success">{result.correct}/5 · {result.points} XP</p>}
    </>}
    {(ch.kind==='upload' || ch.kind==='review') && <>
      {submission && <p className="game-notice">{submission.status==='APPROVED' ? (en?'Approved':'Đã ghi nhận') : submission.status==='REJECTED' ? (en?'Rejected; you can resubmit before closing.':'Bị từ chối; có thể gửi lại trước hạn.') : (en?'Awaiting COC review.':'Đang chờ BTC duyệt.')} {submission.reason}</p>}
      {open && (!submission || submission.status==='REJECTED') && <form onSubmit={event => {event.preventDefault(); void upload(event.currentTarget);}}>
        <label>{en?'Photo · JPG, PNG, WebP · up to 5 MB':'Ảnh · JPG, PNG, WebP · tối đa 5 MB'}<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
        <label>Caption<textarea name="caption" rows={4} maxLength={2000} defaultValue={submission?.caption || (ch.id==='C01'?'#NYC2027 #JCIVietnam #LeadingForImpact #ImpactorChallenge':'')} /></label>
        {ch.id==='C01' && <button type="button" className="game-text-button" onClick={event => { const form=event.currentTarget.form; const text=(form?.elements.namedItem('caption') as HTMLTextAreaElement)?.value; navigator.clipboard.writeText(text || '').then(()=>setMessage(en?'Caption copied':'Đã sao chép caption')).catch(()=>setError(en?'Please copy the caption manually.':'Vui lòng sao chép caption thủ công.')); }}>{en?'Copy caption':'Sao chép caption'}</button>}
        <label className="game-check"><input type="checkbox" required />{en?'I have permission to submit this photo for the game. Public media use requires separate consent.':'Tôi có quyền gửi ảnh này để tham gia game. Sử dụng ảnh truyền thông cần sự đồng ý riêng.'}</label>
        <button className="game-button" disabled={busy}>{busy?'…':(en?'Submit photo':'Gửi ảnh')}</button>
      </form>}
    </>}
    {message && <p className="game-success" role="status">{message}</p>}{error && <p className="game-error" role="alert">{error}</p>}
  </section>;
}
