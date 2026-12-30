import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRegistration } from '../src/lib/registration-server';
import { calculateTotal, currentTier, programPrice } from '../src/lib/event';
const details = { name: 'Test Delegate', email: 'delegate@example.com', phone: '0901234567', member: 'member', chapter: 'JCI Hà Nội', travelMode: 'individual', addons: [], total: 1, status: 'confirmed', id: 'forged' };

test('group promotions use the server date, ignore forged totals and match the QR amount',()=>{
 for(const [timestamp,ten,twenty] of [['2026-12-31T23:59:59.999+07:00',1950000,1850000],['2027-01-01T00:00:00+07:00',2100000,2000000]] as const){
  const date=new Date(timestamp);
  for(const member of ['member','non-member'] as const){
   const group={...details,member,travelMode:'group',earlyImpactorCount:0};
   for(const quantity of [9,10,19,20,21]){
    const price=quantity>=20?twenty:quantity>=10?ten:programPrice(currentTier(date),member);
    const booking=buildRegistration({...group,quantity,total:1,pricingDate:'2026-01-01',addons:['bus']},date);
    assert.equal(booking.order.total,quantity*(price+500000));
    assert.equal(booking.payment.amount,booking.order.total);
    assert.equal(new URL(booking.payment.qrUrl).searchParams.get('amount'),String(booking.order.total));
    assert.equal(booking.order.createdAt,date.toISOString());
   }
   const mixed=buildRegistration({...group,quantity:20,earlyImpactorCount:2},date);
   assert.equal(mixed.order.total,2*1800000+18*twenty-2*699000);
   for(const programTicket of ['culture','gala'] as const){
    const booking=buildRegistration({...group,quantity:20,programTicket},date);
    assert.equal(booking.order.total,20*(programTicket==='culture'?(twenty===1850000?850000:950000):(twenty===1850000?1000000:1050000)));
   }
  }
 }
});

test('group Early count prices only those tickets as early and deducts their deposits',()=>{
 const group={...details,travelMode:'group',quantity:20,earlyImpactorCount:2};
 const booking=buildRegistration(group,new Date('2026-12-31T12:00:00+07:00'));
 assert.equal(booking.order.total,2*1800000+18*1850000-2*699000);
 assert.equal(booking.order.earlyImpactorCount,2);
 assert.equal(booking.order.earlyImpactor,true);
 assert.notEqual(booking.order.tier,'early');
 const allEarly=buildRegistration({...group,earlyImpactorCount:20});
 assert.equal(allEarly.order.total,20*(1800000-699000));
 assert.equal(allEarly.order.tier,'early');
 assert.equal(buildRegistration({...group,programTicket:'none'}).order.total,0);
 assert.equal(buildRegistration({...group,quantity:8,earlyImpactorCount:2,addons:['villa15']}).order.total,2*1800000+6*programPrice(currentTier(),'member')+7200000-2*699000);
 for(const earlyImpactorCount of [-1,21,1.5,'2',null]) assert.throws(()=>buildRegistration({...group,earlyImpactorCount}),/Early Impactor count/);
 assert.throws(()=>buildRegistration({...details,earlyImpactorCount:2}),/Early Impactor count/);
 assert.throws(()=>buildRegistration({...group,currency:'USD',internationalPackageId:'delegate',country:'SG'}),/domestic/);
});

test('transfer choices persist in order JSON without affecting price and reject invalid directions', () => {
  const selected = ['17-city-1500','15-airport-1000'];
  const booking = buildRegistration({...details,addons:['bus'],transfers:selected});
  assert.deepEqual(booking.order.transfers,['15-airport-1000','17-city-1500']);
  assert.equal(booking.order.total,buildRegistration({...details,addons:['bus']}).order.total);
  assert.deepEqual(JSON.parse(JSON.stringify(booking.order)).transfers,booking.order.transfers);
  assert.throws(()=>buildRegistration({...details,transfers:selected}),/requires bus/);
  for (const transfers of [['15-airport-1000','15-city-0930'],['17-city-1500','17-city-1500'],['forged'],null,'15-airport-1000']) {
    assert.throws(()=>buildRegistration({...details,addons:['bus'],transfers}),/transfer/i);
  }
  const en=buildRegistration({...details,currency:'USD',country:'Singapore',internationalPackageId:'delegate',transfers:selected});
  assert.equal(en.order.total,295);
  assert.equal(en.order.transfers?.length,2);
  assert.deepEqual(buildRegistration(details).order.transfers,[]);
});
test('revised tours and free JIB are priced on the server; Heritage Tour is not sold',()=>{
  const booking=buildRegistration({...details,programTicket:'none',travelMode:'group',quantity:4,addons:['tour15','tour16','jib']});
  assert.equal(booking.order.total,4600000);
  assert.equal(booking.payment.amount,4600000);
  assert.deepEqual(booking.order.addons,['tour15','tour16','jib']);
  assert.throws(()=>buildRegistration({...details,addons:['tour17']}),/Invalid services/);
  const international=buildRegistration({...details,currency:'USD',country:'Singapore',internationalPackageId:'delegate',addons:['jib']});
  assert.equal(international.order.total,295);
  assert.deepEqual(international.order.addons,['jib']);
});

