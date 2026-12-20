'use client';
import { useEffect, useRef, useState } from 'react';
export type GameAdminDialogRequest = { title:string; description:string; confirm:string; danger?:boolean; fields?:{name:string;label:string;type?:'text'|'password'|'textarea';minLength?:number}[]; onConfirm:(form:FormData)=>Promise<boolean> };
export default function GameAdminDialog({ request, onClose }:{request:GameAdminDialogRequest;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  useEffect(()=>{ref.current?.showModal();},[]);
  return <dialog ref={ref} className="game-action-dialog" aria-labelledby="game-dialog-title" onCancel={event=>{if(busy)event.preventDefault();}} onClose={onClose}>
    <form onSubmit={async event=>{event.preventDefault();setBusy(true);setError('');try{if(await request.onConfirm(new FormData(event.currentTarget)))onClose();else setError('Chưa thực hiện được. Kiểm tra thông tin và thử lại; chi tiết lỗi hiển thị trong trang điều hành.');}catch{setError('Không kết nối được. Vui lòng thử lại.');}finally{setBusy(false);}}}>
      <span className="game-kicker">Impactor · Điều hành</span><h2 id="game-dialog-title">{request.title}</h2><p>{request.description}</p>
      {request.fields?.map(field=><label key={field.name}>{field.label}{field.type==='textarea'?<textarea name={field.name} minLength={field.minLength} maxLength={500} rows={3} required/>:<input type={field.type||'text'} name={field.name} required minLength={field.minLength} maxLength={field.type==='password'?128:500} autoComplete={field.type==='password'?'new-password':'off'}/>}</label>)}
      {error&&<p className="game-error" role="alert">{error}</p>}
      <div className="game-dialog-actions"><button type="button" className="game-button secondary" disabled={busy} onClick={onClose}>Hủy</button><button className={`game-button ${request.danger?'danger':''}`} disabled={busy}>{busy?'Đang xử lý…':request.confirm}</button></div>
    </form>
  </dialog>;
}
