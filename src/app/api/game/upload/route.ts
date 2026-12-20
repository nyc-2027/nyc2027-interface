import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { sameOrigin } from '@/lib/admin-auth';
import { gamePlayer, gameRate } from '@/lib/game-auth';
import { gameError, gameRun } from '@/lib/game-server';
import { supabase } from '@/lib/registration-server';
export const runtime = 'nodejs';
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers });
  let path: string | null = null;
  try {
    const actor = await gamePlayer();
    if (!actor) return Response.json({ error: 'Please sign in' }, { status: 401, headers });
    if (!await gameRate(request, `upload:${actor}`, 15, 300)) return Response.json({ error: 'Thử lại sau / Try again later' }, { status: 429, headers });
    if (Number(request.headers.get('content-length')) > 6 * 1024 * 1024) throw new Error('INVALID_MEDIA');
    const reader = request.body?.getReader(); if (!reader) throw new Error('INVALID_MEDIA');
    const chunks: Uint8Array[] = []; let bytes = 0;
    for (;;) {
      const chunk = await reader.read(); if (chunk.done) break;
      bytes += chunk.value.length;
      if (bytes > 6 * 1024 * 1024) { await reader.cancel(); throw new Error('INVALID_MEDIA'); }
      chunks.push(chunk.value);
    }
    const form = await new Response(Buffer.concat(chunks), { headers: { 'Content-Type': request.headers.get('content-type') || '' } }).formData();
    const file = form.get('file'); const challenge = String(form.get('challenge')); const caption = String(form.get('caption') || '');
    if (!(file instanceof File) || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024 || !['C01','C02','T02'].includes(challenge) || caption.length > 2000 || form.get('consent') !== 'true') throw new Error('INVALID_MEDIA');
    const state = await gameRun(actor, 'state');
    const task = state.challenges.find((c: {id: string}) => c.id === challenge);
    if (!state.player.checkedIn) throw new Error('CHECKIN_REQUIRED');
    if (state.settings.paused || state.settings.finalized || task?.status !== 'ACTIVE') throw new Error('NOT_OPEN');
    const source = Buffer.from(await file.arrayBuffer());
    const metadata = await sharp(source, { limitInputPixels: 24000000 }).metadata();
    if (!['jpeg','png','webp'].includes(metadata.format || '')) throw new Error('INVALID_MEDIA');
    const image = await sharp(source, { limitInputPixels: 24000000 }).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    path = `${actor}/${randomUUID()}.jpg`;
    await supabase(`storage/v1/object/game-media/${path}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(image) });
    const result = await gameRun(actor, 'upload', { challenge, path, caption });
    return Response.json(result, { headers });
  } catch (e) {
    if (path) { try { await supabase('storage/v1/object/game-media', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [path] }) }); } catch { /* An orphan can be removed during retention cleanup. */ } }
    return Response.json({ error: gameError(e) }, { status: 400, headers });
  }
}