test('Early Impactor is persisted and deducts 699k once per order with matching QR amount', () => {
  for (const quantity of [1, 8]) {
    const input = { ...details, travelMode: 'group', quantity };
    const normal = buildRegistration(input);
    const early = buildRegistration({ ...input, earlyImpactor: true, total: 0 });
    assert.equal(normal.order.earlyImpactor, false);
    assert.equal(early.order.earlyImpactor, true);
    assert.equal(early.order.tier, 'early');
    assert.equal(early.order.total, 1800000 * quantity - 699000);
    assert.equal(early.payment.amount, early.order.total);
    assert.equal(new URL(early.payment.qrUrl).searchParams.get('amount'), String(early.order.total));
    assert.equal(JSON.parse(JSON.stringify(early.order)).earlyImpactor, true);
  }
  assert.throws(() => buildRegistration({ ...details, earlyImpactor: 'true' }));
  assert.throws(() => buildRegistration({ ...details, currency: 'USD', earlyImpactor: true }));
});

test('Early Impactor uses member prices and validates JCI chapter for every ticket', () => {
  for (const [programTicket, price] of [['combo', 1800000], ['culture', 850000], ['gala', 950000], ['none', 0]] as const) {
    const { order, payment } = buildRegistration({ ...details, member: 'non-member', earlyImpactor: true, programTicket, addons: ['bus'] });
    assert.equal(order.member, 'member');
    assert.equal(order.tier, 'early');
    assert.equal(order.total, Math.max(0, price + 500000 - 699000));
    assert.equal(payment.amount, order.total);
  }
  assert.throws(() => buildRegistration({ ...details, member: 'non-member', earlyImpactor: true, chapter: '' }), /chapter/);
});
test('guests can skip both program nights and only pay for selected services', () => {
  const booking = buildRegistration({ ...details, programTicket: 'none', addons: ['bus'] });
  assert.equal(booking.order.programTicket, 'none');
  assert.equal(booking.order.total, 500000);
  assert.equal(booking.payment.amount, 500000);
  const credited = buildRegistration({ ...details, programTicket: 'none', addons: ['stay15'], earlyImpactor: true });
  assert.equal(credited.order.total, 121000);
  assert.equal(credited.order.earlyImpactor, true);
  const zero = buildRegistration({ ...details, programTicket: 'none', earlyImpactor: true });
  assert.equal(zero.order.total, 0);
  assert.equal(zero.payment.amount, 0);
});

