'use client';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
type Toast = { id:number;message:string;kind:'success'|'error' };
let sequence=0;
export function useGameFeedback(message:string,error:string) {
 useEffect(()=>{if(message&&!/\d+%$/.test(message))window.dispatchEvent(new CustomEvent('nyc-game-toast',{detail:{id:++sequence,message,kind:'success'}}));},[message]);
 useEffect(()=>{if(error)window.dispatchEvent(new CustomEvent('nyc-game-toast',{detail:{id:++sequence,message:error,kind:'error'}}));},[error]);
}
function ToastItem({toast,onDismiss}:{toast:Toast;onDismiss:(id:number)=>void}) {
 const reduced=useReducedMotion();const [paused,setPaused]=useState(false);
 useEffect(()=>{if(paused)return;const timeout=setTimeout(()=>onDismiss(toast.id),toast.kind==='error'?9000:5000);return()=>clearTimeout(timeout);},[paused,toast.id,toast.kind,onDismiss]);
 return <motion.div layout initial={{opacity:0,y:reduced?0:12,scale:reduced?1:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,x:reduced?0:20}} transition={{duration:reduced?0:.22}} className={`game-toast ${toast.kind}`} role={toast.kind==='error'?'alert':'status'} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}>
  {toast.kind==='error'?<CircleAlert size={21}/>:<CheckCircle2 size={21}/>}<span>{toast.message}</span><button type="button" aria-label="Đóng / Dismiss" onClick={()=>onDismiss(toast.id)}><X size={17}/></button>
 </motion.div>;
}
export default function GameToastHost() {
 const [toasts,setToasts]=useState<Toast[]>([]);
 useEffect(()=>{const receive=(event:Event)=>{const toast=(event as CustomEvent<Toast>).detail;setToasts(old=>[...old.slice(-2),toast]);};window.addEventListener('nyc-game-toast',receive);return()=>window.removeEventListener('nyc-game-toast',receive);},[]);
 const dismiss=useCallback((id:number)=>setToasts(old=>old.filter(toast=>toast.id!==id)),[]);
 return <aside className="game-toasts" aria-label="Thông báo / Notifications"><AnimatePresence initial={false}>{toasts.map(toast=><ToastItem key={toast.id} toast={toast} onDismiss={dismiss}/>)}</AnimatePresence></aside>;
}
