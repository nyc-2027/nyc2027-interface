'use client';
import { useEffect, useRef, useState } from 'react';
import type { SheetsStatus } from '@/lib/sheets-server';

export default function AdminSheetsSync() {
 const [status,setStatus]=useState<SheetsStatus|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [error,setError]=useState('');
 const stop=useRef(false);
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/admin/sheets',{signal:controller.signal}).then(async response=>{
   if(response.status===401){location.assign('/admin/login');return;}
   const data=await response.json();if(!response.ok)throw new Error(data.error);setStatus(data);
  }).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Không tải được trạng thái Sheets.');});
  return ()=>{controller.abort();stop.current=true;};
 },[]);
 async function sync(all:boolean) {
  if(busy)return;
  if(all&&!window.confirm('Đồng bộ toàn bộ đơn đăng ký sang Google Sheets? Thông tin và trạng thái trên Sheet sẽ được cập nhật theo Supabase; không áp dụng bộ lọc hiện tại.'))return;
  stop.current=false;setBusy(true);setError('');setMessage('Đang đồng bộ…');let synced=0;
  try {
   let mode=all?'all':'pending';
   do {
    const response=await fetch('/api/admin/sheets',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode})});
    if(response.status===401){location.assign('/admin/login');return;}
    const result=await response.json();
    if(typeof result.pending==='number')setStatus(result);
    if(!response.ok)throw new Error(result.error||'Không đồng bộ được.');
    synced+=result.synced||0;
    if(result.busy){setMessage(`Đã đồng bộ ${synced} đơn. Một tiến trình khác đang chạy; bấm Đồng bộ đơn đang chờ để kiểm tra lại.`);break;}
    setMessage(`Đã đồng bộ ${synced} đơn · Còn ${result.pending} đơn chờ.`);
    if(!result.pending)break;
    mode='pending';
   } while(!stop.current);
   if(stop.current)setMessage(`Đã tạm dừng sau ${synced} đơn. Các đơn còn lại vẫn nằm trong hàng đợi.`);
  }catch(e){setMessage('');setError(e instanceof Error?e.message:'Không đồng bộ được Google Sheets.');}
  finally{setBusy(false);}
 }
 return <section className="admin-sheets-panel" aria-label="Đồng bộ Google Sheets" aria-busy={busy}>
  <div><h2>Google Sheets</h2><p>{status?status.configured?`${status.pending} / ${status.total} đơn đang chờ đồng bộ`:'Chưa cấu hình kết nối Google Sheets trên server.':'Đang kiểm tra kết nối…'}</p>
  {status?.lastSyncedAt&&<small>Lần ghi thành công gần nhất: {new Date(status.lastSyncedAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</small>}</div>
  <div className="admin-sheets-actions"><button className="button navy" disabled={busy||!status?.configured} onClick={()=>void sync(true)}>Đồng bộ tất cả Google Sheets</button><button className="button glass" disabled={busy||!status?.configured} onClick={()=>void sync(false)}>Đồng bộ đơn đang chờ</button>{busy&&<button className="button glass" onClick={()=>{stop.current=true;setMessage('Sẽ dừng sau lô đang xử lý…');}}>Dừng sau lô hiện tại</button>}</div>
  <p className="admin-export-note">Bao gồm dữ liệu cũ. Ghép theo mã đăng ký; thông tin trên Sheet được cập nhật từ Supabase.</p>
  {message&&<p role="status">{message}</p>}{(error||status?.lastError)&&<p className="form-error" role="alert">{error||status?.lastError}</p>}
 </section>;
}
