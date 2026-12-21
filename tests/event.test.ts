import test from 'node:test';
import assert from 'node:assert/strict';
import { addons, addonsForMode, calculateTotal, comboPrice, currentTier, programPrice, servicesForMode, orderMoney, confirmedRevenue, type Order, type ProgramTicket } from '../src/lib/event';
import { internationalPackages, indicativeUsdRate } from '../src/lib/international';
import { program } from '../src/lib/agenda';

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
  assert.equal(calculateTotal('impactor', 'member', addons.map(a => a.id)), 25590000);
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
  assert.equal(currentTier(new Date('2026-12-21T00:00:00+07:00'),'culture'),'impactor');
  assert.equal(currentTier(new Date('2026-12-25T23:59:59+07:00'),'gala'),'impactor');
});
test('each ticket retains its own price while combo and single-night tiers differ',()=>{
  const date=new Date('2026-12-23T10:00:00+07:00');
  const tickets:ProgramTicket[]=['none','combo','culture','gala'];
  for(const selected of tickets){
    const prices=tickets.map(ticket=>programPrice(currentTier(date,ticket),'member',ticket));
    assert.deepEqual(prices,[0,1950000,950000,1000000]);
    assert.equal(calculateTotal(currentTier(date,selected),'member',[],1,selected),prices[tickets.indexOf(selected)]);
  }
  assert.deepEqual(tickets.map(ticket=>programPrice(currentTier(date,ticket),'non-member',ticket)),[0,2050000,1000000,1050000]);
});
test('accommodation visibility follows travel mode and free events do not add fees', () => {
  assert.ok(!addonsForMode('individual').some(a => a.id.startsWith('villa')));
  assert.ok(addonsForMode('group').some(a => a.id.startsWith('stay')));
  assert.equal(calculateTotal('priority', 'member', ['ga01', 'thanglong', 'awards']), 1950000);
  assert.equal(calculateTotal('priority', 'member', ['tour15', 'mineral']), 2800000);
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
    ['14:00', 'PM', '18:00'], ['08:30', '13:00', '16:30', '18:30'], ['AM', '08:00'],
  ]);
  assert.equal(program[0].sessions[1].module, true);
  assert.equal(program[2].sessions[1].module, true);
  assert.equal(program.flatMap(day => day.sessions).every(session => session.name.vi && session.name.en && session.description.vi && session.description.en), true);
});
