import { sameOrigin } from '@/lib/admin-auth';
import { gamePlayer, gameRate } from '@/lib/game-auth';
import { gameRun, gameError } from '@/lib/game-server';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export async function GET(request: Request) {
  try {
    const actor = await gamePlayer();
    if (!actor) return Response.json({ error: 'Đăng nhập để tiếp tục / Please sign in.' }, { status: 401, headers });
    const action = new URL(request.url).searchParams.get('view') || 'state';
    if (!['state', 'leaderboard', 'my_qr'].includes(action)) return Response.json({ error: 'Invalid view' }, { status: 400, headers });
    return Response.json(await gameRun(actor, action), { headers });
  } catch (e) { return Response.json({ error: gameError(e) }, { status: 503, headers }); }
}
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers });
  try {
    const actor = await gamePlayer();
    if (!actor) return Response.json({ error: 'Đăng nhập để tiếp tục / Please sign in.' }, { status: 401, headers });
    if (!await gameRate(request, `play:${actor}`, 180, 60)) return Response.json({ error: 'Thao tác quá nhanh / Please slow down.' }, { status: 429, headers });
    const raw = await request.text(); if (raw.length > 6000) throw new Error('INVALID');
    const { action, ...data } = JSON.parse(raw);
    if (!['scan','form','quiz_start','quiz_answer','quiz_finish'].includes(action)) throw new Error('INVALID');
    return Response.json(await gameRun(actor, action, data), { headers });
  } catch (e) { return Response.json({ error: gameError(e) }, { status: 400, headers }); }
}
