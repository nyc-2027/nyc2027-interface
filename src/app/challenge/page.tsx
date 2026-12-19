import ImpactorGame from '@/components/impactor-game';
import { Suspense } from 'react';
import GameSkeleton from '@/components/game-skeleton';
export const metadata = { title: 'The Impactor Challenge · NYC 2027', description: 'Tạo Passport, kết nối xuyên Chapter và tham gia 12 thử thách tại NYC 2027.', robots: { index: true, follow: true } };
export default function ChallengePage() { return <Suspense fallback={<main className="impactor-app"><div className="game-shell"><GameSkeleton/></div></main>}><ImpactorGame /></Suspense>; }
