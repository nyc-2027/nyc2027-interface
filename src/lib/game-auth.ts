import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { supabase, digest } from './registration-server';
import { jciChapters } from './chapters';

const derive = promisify(scrypt);
export const gameCookie = 'nyc-game-session';
export const gameChapters = [...jciChapters, 'Khách / Guest'];
export function normalizeContact(value: unknown) {
  if (typeof value !== 'string' || value.length > 180) throw new Error('CONTACT');
  const contact = value.trim().toLowerCase();
  if (contact.includes('@')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) throw new Error('CONTACT');
    return contact;
  }
  let phone = contact.replace(/[\s().-]/g, '');
  if (phone.startsWith('00')) phone = '+' + phone.slice(2);
  if (phone.startsWith('0')) phone = '+84' + phone.slice(1);
  if (/^84\d{9}$/.test(phone)) phone = '+' + phone;
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) throw new Error('CONTACT');
  return phone;
}
export async function hashGamePassword(password: string) {
  if (password.length < 8 || password.length > 128) throw new Error('PASSWORD');
  const salt = randomBytes(16).toString('hex');
  const hash = await derive(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${hash.toString('hex')}`;
}
export async function verifyGamePassword(password: string, stored: string) {
  if (typeof password !== 'string' || password.length > 128) return false;
  const [, salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const hash = await derive(password, salt, 64) as Buffer;
  const value = Buffer.from(expected, 'hex');
  return value.length === hash.length && timingSafeEqual(hash, value);
}
export async function gamePlayer() {
  const token = (await cookies()).get(gameCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const sessions = await (await supabase(`rest/v1/game_sessions?token_hash=eq.${digest(token)}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&select=player_id`)).json();
  return sessions[0]?.player_id as string | undefined ?? null;
}
export async function createGameSession(id: string) {
  const token = randomBytes(32).toString('hex');
  await supabase('rest/v1/game_sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token_hash: digest(token), player_id: id, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() }) });
  (await cookies()).set(gameCookie, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 86400 });
}
export async function gameRate(request: Request, scope: string, limit: number, seconds = 900) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const subject = digest(`${process.env.SUPABASE_SERVICE_ROLE_KEY}:${scope}:${ip}`);
  const allowed = await (await supabase('rest/v1/rpc/game_rate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p_subject: subject, p_limit: limit, p_seconds: seconds }) })).json();
  return allowed === true;
}
