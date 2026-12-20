'use client';
import { useEffect, useRef, useState } from 'react';
import type { IScannerControls } from '@zxing/browser';
import { readGameToken } from '@/lib/game-types';
import { useGameFeedback } from './game-toast';
export default function GameScanner({ onScan, en = false }: { onScan: (token: string) => Promise<void>; en?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const controls = useRef<IScannerControls|null>(null);
  const generation = useRef(0);
  const [camera, setCamera] = useState(false);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useGameFeedback('',error);
  useEffect(() => () => { generation.current++; controls.current?.stop(); }, []);
  async function scan(text: string) {
    const token = readGameToken(text);
    if (!/^[a-f0-9]{64}$/.test(token)) { setError(en ? 'Invalid NYC game QR.' : 'QR không hợp lệ của game NYC.'); return; }
    controls.current?.stop(); generation.current++; setCamera(false); setBusy(true); setError('');
    try { await onScan(token); setValue(''); } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function startCamera() {
    const run = ++generation.current; setCamera(true); setError('');
    try {
      const { BrowserQRCodeReader } = await import('@zxing/browser');
      if (run !== generation.current || !video.current) return;
      let detected = false;
      const reader = new BrowserQRCodeReader();
      const stream = await reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } }, audio: false }, video.current, (result, _error, control) => {
        if (result && !detected && run === generation.current) { detected = true; control.stop(); void scan(result.getText()); }
      });
      if (run !== generation.current) stream.stop(); else controls.current = stream;
    } catch { setCamera(false); setError(en ? 'Camera unavailable. Open Safari/Chrome, allow camera access, or paste the QR link below.' : 'Không mở được camera. Mở bằng Safari/Chrome, cho phép camera hoặc dán link QR bên dưới.'); }
  }
  return <div className="game-scanner">
    <video ref={video} hidden={!camera} playsInline muted aria-label={en ? 'QR camera preview' : 'Camera quét QR'} />
    <button className="game-button secondary" type="button" disabled={busy} onClick={() => { if (camera) { generation.current++; controls.current?.stop(); setCamera(false); } else void startCamera(); }}>{camera ? (en ? 'Stop camera' : 'Tắt camera') : (en ? 'Scan with camera' : 'Quét bằng camera')}</button>
    <form onSubmit={event => { event.preventDefault(); void scan(value); }}><label>{en ? 'Or paste a game QR link / code' : 'Hoặc dán link / mã QR game'}<input value={value} onChange={e => setValue(e.target.value)} maxLength={500} required /></label><button className="game-button" disabled={busy || !value.trim()}>{busy ? '…' : (en ? 'Read QR' : 'Đọc QR')}</button></form>
    {error && <p className="game-error" role="alert">{error}</p>}
  </div>;
}
