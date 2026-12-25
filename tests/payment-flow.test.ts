import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Payment from '../src/components/payment';
import { reportPayment, restoreBooking, type Booking } from '../src/lib/registration-client';
import { buildRegistration } from '../src/lib/registration-server';
import { EVENT_ZALO_URL, upcomingTours } from '../src/lib/event-updates';
import { program } from '../src/lib/agenda';
import { calculateChatQuote } from '../src/lib/chat-quote';

const details = { name: 'Test Delegate', email: 'delegate@example.com', phone: '0901234567', member: 'member', chapter: 'JCI Hà Nội', travelMode: 'individual', addons: [] };
const booking: Booking = { ...buildRegistration(details), token: 'test-access-token' };

test('successful payment report persists the server status and restores a success screen without QR', async () => {
  const originalFetch = globalThis.fetch;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const memory = new Map<string, string>();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => memory.set(key, value) } });
  try {
    assert.match(renderToStaticMarkup(createElement(Payment, { booking })), /payment-qr-image/);
    for (const status of ['reported', 'confirmed'] as const) {
      globalThis.fetch = async (url, init) => {
        assert.equal(url, `/api/registrations/${booking.order.id}/payment`);
        assert.equal(init?.method, 'POST');
        assert.equal((init?.headers as Record<string,string>).Authorization, `Bearer ${booking.token}`);
        assert.ok(init?.body instanceof FormData);
        assert.equal(init.body.get('receipt'), null);
        return Response.json({ status });
      };
      const saved = await reportPayment(booking, null);
      assert.equal(saved.order.status, status);
      assert.equal(booking.order.status, 'pending');
      const restored = restoreBooking(false)!;
      assert.equal(restored.order.status, status);
      for (const english of [false, true]) {
        const html = renderToStaticMarkup(createElement(Payment, { booking: restored, english }));
        assert.ok(!html.includes('payment-qr-image'));
        assert.ok(!html.includes('payment-receipt-field'));
        assert.ok(html.includes(EVENT_ZALO_URL));
        assert.ok(html.includes(booking.order.id));
        assert.match(html, english ? /Registration successful/ : /Đăng ký thành công/);
        if (status === 'reported') assert.match(html, english ? /wait for COC verification/ : /chờ BTC đối soát/);
      }
    }
    for (const [status, ok] of [['pending',true],['reported',false],['invalid',true]]) {
      memory.set('nyc-booking-vi', JSON.stringify(booking));
      globalThis.fetch = async () => Response.json({ status }, { status: ok ? 200 : 503 });
      await assert.rejects(() => reportPayment(booking,null));
      assert.equal(restoreBooking(false)!.order.status,'pending');
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalStorage) Object.defineProperty(globalThis,'sessionStorage',originalStorage);
    else Reflect.deleteProperty(globalThis,'sessionStorage');
  }
});

test('payment report uploads the optional receipt and succeeds even if browser storage is blocked', async () => {
  const originalFetch = globalThis.fetch;
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis,'sessionStorage');
  Object.defineProperty(globalThis,'sessionStorage',{ configurable: true, get: () => { throw new Error('Storage unavailable'); } });
  try {
    const receipt = new File(['test receipt'], 'receipt.png', { type: 'image/png' });
    globalThis.fetch = async (_url,init) => {
      assert.equal(((init?.body as FormData).get('receipt') as File).name, 'receipt.png');
      return Response.json({ status: 'reported' });
    };
    assert.equal((await reportPayment(booking,receipt)).order.status,'reported');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalStorage) Object.defineProperty(globalThis,'sessionStorage',originalStorage);
    else Reflect.deleteProperty(globalThis,'sessionStorage');
  }
});

test('zero-balance registration shows success and Zalo updates without bank payment controls', () => {
  const free: Booking = { ...booking, payment: { ...booking.payment, amount: 0 }, order: { ...booking.order, total: 0 } };
  const html = renderToStaticMarkup(createElement(Payment, { booking: free }));
  assert.match(html, /không cần chuyển khoản thêm/);
  assert.ok(html.includes(EVENT_ZALO_URL));
  assert.ok(!html.includes('payment-qr-image'));
});

test('Vén Cửa is announced on January 17 with no invented price, departure time or booking', () => {
  const tour = upcomingTours[0];
  const day = program.find(day => day.date === '17')!;
  const session = day.sessions.find(session => session.id === tour.id)!;
  assert.equal(session.time,'TBC');
  assert.equal(session.venue,'unannounced');
  assert.equal(session.name.vi,'Tour Vén Cửa');
  assert.throws(() => buildRegistration({ ...details, addons: [tour.id] }), /Invalid services/);
  const quote = { currency: 'VND', language: 'vi', member: 'member', deposit: 0, earlyImpactor: false, items: [{ id: tour.id, quantity: 1, unit: 'person' }] };
  const onlyTour = calculateChatQuote(quote,'vi')!;
  assert.match(onlyTour,/Tour Vén Cửa/); assert.match(onlyTour,/chưa có giá công bố/);
  assert.ok(!onlyTour.includes('0 ₫'));
  const mixed = calculateChatQuote({ ...quote, items: [...quote.items,{ id:'bus',quantity:1,unit:'person' }] },'vi')!;
  assert.match(mixed,/500.000/); assert.match(mixed,/Tour Vén Cửa/); assert.match(mixed,/chưa phải tổng thanh toán cuối/);
});
