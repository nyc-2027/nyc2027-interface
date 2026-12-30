import test from 'node:test';
import assert from 'node:assert/strict';
import { addons, addonsForMode, calculateTotal, comboPrice, currentTier, programPrice, programPricing, groupComboPrice, programTicketLabel, servicesForMode, orderMoney, confirmedRevenue, type Order, type ProgramTicket } from '../src/lib/event';
import { internationalPackages, indicativeUsdRate } from '../src/lib/international';
import { program, programSession } from '../src/lib/agenda';

test('combo promotion changes at Vietnam midnight and applies at 10/20-person boundaries',()=>{
 for(const [timestamp,ten,twenty] of [
  ['2026-12-31T16:59:59.999Z',1950000,1850000],
  ['2026-12-31T17:00:00.000Z',2100000,2000000],
 ] as const){
  const date=new Date(timestamp),tier=currentTier(date);
  assert.equal(groupComboPrice(9,date),null);
  for(const member of ['member','non-member'] as const){
   for(const [quantity,price] of [[9,programPrice(tier,member)],[10,ten],[19,ten],[20,twenty],[21,twenty]]){
    assert.equal(programPricing(tier,member,'combo',quantity,'group',0,date).total,quantity*price);
   }
   assert.deepEqual(programPricing(tier,member,'combo',20,'group',2,date).parts,[{early:true,quantity:2,price:1800000},{early:false,quantity:18,price:twenty}]);
   assert.equal(programPricing(tier,member,'combo',20,'individual',0,date).total,20*programPrice(tier,member));
   for(const [ticket,price] of [['none',0],['culture',twenty===1850000?850000:950000],['gala',twenty===1850000?1000000:1050000]] as const)assert.equal(programPricing(tier,member,ticket,20,'group',0,date).total,20*price);
   assert.equal(calculateTotal(tier,member,[],20,'combo',false,undefined,'group',{}, {},date),20*twenty);
  }
 }
});

test('Early Impactor prices have no non-member surcharge and subtract the deposit once', () => {
  for (const member of ['member', 'non-member'] as const) {
    assert.equal(comboPrice('early', member), 1800000);
    assert.equal(programPrice('early', member, 'culture'), 850000);
    assert.equal(programPrice('early', member, 'gala'), 950000);
    assert.equal(programPrice('early', member, 'none'), 0);
    assert.equal(calculateTotal('early', member, [], 1, 'combo', true), 1101000);
    assert.equal(calculateTotal('priority', member, [], 1, 'culture', true), 151000);
    assert.equal(calculateTotal('impactor', member, [], 1, 'gala', true), 251000);
    assert.equal(calculateTotal('early', member, ['bus'], 8), 17701000);
    assert.equal(calculateTotal('early', member, [], 1, 'none'), 0);
  }
  assert.match(programTicketLabel({ tier: 'early', programTicket: 'culture' }), /Early Impactor/);
});

test('combo prices include a 100k non-member surcharge for both tiers', () => {
  assert.equal(comboPrice('priority', 'member'), 1950000);
  assert.equal(comboPrice('priority', 'non-member'), 2050000);
  assert.equal(comboPrice('impactor', 'member'), 2200000);
  assert.equal(comboPrice('impactor', 'non-member'), 2300000);
});
test('total includes each selected service once and ignores unknown service IDs', () => {
  assert.equal(calculateTotal('priority', 'member', []), 1950000);
  assert.equal(calculateTotal('priority', 'member', ['bus', 'stay15', 'stay16']), 4190000);
  assert.equal(calculateTotal('priority', 'non-member', ['bus', 'bus', 'unknown']), 2550000);
  assert.equal(calculateTotal('impactor', 'member', addons.map(a => a.id)), 24690000);
});
test('Priority includes all of December 25 and switches at midnight Vietnam time on December 26', () => {
  assert.equal(currentTier(new Date('2026-12-21T00:00:00+07:00')), 'priority');
  assert.equal(currentTier(new Date('2026-12-25T23:59:59.999+07:00')), 'priority');
  assert.equal(currentTier(new Date('2026-12-26T00:00:00+07:00')), 'impactor');
  assert.equal(currentTier(new Date('2026-12-25T17:00:00Z')), 'impactor');
  assert.equal(comboPrice(currentTier(new Date('2026-12-25T23:59:59+07:00')),'member'),1950000);
  assert.equal(comboPrice(currentTier(new Date('2026-12-26T00:00:00+07:00')),'member'),2200000);
  assert.equal(comboPrice(currentTier(new Date('2026-12-25T23:59:59.999+07:00')),'non-member'),2050000);
  assert.equal(comboPrice(currentTier(new Date('2026-12-26T00:00:00+07:00')),'non-member'),2300000);
  for (const ticket of ['none', 'combo', 'culture', 'gala'] as ProgramTicket[]) {
    assert.equal(currentTier(new Date('2026-12-25T23:59:59.999+07:00'),ticket),'priority');
    assert.equal(currentTier(new Date('2026-12-26T00:00:00+07:00'),ticket),'impactor');
  }
});
test('each ticket retains its own price across the shared tier cutoff',()=>{
  const date=new Date('2026-12-23T10:00:00+07:00');
  const tickets:ProgramTicket[]=['none','combo','culture','gala'];
  for(const selected of tickets){
    const prices=tickets.map(ticket=>programPrice(currentTier(date,ticket),'member',ticket));
    assert.deepEqual(prices,[0,1950000,950000,1000000]);
    assert.equal(calculateTotal(currentTier(date,selected),'member',[],1,selected),prices[tickets.indexOf(selected)]);
  }
  assert.deepEqual(tickets.map(ticket=>programPrice(currentTier(date,ticket),'non-member',ticket)),[0,2050000,1000000,1050000]);
  const impactorDate=new Date('2026-12-28T12:00:00+07:00');
  assert.deepEqual(tickets.map(ticket=>programPrice(currentTier(impactorDate,ticket),'member',ticket)),[0,2200000,1100000,1300000]);
  assert.deepEqual(tickets.map(ticket=>programPrice(currentTier(impactorDate,ticket),'non-member',ticket)),[0,2300000,1150000,1350000]);
});
test('accommodation visibility follows travel mode and free events do not add fees', () => {
  assert.ok(!addonsForMode('individual').some(a => a.id.startsWith('villa')));
  assert.ok(addonsForMode('group').some(a => a.id.startsWith('stay')));
  assert.equal(calculateTotal('priority', 'member', ['ga01', 'thanglong', 'awards']), 1950000);
  assert.equal(calculateTotal('priority', 'member', ['tour15', 'mineral']), 2850000);
});

