'use client';
import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';

export default function CultureToast({ text, onDismiss, en }: { text: string; onDismiss: () => void; en: boolean }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [onDismiss, paused]);
  return <aside className="culture-toast" role="status" aria-live="polite" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <CheckCircle2 size={22}/><span>{text}</span><button type="button" onClick={onDismiss} aria-label={en ? 'Dismiss notification' : 'Đóng thông báo'}><X size={18}/></button>
  </aside>;
}
