import { supabase } from './registration-server';
export async function gameRun(actor: string | null, action: string, data: Record<string, unknown> = {}, admin: string | null = null) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('GAME_NOT_CONFIGURED');
  const batchQuiz = action === 'quiz_finish' && data.answers !== undefined && admin === null;
  const scan = action === 'scan' && admin === null;
  const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/${scan ? 'game_scan' : batchQuiz ? 'game_submit_quiz' : 'game_run'}`, { method: 'POST', cache: 'no-store', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(batchQuiz || scan ? { p_actor: actor, p_data: data } : { p_actor: actor, p_action: action, p_data: data, p_admin: admin }) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'GAME_UNAVAILABLE');
  return result;
}
const errors: Record<string, string> = {
  CHECKIN_REQUIRED: 'Đến bàn BTC check-in để mở nhiệm vụ / Event check-in required.',
  NOT_OPEN: 'Nhiệm vụ chưa mở hoặc đã hết hạn / Challenge is not open.',
  PAUSED: 'Game đang tạm dừng / Game is paused.', FINALIZED: 'Kết quả đã chốt / Results are finalized.',
  QR_EXPIRED: 'QR hết hạn. Hãy lấy mã mới / QR expired. Refresh the code.',
  INVALID_CONNECTION: 'Cần kết nối một người khác Chapter đã check-in / Connect with a checked-in player from another Chapter.',
  ALREADY_COMPLETED: 'Bạn đã gửi nhiệm vụ này / Already submitted.',
  QUIZ_EXPIRED: 'Đã hết giờ. Nộp bài để xem kết quả / Time is up. Submit your saved answers.',
  QUIZ_NEEDS_FIVE: 'BTC cần duyệt ít nhất 5 câu hỏi / At least five approved questions are required.',
  INVALID_ANSWER: 'Đáp án không hợp lệ. Mở lại quiz và thử nộp trước khi hết giờ / Invalid answers. Resume the quiz and submit before time runs out.',
  EVENT_NEEDS_TIME: 'Cần cấu hình giờ mở, đóng và giờ bắt đầu.', PENDING_WORK: 'Còn ảnh chờ duyệt hoặc bài quiz chưa chấm.',
  QUIZ_ALREADY_STARTED: 'Đã có người bắt đầu quiz, không thể thay ngân hàng câu hỏi.', UNAUTHORIZED: 'Phiên hết hạn hoặc tài khoản bị khóa / Session expired or account suspended.',
};
export function gameError(error: unknown) { return errors[error instanceof Error ? error.message : ''] || 'Không thực hiện được. Kiểm tra thông tin và thử lại / Please check your details and retry.'; }
export async function gameMediaUrl(path: string) {
  const result = await (await supabase(`storage/v1/object/sign/game-media/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 300 }) })).json();
  return `${process.env.SUPABASE_URL?.replace(/\/$/,'')}/storage/v1${result.signedURL}`;
}
