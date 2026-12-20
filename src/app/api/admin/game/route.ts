import { currentAdmin, sameOrigin } from '@/lib/admin-auth';
import { gameRun, gameError, gameMediaUrl } from '@/lib/game-server';
import { gameRate, hashGamePassword } from '@/lib/game-auth';
import { supabase } from '@/lib/registration-server';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export async function GET(request: Request) {
  const admin = await currentAdmin(); if (!admin) return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
  try {
    const params = new URL(request.url).searchParams;
    if (params.get('media')) {
      const rows = await (await supabase(`rest/v1/game_submissions?id=eq.${encodeURIComponent(params.get('media')!)}&select=path`)).json();
      if (!rows[0]?.path) throw new Error('INVALID_MEDIA');
      return Response.json({ url: await gameMediaUrl(rows[0].path) }, { headers });
    }
    return Response.json(await gameRun(null, 'admin_state', {}, admin.email), { headers });
  } catch (e) { return Response.json({ error: gameError(e) }, { status: 503, headers }); }
}
export async function POST(request: Request) {
  const admin = await currentAdmin(); if (!admin) return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers });
  try {
    if (!await gameRate(request, `admin:${admin.id}`, 120, 60)) throw new Error('PAUSED');
    const raw = await request.text(); if (raw.length > 12000) throw new Error('INVALID');
    const { action, ...data } = JSON.parse(raw);
    const actions = ['checkin','suspend','settings','challenge','event_qr','question','quiz_reset','review','adjust','finalize','reopen','reset_password'];
    if (!actions.includes(action)) throw new Error('INVALID');
    if (data.player && !/^[a-f0-9-]{36}$/.test(data.player)) throw new Error('INVALID');
    if (['adjust','quiz_reset','reopen','reset_password'].includes(action) && (typeof data.reason !== 'string' || data.reason.trim().length < 5 || data.reason.length > 500)) throw new Error('INVALID');
    if (action === 'adjust' && (!Number.isInteger(data.points) || data.points < 0 || data.points > 120)) throw new Error('INVALID');
    if (action === 'review' && !['APPROVED','REJECTED'].includes(data.status)) throw new Error('INVALID');
    if (action === 'review' && data.status === 'REJECTED' && (!data.reason || data.reason.trim().length < 5)) throw new Error('INVALID');
    if (action === 'question' && (typeof data.prompt !== 'string' || !data.prompt.trim() || data.prompt.length > 1000 || !Array.isArray(data.choices) || data.choices.length !== 4 || data.choices.some((c: unknown) => typeof c !== 'string' || !c.trim() || c.length > 500) || !Number.isInteger(data.correct) || data.correct < 0 || data.correct > 3)) throw new Error('INVALID');
    if (data.description_en !== undefined && (typeof data.description_en !== 'string' || data.description_en.length > 4000)) throw new Error('INVALID');
    if (action === 'challenge' && (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 150 || typeof data.description !== 'string' || data.description.length > 4000 || !['DRAFT','LOCKED','ACTIVE','PAUSED','CLOSED'].includes(data.status))) throw new Error('INVALID');
    if (action === 'reset_password') {
      const hash = await hashGamePassword(data.password);
      await supabase(`rest/v1/game_players?id=eq.${data.player}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password_hash: hash }) });
      await supabase(`rest/v1/game_sessions?player_id=eq.${data.player}`, { method: 'DELETE' });
      await supabase('rest/v1/game_audit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ actor: admin.email, action, data: { player: data.player, reason: data.reason } }) });
      return Response.json({ ok: true }, { headers });
    }
    return Response.json(await gameRun(null, action, data, admin.email), { headers });
  } catch (e) { return Response.json({ error: gameError(e) }, { status: 400, headers }); }
}
