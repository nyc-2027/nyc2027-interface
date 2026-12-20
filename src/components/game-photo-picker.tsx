'use client';
import { useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { useGameFeedback } from './game-toast';
export default function GamePhotoPicker({en,busy}:{en:boolean;busy:boolean}) {
 const input=useRef<HTMLInputElement>(null);
 const [file,setFile]=useState<File|null>(null);const [preview,setPreview]=useState('');const [error,setError]=useState('');
 useGameFeedback('',error);
 useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
 function clear(){if(input.current)input.current.value='';setFile(null);}
 return <div className="game-photo-picker"><label><span className="game-photo-label"><ImagePlus size={18}/>{en?'Choose your photo':'Chọn ảnh của bạn'}</span><small>JPG, PNG, WebP · {en?'up to':'tối đa'} 5 MB</small><input ref={input} name="file" type="file" accept="image/jpeg,image/png,image/webp" required disabled={busy} onChange={event=>{
  setError('');const next=event.currentTarget.files?.[0];if(!next){setFile(null);return;}
  if(!['image/jpeg','image/png','image/webp'].includes(next.type)||!next.size||next.size>5*1024*1024){clear();setError(en?'Choose a JPG, PNG or WebP image under 5 MB.':'Chọn ảnh JPG, PNG hoặc WebP không quá 5 MB.');return;}
  setFile(next);
 }}/></label>{preview&&file&&<figure className="game-photo-preview"><div><img src={preview} alt={en?'Selected photo preview':'Xem trước ảnh đã chọn'} onError={()=>{clear();setError(en?'Cannot preview this image. Please choose another file.':'Không đọc được ảnh này. Vui lòng chọn ảnh khác.');}}/><button type="button" disabled={busy} onClick={clear} aria-label={en?'Remove selected photo':'Bỏ ảnh đã chọn'}><X size={18}/></button></div><figcaption><span>{file.name}</span><small>{(file.size/1024/1024).toFixed(2)} MB · {en?'Preview only — not submitted yet':'Ảnh xem trước — chưa gửi'}</small></figcaption></figure>}{error&&<p className="game-error">{error}</p>}</div>;
}
