'use client';
import { useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { gameTabUrl, resolveGameTab } from '@/lib/game-tabs';
export function useGameTab(allowed:readonly string[],fallback:string) {
 const params=useSearchParams();
 const tab=resolveGameTab(params.get('tab'),allowed,fallback);
 const setTab=useCallback((next:string)=>{
  if(!allowed.includes(next))return;
  const nextUrl=gameTabUrl(window.location.href,next);
  if(nextUrl!==window.location.pathname+window.location.search+window.location.hash)window.history.pushState(null,'',nextUrl);
 },[allowed]);
 return [tab,setTab] as const;
}