test('single-night ticket prices match both tiers and attendee categories', () => {
  assert.equal(programPrice('priority', 'member', 'culture'), 950000);
  assert.equal(programPrice('priority', 'non-member', 'culture'), 1000000);
  assert.equal(programPrice('priority', 'member', 'gala'), 1000000);
  assert.equal(programPrice('priority', 'non-member', 'gala'), 1050000);
  assert.equal(programPrice('impactor', 'member', 'culture'), 1100000);
  assert.equal(programPrice('impactor', 'non-member', 'culture'), 1150000);
  assert.equal(programPrice('impactor', 'member', 'gala'), 1300000);
  assert.equal(programPrice('impactor', 'non-member', 'gala'), 1350000);
  const { order, payment } = buildRegistration({ ...details, programTicket: 'culture', travelMode: 'group', quantity: 4, addons: ['bus'] });
  assert.equal(order.programTicket, 'culture');
  assert.equal(order.total, (programPrice(currentTier(new Date(),'culture'), 'member', 'culture') + 500000) * 4);
  assert.equal(payment.amount, order.total);
  assert.throws(() => buildRegistration({ ...details, programTicket: 'unknown' }));
});
test('server replaces client price, id and payment status', () => {
  const { order, payment } = buildRegistration(details);
  assert.equal(order.total, calculateTotal(currentTier(), 'member', []));
  assert.equal(order.status, 'pending');
  assert.notEqual(order.id, details.id);
  assert.equal(payment.amount, order.total);
  assert.equal(payment.transferContent, 'NYC27 TEST DELEGATE 0901234567');
  assert.equal(new URL(payment.qrUrl).searchParams.get('addInfo'), payment.transferContent);
});
test('transfer reference contains the full unaccented name and phone, without Chapter or order suffix', () => {
  const { payment,order } = buildRegistration({ ...details, name: 'Dương Minh Sơn',phone:'0852187503' });
  assert.equal(payment.transferContent, 'NYC27 DUONG MINH SON 0852187503');
  assert.equal(new URL(payment.qrUrl).searchParams.get('addInfo'), payment.transferContent);
  assert.equal(order.name,'Dương Minh Sơn');
  const nonMember = buildRegistration({ ...details, name:'Nguyễn Thị Ánh',phone:'0852 187 503',member: 'non-member' });
  assert.equal(nonMember.payment.transferContent,'NYC27 NGUYEN THI ANH 0852187503');
  const singleName=buildRegistration({...details,name:'Đỗ',phone:'+84 (852) 187-503'});
  assert.equal(singleName.payment.transferContent,'NYC27 DO 84852187503');
  const spaced=buildRegistration({...details,name:'  Đặng   Thị-Minh  Anh  ',phone:'0901234567'});
  assert.equal(spaced.payment.transferContent,'NYC27 DANG THI MINH ANH 0901234567');
  assert.equal(new URL(spaced.payment.qrUrl).searchParams.get('addInfo'),spaced.payment.transferContent);
  assert.throws(()=>buildRegistration({...details,phone:'abc'}));
});
test('group mode keeps only selected services; unknown services are rejected', () => {
  const { order } = buildRegistration({ ...details, travelMode: 'group' });
  assert.deepEqual(order.addons, []);
  assert.throws(() => buildRegistration({ ...details, addons: ['unknown'] }));
});
test('group tickets multiply personal services and round villa capacity up', () => {
  const eight = buildRegistration({ ...details, travelMode: 'group', quantity: 8, addons: ['villa15', 'villa16', 'bus'] });
  const nine = buildRegistration({ ...details, travelMode: 'group', quantity: 9, addons: ['villa15', 'villa16', 'bus'] });
  const personal = calculateTotal(currentTier(), 'member', [], 1) + 500000;
  assert.equal(eight.order.total, personal * 8 + 15400000);
  assert.equal(nine.order.total, personal * 9 + 30800000);
  assert.equal(nine.order.quantity, 9);
  assert.equal(nine.payment.amount, nine.order.total);
  for (const quantity of [0, -1, 1.5, 1001, '8']) assert.throws(() => buildRegistration({ ...details, travelMode: 'group', quantity }));
});
test('international QR charges configured VND amount, retaining USD package price', () => {
  const { order, payment } = buildRegistration({ ...details, currency: 'USD', country: 'Singapore', internationalPackageId: 'experience' });
  assert.equal(order.total, 350);
  assert.equal(payment.amount, 350 * Number(process.env.USD_VND_RATE || 26000));
  assert.throws(() => buildRegistration({ ...details, email: 'invalid' }));
});
test('villa minimum, chapter and handicap are validated on the server', () => {
  assert.throws(() => buildRegistration({ ...details, travelMode: 'group', quantity: 7, addons: ['villa15'] }));
  assert.throws(() => buildRegistration({ ...details, chapter: 'Unknown' }));
  assert.throws(() => buildRegistration({ ...details, addons: ['golf'] }));
  assert.equal(buildRegistration({ ...details, addons: ['golf'], handicap: '12.5' }).order.handicap, '12.5');
  assert.throws(() => buildRegistration({ ...details, addons: ['golf'], handicap: '100' }));
  assert.equal(buildRegistration({ ...details, chapter: 'JCI Green' }).order.chapter, 'JCI Green');
});
test('group registration saves representative only and hotel charges each guest', () => {
  const { order } = buildRegistration({ ...details, travelMode: 'group', quantity: 4, addons: ['stay15'] });
  assert.equal(order.total, 4 * (calculateTotal(currentTier(), 'member', []) + 820000));
  assert.equal(order.name, details.name);
  assert.ok(!('attendees' in order));
});
test('hotel and villa cannot be booked together for the same night', () => {
  assert.throws(() => buildRegistration({ ...details, travelMode: 'group', quantity: 8, addons: ['stay15', 'villa15'] }));
  assert.doesNotThrow(() => buildRegistration({ ...details, travelMode: 'group', quantity: 8, addons: ['stay15', 'villa16'] }));
});
test('international extras use fixed USD prices and cannot be charged as domestic services', () => {
  const rate = Number(process.env.USD_VND_RATE || 26000);
  const result = buildRegistration({ ...details, currency: 'USD', country: 'Singapore', internationalPackageId: 'delegate', addons: ['pickleball', 'afterparty', 'afterparty'] });
  assert.equal(result.order.total, 375);
  assert.equal(result.payment.amount, 375 * rate);
  assert.deepEqual(result.order.addons, ['pickleball', 'afterparty']);
  assert.throws(() => buildRegistration({ ...details, addons: ['afterparty'] }));
});
test('international golf adds exact VND fee, retains the selected add-on and validates handicap', () => {
  const base = { ...details, currency: 'USD', country: 'Singapore', internationalPackageId: 'delegate', addons: ['golf'], handicap: '12.5' };
  const result = buildRegistration(base);
  const rate = Number(process.env.USD_VND_RATE || 26000);
  assert.equal(result.payment.amount, Math.round((295 + 120) * rate));
  assert.equal(result.order.total, 415);
  assert.deepEqual(result.order.addons, ['golf']);
  assert.equal(result.order.handicap, '12.5');
  assert.throws(() => buildRegistration({ ...base, handicap: '' }));
  assert.throws(() => buildRegistration({ ...base, addons: ['bus'] }));
});
