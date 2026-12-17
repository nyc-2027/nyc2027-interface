import { cookies } from 'next/headers';
import { sameOrigin } from '@/lib/admin-auth';
import { supabase, digest } from '@/lib/registration-server';
import { normalizeContact, hashGamePassword, verifyGamePassword, createGameSession, gameCookie, gameChapters, gameRate } from '@/lib/game-auth';
export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'no-store' };
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Forbidden' }, { status: 403, headers });
  try {
    if (!await gameRate(request, 'auth', 120)) return Response.json({ error: 'Thử lại sau ít phút / Please try again later.' }, { status: 429, headers });
    const raw = await request.text(); if (raw.length > 3000) throw new Error('INVALID');
    const data = JSON.parse(raw);
    if (data.action === 'logout') {
      const cookie = (await cookies()).get(gameCookie)?.value;
      if (cookie) await supabase(`rest/v1/game_sessions?token_hash=eq.${digest(cookie)}`, { method: 'DELETE' });
      (await cookies()).delete(gameCookie);
      return Response.json({ ok: true }, { headers });
    }
    const contact = normalizeContact(data.contact);
    if (!await gameRate(request, `account:${digest(contact)}`, 12)) return Response.json({ error: 'Thử lại sau ít phút / Please try again later.' }, { status: 429, headers });
    if (typeof data.password !== 'string' || data.password.length < 8 || data.password.length > 128) throw new Error('INVALID');
    if (data.action === 'register') {
      if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.length > 120 || !gameChapters.includes(data.chapter) || data.consent !== true) throw new Error('INVALID');
      const hash = await hashGamePassword(data.password);
      const rows = await (await supabase('rest/v1/game_players', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ contact, password_hash: hash, full_name: data.name.trim(), public_name: data.name.trim(), chapter: data.chapter }) })).json();
      await createGameSession(rows[0].id);
    } else if (data.action === 'login') {
      const rows = await (await supabase(`rest/v1/game_players?contact=eq.${encodeURIComponent(contact)}&select=id,password_hash,suspended`)).json();
      const valid = await verifyGamePassword(data.password, rows[0]?.password_hash || 'scrypt:00000000000000000000000000000000:' + '00'.repeat(64));
      if (!valid || !rows[0] || rows[0].suspended) return Response.json({ error: 'Thông tin đăng nhập không hợp lệ / Invalid login.' }, { status: 401, headers });
      await createGameSession(rows[0].id);
    } else throw new Error('INVALID');
    return Response.json({ ok: true }, { headers });
  } catch {
    return Response.json({ error: 'Không thể đăng nhập/đăng ký. Kiểm tra thông tin, tài khoản đã tồn tại hoặc liên hệ BTC. / Check your details or contact the COC.' }, { status: 400, headers });
  }
}
