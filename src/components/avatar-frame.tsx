'use client';

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Download, ImagePlus, Move, RotateCcw, RotateCw, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import Brand from './brand';
import { avatarGeometry, drawAvatar, initialAvatarView, type AvatarView } from '@/lib/avatar-crop';
import './avatar-frame.css';

export default function AvatarFrame() {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [frame, setFrame] = useState<HTMLImageElement | null>(null);
  const [view, setView] = useState<AvatarView>(initialAvatarView);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [round, setRound] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const photoUrl = useRef('');
  const revision = useRef(0);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    let active = true;
    const image = new Image(); image.src = '/images/frame.webp';
    image.onload = () => { if (active) setFrame(image); };
    image.onerror = () => { if (active) setError('Chưa tải được khung hình. Vui lòng tải lại trang.'); };
    return () => { active = false; revision.current++; if (photoUrl.current) URL.revokeObjectURL(photoUrl.current); };
  }, []);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (context) drawAvatar(context, 1000, photo, frame, view);
  }, [photo, frame, view]);

  function updateView(change: (previous: AvatarView) => AvatarView) {
    if (!photo) return;
    setView(previous => avatarGeometry(photo.naturalWidth, photo.naturalHeight, change(previous)).view);
    setStatus('');
  }

  async function upload(file?: File) {
    if (!file) return;
    setError(''); setStatus('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Chọn ảnh JPG, PNG hoặc WebP. Với ảnh HEIC, hãy đổi sang JPG trước nhé.'); return; }
    if (file.size > 20 * 1024 * 1024) { setError('Ảnh vượt quá 20 MB. Hãy chọn ảnh có dung lượng nhỏ hơn.'); return; }
    const current = ++revision.current;
    setLoading(true);
    const url = URL.createObjectURL(file);
    try {
      const image = new Image(); image.src = url;
      await image.decode();
      if (current !== revision.current) { URL.revokeObjectURL(url); return; }
      if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 60_000_000) throw new Error('dimensions');
      if (photoUrl.current) URL.revokeObjectURL(photoUrl.current);
      photoUrl.current = url;
      setPhoto(image); setView(initialAvatarView);
      setStatus('Đã thêm ảnh. Kéo ảnh trong khung để căn vị trí.');
    } catch {
      URL.revokeObjectURL(url);
      if (current === revision.current) setError('Không đọc được ảnh hoặc ảnh quá lớn. Hãy thử ảnh JPG, PNG, WebP khác (tối đa 60 megapixel).');
    } finally { if (current === revision.current) setLoading(false); }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) { void upload(event.target.files?.[0]); event.target.value = ''; }
  function drop(event: DragEvent) { event.preventDefault(); setDragging(false); if (!saving) void upload(event.dataTransfer.files[0]); }
  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (!photo || loading || saving || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
  function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
    const previous = pointer.current;
    if (!previous || previous.id !== event.pointerId) return;
    const size = event.currentTarget.getBoundingClientRect().width;
    const x = (event.clientX - previous.x) / size, y = (event.clientY - previous.y) / size;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    updateView(value => ({ ...value, x: value.x + x, y: value.y + y }));
  }
  async function download() {
    if (!photo || !frame || loading || saving) return;
    setSaving(true); setError(''); setStatus('');
    try {
      const output = document.createElement('canvas'); output.width = frame.naturalWidth; output.height = frame.naturalWidth;
      const context = output.getContext('2d');
      if (!context) throw new Error('canvas');
      drawAvatar(context, output.width, photo, frame, view);
      const blob = await new Promise<Blob>((resolve,reject) => output.toBlob(value => value ? resolve(value) : reject(new Error('export')), 'image/png'));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'NYC2027-avatar.png';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus('Đã tạo ảnh PNG. Kiểm tra mục tải xuống trên thiết bị của bạn nhé!');
    } catch { setError('Chưa tạo được ảnh tải xuống. Vui lòng thử lại.'); }
    finally { setSaving(false); }
  }

  return <div className="avatar-page">
    <header className="avatar-header"><Brand/><Link href="/" className="avatar-return"><ArrowLeft size={16}/>Về trang sự kiện</Link></header>
    <main className="avatar-main">
      <div className="avatar-intro"><p>2027 JCI Vietnam New Year Convention</p><h1>Khung hình của bạn.<br/>Dấu ấn của chúng ta.</h1><span>Thêm ảnh, căn chỉnh và mang tinh thần NYC 2027 lên avatar của bạn.</span></div>
      <div className="avatar-workspace">
        <section className="avatar-preview" aria-label="Xem trước avatar">
          <div className="avatar-preview-top"><span><span className="avatar-live-dot"/>Xem trước</span><button type="button" aria-pressed={round} onClick={()=>setRound(value=>!value)}>{round?'Xem ảnh vuông':'Xem avatar tròn'}</button></div>
          <div className="avatar-stage-space"><div className={`avatar-stage ${round?'is-round':''} ${dragging?'is-dragging':''}`} onDragOver={event=>{event.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={drop}>
            <canvas ref={canvas} width={1000} height={1000} tabIndex={photo?0:-1} role="img" aria-label="Ảnh avatar ghép khung NYC 2027" aria-describedby="avatar-drag-help" className={photo?'has-photo':''}
              onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}} onLostPointerCapture={()=>{pointer.current=null;}}
              onKeyDown={event=>{const direction={ArrowLeft:[-.01,0],ArrowRight:[.01,0],ArrowUp:[0,-.01],ArrowDown:[0,.01]}[event.key];if(direction){event.preventDefault();updateView(value=>({...value,x:value.x+direction[0],y:value.y+direction[1]}));}}}/>
            {(loading||!frame)&&<div className="avatar-loading" role="status">{loading?'Đang mở ảnh…':'Đang tải khung…'}</div>}
          </div></div>
          <p id="avatar-drag-help"><Move size={15}/><span className="avatar-drag-desktop">{photo?'Kéo để căn vị trí · Dùng phím mũi tên để chỉnh nhẹ':'Ảnh của bạn sẽ xuất hiện bên trong khung'}</span><span className="avatar-drag-mobile">{photo?'Kéo ảnh để căn vị trí':'Chọn ảnh để bắt đầu'}</span></p>
          <span className="avatar-output-note">PNG 2000 × 2000 px · Khung chính thức NYC 2027</span>
        </section>
        <section className="avatar-tools" aria-label="Chỉnh sửa avatar">
          <div className="avatar-tool-heading"><span>Ảnh đại diện</span><h2>Sẵn sàng tạo dấu ấn?</h2><p>Chọn một bức ảnh rõ mặt để lên khung đẹp nhất.</p></div>
          <input ref={input} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} aria-label="Tải ảnh đại diện lên" disabled={loading||saving}/>
          <button className="avatar-upload" type="button" onClick={()=>input.current?.click()} disabled={loading||saving} onDragOver={event=>event.preventDefault()} onDrop={drop}>
            {photo?<ImagePlus size={27}/>:<Upload size={27}/>}<strong>{loading?'Đang mở ảnh…':photo?'Chọn ảnh khác':'Tải ảnh của bạn lên'}</strong><small>Hoặc kéo thả ảnh vào khung<br/>JPG, PNG, WebP · Tối đa 20 MB</small>
          </button>
          <fieldset className="avatar-adjust" disabled={!photo||loading||saving}><legend>Cắt & căn chỉnh</legend>
            <div className="avatar-zoom-label"><label htmlFor="avatar-zoom">Thu / phóng ảnh</label><output htmlFor="avatar-zoom">{Math.round(view.zoom*100)}%</output></div>
            <div className="avatar-zoom"><button type="button" aria-label="Thu nhỏ ảnh" disabled={view.zoom<=.5} onClick={()=>updateView(value=>({...value,zoom:value.zoom-.1}))}><ZoomOut size={18}/></button><input id="avatar-zoom" type="range" min={.5} max={4} step={.01} value={view.zoom} onChange={event=>updateView(value=>({...value,zoom:Number(event.target.value)}))}/><button type="button" aria-label="Phóng to ảnh" disabled={view.zoom>=4} onClick={()=>updateView(value=>({...value,zoom:value.zoom+.1}))}><ZoomIn size={18}/></button></div>
            <div className="avatar-transform"><button type="button" onClick={()=>updateView(value=>({...value,rotation:value.rotation+90,x:0,y:initialAvatarView.y}))}><RotateCw size={17}/>Xoay 90°</button><button type="button" onClick={()=>{setView(initialAvatarView);setStatus('Đã căn ảnh về ban đầu.');}}><RotateCcw size={17}/>Đặt lại</button></div>
            <p>Thu / phóng từ 50% đến 400%, rồi kéo để căn ảnh. Phần trống khi thu nhỏ sẽ dùng nền xanh nhạt như bản xem trước.</p>
          </fieldset>
          <button className="avatar-download" type="button" disabled={!photo||!frame||loading||saving} onClick={download}><Download size={19}/>{saving?'Đang tạo ảnh…':'Tải avatar về'}</button>
          <div className={`avatar-feedback ${error||status?'has-message':''}`} aria-live="polite">{error?<p className="avatar-error" role="alert">{error}</p>:status?<p className="avatar-success"><Check size={16}/>{status}</p>:<p>Ảnh ghép có thể dùng ngay trên Facebook, Zalo và các mạng xã hội.</p>}</div>
          <p className="avatar-privacy">Ảnh được xử lý trên thiết bị của bạn, không tải lên máy chủ.</p>
        </section>
      </div>
      <footer className="avatar-footer"><span>15–17.01.2027 · Wyndham Grand Vedana Ninh Bình</span><Link href="/dang-ky">Đăng ký tham dự NYC 2027</Link></footer>
    </main>
  </div>;
}
