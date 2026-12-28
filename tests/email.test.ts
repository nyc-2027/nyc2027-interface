import test from 'node:test';
import assert from 'node:assert/strict';
import { confirmationEmail, emailQrUrl, type EmailPayload } from '../src/lib/email-template';
import { buildRegistration } from '../src/lib/registration-server';
const payload: EmailPayload = { order: { id: 'NYC27-1234567890ABCDEF', name: '<script>hello</script>', email: 'test@example.com', phone: '0901234567', chapter: 'JCI Hà Nội', note: '', member: 'member', tier: 'priority', addons: ['bus'], total: 2450000, createdAt: '', status: 'pending' }, payment: { amount: 2450000, account: '1050120408', accountName: 'CLB DOANH NHAN TRE THE GIOI TAI VIET NAM', transferContent: 'JCITL NYC TEST 1234567890ABCDEF' } };

test('group email records the Early Impactor count and full deposit credit',()=>{
 const group={...payload,order:{...payload.order,earlyImpactor:true,earlyImpactorCount:3,quantity:20}};
 const email=confirmationEmail(group,'registered');
 assert.ok(email.text.includes('Early Impactor (3)'));
 assert.ok(email.html.includes('3 người'));
 assert.ok(email.html.includes('2.097.000'));
 assert.ok(email.text.includes('2.097.000'));
});
test('new reference matches across registration QR, email and payment reminder QR',()=>{
 const booking=buildRegistration({name:'Dương Minh Sơn',email:'son@example.invalid',phone:'0852187503',member:'non-member',travelMode:'individual',addons:[]});
 assert.equal(new URL(booking.payment.qrUrl).searchParams.get('addInfo'),'NYC27 DUONG MINH SON 0852187503');
 assert.equal(new URL(emailQrUrl(booking)).searchParams.get('addInfo'),'NYC27 DUONG MINH SON 0852187503');
 for(const kind of ['registered','reminder'] as const){assert.ok(confirmationEmail(booking,kind).text.includes('NYC27 DUONG MINH SON 0852187503'));}
});
test('registration email escapes guest input and explicitly leaves payment unconfirmed', () => {
  const email = confirmationEmail(payload, 'registered');
  assert.ok(email.html.includes('&lt;script&gt;'));
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.text.includes('chưa được xác nhận'));
  assert.ok(email.text.includes(payload.payment.transferContent));
});

test('selected transfers appear in both email formats and languages', () => {
  const selected={...payload,order:{...payload.order,transfers:['15-airport-1000','17-city-1500']}};
  for(const kind of ['registered','confirmed','reminder'] as const){
    const vi=confirmationEmail(selected,kind);
    for(const body of [vi.text,vi.html]){assert.match(body,/10:00/);assert.match(body,/15:00/);assert.match(body,/Nhà hát Lớn Hà Nội/);}
    const en=confirmationEmail({...selected,order:{...selected.order,currency:'USD'}},kind);
    assert.match(en.html,/Hanoi Opera House/);assert.match(en.text,/Noi Bai International Airport/);
  }
});
test('single-night tickets are named correctly in email', () => {
  const email = confirmationEmail({ ...payload, order: { ...payload.order, programTicket: 'culture' } }, 'registered');
  assert.ok(email.html.includes('Culture Night · 15/01'));
  assert.ok(!email.text.includes('Combo Culture Night + Gala Night'));
});
test('reminder email includes payment reference and warns against paying twice', () => {
  const email = confirmationEmail(payload, 'reminder');
  assert.ok(email.subject.includes('Nhắc hoàn tất'));
  assert.ok(email.text.includes(payload.payment.transferContent));
  assert.ok(email.text.includes('không chuyển khoản lại'));
  assert.ok(email.html.includes('img.vietqr.io/image/970436-1050120408'));
  assert.ok(email.text.includes('amount=2450000'));
  assert.ok(confirmationEmail(payload, 'reminder', true).html.includes('cid:payment-qr'));
  assert.ok(!confirmationEmail(payload, 'confirmed').html.includes('cid:payment-qr'));
});
test('confirmed email acknowledges reconciliation; English package uses English content', () => {
  const paid = confirmationEmail(payload, 'confirmed');
  assert.ok(paid.text.includes('BTC đã đối soát'));
  assert.ok(!paid.text.includes('chưa được xác nhận'));
  const english = confirmationEmail({ ...payload, order: { ...payload.order, currency: 'USD', internationalPackageId: 'delegate', total: 295 } }, 'registered');
  assert.ok(english.subject.includes('Registration received'));
  assert.ok(english.text.includes('Delegate Package'));
});
test('HTML email includes inline logo, group ticket count and rounded villa count', () => {
  const email = confirmationEmail({ ...payload, order: { ...payload.order, quantity: 9, addons: ['villa15', 'villa16'] } }, 'registered');
  assert.ok(email.html.includes('cid:nyc-logo'));
  assert.ok(email.text.includes('Số vé: 9'));
  assert.ok(email.text.includes('Số căn villa 15/01: 2'));
});
