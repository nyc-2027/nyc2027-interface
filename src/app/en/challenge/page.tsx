import ImpactorGame from '@/components/impactor-game';
import { Suspense } from 'react';
import GameSkeleton from '@/components/game-skeleton';
export const metadata = { title: 'The Impactor Challenge · NYC 2027', description: 'Create your Passport, connect across Chapters and join 12 NYC 2027 challenges.' };
export default function ChallengePage() { return <Suspense fallback={<main className="impactor-app"><div className="game-shell"><GameSkeleton en/></div></main>}><ImpactorGame /></Suspense>; }
