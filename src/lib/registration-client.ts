import type { Order } from './event';
export type Booking = { order: Order; token: string; payment: { amount: number; transferContent: string; account: string; accountName: string; bankId: string; qrUrl: string; exchangeRate: number | null } };
function rememberBooking(booking: Booking) {
  try { sessionStorage.setItem(booking.order.currency === 'USD' ? 'nyc-booking-en' : 'nyc-booking-vi', JSON.stringify(booking)); } catch { /* A successful request remains valid when browser storage is unavailable. */ }
}
export function restoreBooking(international: boolean): Booking | null {
  try { const value = JSON.parse(sessionStorage.getItem(international ? 'nyc-booking-en' : 'nyc-booking-vi') || 'null'); return value?.order?.id && value?.payment?.qrUrl && value?.token ? value : null; } catch { return null; }
}
export async function register(order: Order): Promise<Booking> {
  const response = await fetch('/api/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(order) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.code==='GROUP_REGISTRATION_CLOSED'?data.code:data.error);
  rememberBooking(data);
  return data;
}
export async function reportPayment(booking: Booking, file: File | null): Promise<Booking> {
  const form = new FormData(); if (file) form.set('receipt', file);
  const response = await fetch(`/api/registrations/${booking.order.id}/payment`, { method: 'POST', headers: { Authorization: `Bearer ${booking.token}` }, body: form });
  const data = await response.json();
  if (!response.ok || !['reported', 'confirmed'].includes(data.status)) throw new Error('Could not report payment');
  const saved: Booking = { ...booking, order: { ...booking.order, status: data.status } };
  rememberBooking(saved);
  return saved;
}
