import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-auth';
import GameAdmin from '@/components/game-admin';
export const metadata = { title: 'Điều hành Impactor Challenge', robots: { index: false, follow: false } };
export default async function AdminGamePage() {
  if (!await currentAdmin()) redirect('/admin/login');
  return <GameAdmin />;
}
