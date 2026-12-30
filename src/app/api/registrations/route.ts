import { randomBytes } from 'node:crypto';
import { buildRegistration, digest, supabase } from '@/lib/registration-server';
import { dispatchEmails } from '@/lib/email-server';
import { after } from 'next/server';
import { syncSheetsQuietly } from '@/lib/sheets-server';
import { GROUP_REGISTRATION_CLOSED_MESSAGE } from '@/lib/event';
export const runtime = 'nodejs';
export const maxDuration = 120;
export async function POST(request: Request) {
  if (Number(request.headers.get('content-length')) > 512000) return Response.json({ error: 'Request too large' }, { status: 413 });
  let booking;
  try { booking = buildRegistration(await request.json()); }
  catch(error) {
    if(error instanceof Error&&error.message==='GROUP_REGISTRATION_CLOSED')return Response.json({code:'GROUP_REGISTRATION_CLOSED',error:GROUP_REGISTRATION_CLOSED_MESSAGE},{status:403,headers:{'Cache-Control':'no-store'}});
    return Response.json({ error: 'Please check your registration details.' }, { status: 400 });
  }
  const token = randomBytes(32).toString('hex');
  try {
    await supabase('rest/v1/registrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: booking.order.id, order_data: booking.order, payment_data: booking.payment, access_token_hash: digest(token) }) });
    after(syncSheetsQuietly);
    let emailStatus = 'queued';
    try { const delivery = await dispatchEmails(booking.order.id); if (delivery.sent) emailStatus = 'sent'; } catch { /* The durable outbox can be retried after configuration or provider recovery. */ }
    return Response.json({ ...booking, token, emailStatus }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ error: 'Registration service unavailable. Please try again later.' }, { status: 503 }); }
}
