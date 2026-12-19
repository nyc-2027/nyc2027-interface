import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-auth';
import GameAdmin from '@/components/game-admin';
import { Suspense } from 'react';
import GameSkeleton from '@/components/game-skeleton';
export const metadata = { title: 'Điều hành Impactor Challenge', robots: { index: false, follow: false } };
export default async function AdminGamePage() {
  if (!await currentAdmin()) redirect('/admin/login');
  return <Suspense fallback={<main className="impactor-app"><div className="game-shell"><GameSkeleton kind="admin"/></div></main>}><GameAdmin /></Suspense>;
}
