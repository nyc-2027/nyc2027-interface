import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRegistration } from '../src/lib/registration-server';
import { extraTotal, activeExtras, validateExtras, validateServiceCounts } from '../src/lib/resort-services';
import { confirmationEmail } from '../src/lib/email-template';
import { registrationWorkbook, appendRegistration } from '../src/lib/admin-excel';
import { registrationSheetRow } from '../src/lib/sheets-data';
import { calculateChatQuote } from '../src/lib/chat-quote';
import { eventChatContext } from '../src/lib/chat';
import type { AdminRegistration } from '../src/lib/admin-registrations';

const details = { name: 'Test Delegate', email: 'delegate@example.com', phone: '0901234567', member: 'member', chapter: 'JCI Hà Nội', travelMode: 'individual', programTicket: 'none', addons: [] };

test('room and buffet supplements add to hotel and villa charges per selected night', () => {
  const hotel = buildRegistration({ ...details, addons: ['stay15','stay16'], extraServices: { 'room-child15': 2, 'room-extra15': 1, 'room-extra16': 2 } });
  assert.equal(hotel.order.total, 820000 + 920000 + 2 * 400000 + 600000 + 2 * 600000);
  const villa = buildRegistration({ ...details, travelMode: 'group', quantity: 8, addons: ['villa15'], extraServices: { 'room-extra15': 1, 'room-child15': 1 } });
  assert.equal(villa.order.total, 7200000 + 600000 + 400000);
  assert.equal(villa.payment.amount, villa.order.total);
  assert.equal(new URL(villa.payment.qrUrl).searchParams.get('amount'), String(villa.order.total));
});

test('tour children use age bands once, independently of standard-price participant counts', () => {
  const booking = buildRegistration({ ...details, travelMode: 'group', quantity: 20, addons: ['tour15','tour16'], serviceCounts: { tour15: 2, tour16: 1 }, extraServices: { 'tour-infant15': 1, 'tour-infant16': 1, 'tour-child15': 2, 'tour-child16': 1, 'tour-older15': 1 } });
  assert.equal(booking.order.total, 2 * 700000 + 450000 + 2 * 525000 + 337500 + 700000);
  assert.deepEqual(booking.order.serviceCounts, { tour15: 2, tour16: 1 });
  assert.equal(booking.order.extraServices?.['tour-infant15'], 1);
  const childOnly = buildRegistration({ ...details, addons: ['tour16'], serviceCounts: { tour16: 0 }, extraServices: { 'tour-infant16': 1 } });
  assert.equal(childOnly.order.total, 0);
});

test('hotel standard guest count avoids charging an extra guest the full rate as well', () => {
  const booking = buildRegistration({ ...details, travelMode: 'group', quantity: 3, addons: ['stay15'], serviceCounts: { stay15: 2 }, extraServices: { 'room-extra15': 1 } });
  assert.equal(booking.order.total, 820000 * 2 + 600000);
});

test('resort quantities charge per person, bicycle time block and kart ride rather than delegation size', () => {
  const extraServices = { 'mineral-adult': 2, 'mineral-child': 3, bicycle: 2, 'kart-single': 1, 'kart-double': 2 };
  const booking = buildRegistration({ ...details, travelMode: 'group', quantity: 20, extraServices, total: 1 });
  assert.equal(booking.order.total, 2 * 200000 + 3 * 150000 + 2 * 50000 + 300000 + 2 * 400000);
  assert.equal(booking.payment.amount, extraTotal(extraServices));
  assert.deepEqual(JSON.parse(JSON.stringify(booking.order)).extraServices, extraServices);
  assert.equal(buildRegistration({ ...details, addons: ['mineral'] }).order.total, 200000);
});

test('group combo and per-person Early credit stay intact with supplemental services', () => {
  const booking = buildRegistration({ ...details, programTicket: 'combo', travelMode: 'group', quantity: 20, earlyImpactorCount: 2, extraServices: { 'kart-double': 1 } },new Date('2026-12-31T12:00:00+07:00'));
  assert.equal(booking.order.total, 2 * 1800000 + 18 * 1850000 - 2 * 699000 + 400000);
});

test('orphan and duplicate mineral services, invalid quantities and unsupported counts are rejected', () => {
  for (const extraServices of [null, [], 'forged', { forged: 1 }, { 'mineral-adult': -1 }, { 'mineral-adult': 1.5 }, { 'mineral-child': '1' }, { bicycle: 1001 }, { 'mineral-adult': NaN }, { 'mineral-adult': Infinity }]) {
    assert.throws(() => buildRegistration({ ...details, extraServices }));
  }
  for (const id of ['room-extra15','room-child16','tour-child15','tour-older16']) assert.throws(() => buildRegistration({ ...details, extraServices: { [id]: 1 } }), /requires/);
  assert.throws(() => buildRegistration({ ...details, addons: ['mineral'], extraServices: { 'mineral-child': 1 } }), /once/);
  for (const serviceCounts of [null, [], { stay15: 0 }, { stay15: 2 }, { stay15: 1.5 }, { bus: 1 }, { tour16: 1 }]) assert.throws(() => buildRegistration({ ...details, addons: ['stay15'], serviceCounts }));
  assert.deepEqual(validateServiceCounts(undefined, [], 1), {});
});

