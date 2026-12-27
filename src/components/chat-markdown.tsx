'use client';
import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { safeChatLink } from '@/lib/chat-links';
export default function ChatMarkdown({ text, animate, onTyping }: { text: string; animate: boolean; onTyping: (typing: boolean) => void }) {
  const [visible, setVisible] = useState(animate ? '' : text);
  useEffect(() => {
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { setVisible(text); return; }
    const characters = Array.from(text); let index = 0;
    setVisible(''); onTyping(true);
    const timer = window.setInterval(() => { index = Math.min(index + 5, characters.length); setVisible(characters.slice(0,index).join('')); if (index >= characters.length) { clearInterval(timer); onTyping(false); } }, 20);
    return () => { clearInterval(timer); onTyping(false); };
  }, [text, animate, onTyping]);
  return <div className="chat-markdown"><div aria-hidden={animate || undefined}><Markdown remarkPlugins={[remarkGfm]} skipHtml disallowedElements={['img', 'iframe', 'script', 'style', 'input']} unwrapDisallowed components={{ a: ({ href, children }) => {
    const safe = safeChatLink(href);
    return safe ? <a href={safe} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span>;
  } }}>{animate ? visible : text}</Markdown></div>{animate && <span className="sr-only">{text}</span>}</div>;
}
