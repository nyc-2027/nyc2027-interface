import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeContact, hashGamePassword, verifyGamePassword } from '../src/lib/game-auth';
import { readGameToken } from '../src/lib/game-types';

test('game contacts normalize phone aliases without conflating email and phone', () => {
  assert.equal(normalizeContact(' Person@Example.com '),'person@example.com');
  for (const phone of ['0912 345 678','+84 912345678','84912345678','0084912345678']) assert.equal(normalizeContact(phone),'+84912345678');
  assert.equal(normalizeContact('+1 (415) 555-0100'),'+14155550100');
  for (const value of ['', 'abc', 'a@b', '+12', null]) assert.throws(()=>normalizeContact(value));
});
test('passwords are salted and only the matching password verifies',async()=>{
  const a=await hashGamePassword('correct password');const b=await hashGamePassword('correct password');
  assert.notEqual(a,b);assert.ok(!a.includes('correct password'));
  assert.equal(await verifyGamePassword('correct password',a),true);
  assert.equal(await verifyGamePassword('wrong password',a),false);
  await assert.rejects(hashGamePassword('short'));
});
test('QR parsing extracts a token without navigating to a supplied URL',()=>{
  const token='a'.repeat(64);
  assert.equal(readGameToken(`https://nyc2027.jci.vn/challenge?scan=${token}`),token);
  assert.equal(readGameToken(token),token);
  assert.equal(readGameToken('https://example.com/'), '');
});