test('all children aged 0–4 join both tours free for individual and group registrations', () => {
  const extraServices = { 'tour-infant15': 20, 'tour-infant16': 30 };
  assert.deepEqual(validateExtras(extraServices, ['tour15','tour16']), extraServices);
  for (const travelMode of ['individual','group']) {
    const booking = buildRegistration({ ...details, travelMode, quantity: 8, addons: ['tour15','tour16'], serviceCounts: { tour15: 1, tour16: 1 }, extraServices });
    assert.equal(booking.order.total, 700000 + 450000);
    assert.equal(booking.payment.amount, booking.order.total);
    assert.deepEqual(booking.order.extraServices, extraServices);
    assert.equal(new URL(booking.payment.qrUrl).searchParams.get('amount'), '1150000');
  }
  const childOnly = buildRegistration({ ...details, addons: ['tour15','tour16'], serviceCounts: { tour15: 0, tour16: 0 }, extraServices });
  assert.equal(childOnly.order.total, 0);
  assert.equal(childOnly.payment.amount, 0);
});

test('villa unit counts are independent of guests paying extra-person supplements', () => {
  const booking = buildRegistration({ ...details, travelMode: 'group', quantity: 9, addons: ['villa15'], serviceCounts: { villa15: 1 }, extraServices: { 'room-extra15': 1 } });
  assert.equal(booking.order.total, 7200000 + 600000);
  const email = confirmationEmail(booking, 'registered');
  assert.match(email.text, /Số căn villa 15\/01: 1/);
});

test('changing accommodation or deselecting a tour clears its active supplements', () => {
  const quantities = { 'room-extra15': 1, 'tour-child15': 2, bicycle: 3 };
  assert.deepEqual(activeExtras(quantities, ['villa15']), { 'room-extra15': 1, bicycle: 3 });
  assert.deepEqual(activeExtras(quantities, []), { bicycle: 3 });
});

test('international confirmation converts VND services using server exchange rate and QR keeps exact VND charges', () => {
  const rate = Number(process.env.USD_VND_RATE || 26000);
  const booking = buildRegistration({ ...details, currency: 'USD', country: 'Singapore', internationalPackageId: 'delegate', extraServices: { 'room-extra15': 1, 'mineral-child': 1, 'tour-child15': 1 } });
  const extraVnd = 600000 + 150000 + 525000;
  assert.equal(booking.payment.amount, Math.round(295 * rate) + extraVnd);
  assert.equal(booking.order.total, Math.round((295 + extraVnd / rate) * 100) / 100);
  assert.throws(() => buildRegistration({ ...details, currency: 'USD', country: 'Singapore', internationalPackageId: 'delegate', extraServices: { 'tour-child16': 1 } }));
});

test('email, Excel and Sheets retain supplemental quantities, exact charges and the authoritative total', () => {
  const booking = buildRegistration({ ...details, addons: ['tour16'], serviceCounts: { tour16: 0 }, extraServices: { 'tour-child16': 1, 'kart-double': 2 } });
  for (const kind of ['registered','reminder','confirmed'] as const) {
    const email = confirmationEmail(booking, kind);
    for (const body of [email.text, email.html]) { assert.match(body, /337.500/); assert.match(body, /800.000/); }
  }
  const row: AdminRegistration = { id: booking.order.id, created_at: booking.order.createdAt, reported_at: null, receipt_path: null, status: 'pending', order_data: booking.order, payment_data: booking.payment };
  const { sheet } = registrationWorkbook(); appendRegistration(sheet, row);
  assert.match(String(sheet.getCell('K2').value), /337.500/);
  assert.match(String(sheet.getCell('K2').value), /800.000/);
  const cells = registrationSheetRow(row);
  assert.match(String(cells[10]), /337.500/); assert.match(String(cells[10]), /x 0/);
  assert.equal(cells[12], 1137500); assert.equal(cells[14], 1137500);
});

test('bot quotes published child, supplement and resort prices using its server calculator', () => {
  const quote = { currency: 'VND', language: 'vi', member: 'member', deposit: 0, earlyImpactor: false, items: [{ id: 'tour-child16', quantity: 1, unit: 'person' }, { id: 'mineral-child', quantity: 2, unit: 'person' }, { id: 'kart-double', quantity: 1, unit: 'person' }] };
  const answer = calculateChatQuote(quote, 'vi')!;
  assert.match(answer, /1.037.500/);
  const infants = calculateChatQuote({ ...quote, items: [{ id: 'tour-infant15', quantity: 20, unit: 'person' }] }, 'vi')!;
  assert.match(infants, /× 20/);
  assert.match(infants, /Còn lại tạm tính\*\* \| \*\*0/);
  assert.equal(calculateChatQuote({ ...quote, items: [quote.items[0],quote.items[0]] }, 'vi'), null);
  assert.equal(calculateChatQuote({ ...quote, items: [{ id: 'tour-toddler16', quantity: 2, unit: 'person' }] }, 'vi'), null);
  const context = eventChatContext('vi');
  for (const fact of ['400000 VND/trẻ/đêm','600000 VND/người/đêm','06:00–22:00','90 cm–1,3 m','337500','không giới hạn số trẻ trong đơn cá nhân hoặc đoàn']) assert.ok(context.includes(fact), fact);
  assert.ok(!context.includes('thứ hai trở đi tính 100%'));
  assert.ok(!context.includes('tắm khoáng 150000 VND/người'));
});
