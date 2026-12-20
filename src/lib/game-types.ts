export type GameChallenge = { id: string; name: string; description: string; description_en?: string; category: string; kind: 'event'|'member'|'form'|'quiz'|'upload'|'review'; max_points: number; legendary: boolean; mystery: boolean; status: string; open_at: string|null; close_at: string|null; event_start: string|null };
export type GamePoint = { id: number; challenge_id: string; points: number; reason: string; created_at: string };
export type GameSubmission = { id: string; player_id: string; challenge_id: string; status: string; caption: string; reason: string|null; name?: string; path?: string };
export type GameSettings = { paused: boolean; finalized: boolean; activation_deadline: string; rules: string };
export type GameRank = { id: string; public_name: string; chapter: string; points: number; rank: number; correct_count: number; elapsed_ms: number; meet_points: number };
export type GameState = { player: { id: string; name: string; publicName: string; chapter: string; checkedIn: string|null }; settings: GameSettings; serverTime: string; challenges: GameChallenge[]; points: GamePoint[]; forms: string[]; submissions: GameSubmission[]; connections: {name: string; chapter: string}[]; ranking: GameRank|null };
export type GameBoard = { finalized: boolean; players: GameRank[]; chapters: { chapter: string; players: number; points: number }[] };
export type GameQuiz = { deadline: string; serverTime: string; finished: boolean; answers: Record<string,number>; questions: { id: string; prompt: string; choices: string[] }[] };
export async function gameRequest<T = Record<string, unknown>>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Không kết nối được / Connection unavailable');
  return result;
}
export function readGameToken(input: string) {
  const value = input.trim();
  try { const url = new URL(value); return url.searchParams.get('scan') || ''; } catch { return value; }
}