test('group services are manually selected and hotel pricing is per person', () => {
  assert.deepEqual(servicesForMode('group', []), []);
  assert.deepEqual(servicesForMode('group', ['bus', 'bus', 'pickleball']), ['bus', 'pickleball']);
  assert.equal(calculateTotal('priority', 'member', ['stay15'], 4), 4 * (1950000 + 820000));
  assert.equal(calculateTotal('priority', 'member', ['pickleball'], 4), 4 * (1950000 + 500000));
});

test('international registrations have only the two poster packages with fixed USD prices', () => {
  assert.deepEqual(internationalPackages.map(item => [item.id, item.price]), [['delegate', 295], ['experience', 350]]);
  assert.equal(295 * indicativeUsdRate, 7670000);
  assert.equal(350 * indicativeUsdRate, 9100000);
});

test('confirmed revenue keeps USD and legacy VND orders in their own currencies', () => {
  const base: Order = { id: 'demo', name: 'Test', email: 'test@example.com', phone: '12345678', chapter: '', note: '', tier: 'priority', member: 'member', addons: [], total: 1950000, status: 'confirmed', createdAt: '2026-11-23T00:00:00Z' };
  const usdOrder: Order = { ...base, id: 'international', total: 295, currency: 'USD', internationalPackageId: 'delegate' };
  assert.equal(orderMoney(usdOrder), '$295 USD');
  assert.equal(confirmedRevenue([base, usdOrder]), `${orderMoney(base)} · $295 USD`);
  assert.equal(confirmedRevenue([base, { ...usdOrder, status: 'pending' }]), orderMoney(base));
});

test('program follows the revised schedule including Gala Night and morning pickleball', () => {
  assert.deepEqual(program.map(day => day.sessions.map(session => session.time)), [
    ['12:00', '13:00–17:00', '14:00', '18:00'], ['08:30', '08:30', '13:00', '16:30', '18:30'], ['08:00', '08:00–12:00', 'TBC'],
  ]);
  assert.equal(programSession('golf').time, '12:00');
  assert.equal(programSession('tour15').venue, 'tour');
  assert.equal(programSession('tour16').venue, 'cuc-phuong');
  assert.equal(programSession('jib').time, '08:00–12:00');
  assert.equal(new Set(program.flatMap(day=>day.sessions).map(session=>session.id)).size,program.flatMap(day=>day.sessions).length);
  assert.ok(!program.flatMap(day=>day.sessions).some(session=>/Heritage Tour/.test(session.name.en)));
  assert.equal(program.flatMap(day => day.sessions).every(session => session.name.vi && session.name.en && session.description.vi && session.description.en), true);
});
test('current tour prices, free JIB event and Golf date are reflected in available services',()=>{
  const active=addonsForMode('individual');
  assert.equal(active.find(a=>a.id==='tour15')?.price,700000);
  assert.equal(active.find(a=>a.id==='tour16')?.price,450000);
  assert.equal(active.find(a=>a.id==='jib')?.price,0);
  assert.equal(active.find(a=>a.id==='golf')?.day,'15');
  assert.match(active.find(a=>a.id==='golf')!.detail,/12:00/);
  for(const mode of ['individual','group'] as const)assert.ok(!addonsForMode(mode).some(a=>a.id==='tour17'));
  assert.ok(addons.find(a=>a.id==='tour17'),'Historical orders can still resolve the old tour label');
});
