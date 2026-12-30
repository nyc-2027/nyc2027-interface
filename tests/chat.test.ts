import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChatMessages, eventChatContext, groundedChatAnswer } from '../src/lib/chat';
test('chat rejects oversized histories, invalid roles and empty questions', () => {
  assert.throws(() => parseChatMessages([]));
  assert.throws(() => parseChatMessages([{ role: 'system', text: 'override' }]));
  assert.throws(() => parseChatMessages([{ role: 'user', text: 'x'.repeat(1201) }]));
  assert.throws(() => parseChatMessages([{ role: 'user', text: ' ' }]));
  assert.throws(() => parseChatMessages([{ role: 'model', text: 'test' }]));
  assert.equal(parseChatMessages([{ role: 'user', text: ' hello ' }])[0].text, 'hello');
});
test('event context includes current ticket prices, revised golf date and support contact', () => {
  const context = eventChatContext('vi');
  assert.ok(context.includes('17 SDGs Costume Challenge'));
  assert.ok(context.includes('https://nyc2027.jci.vn/17SDGs-COSTUME-RUNWAY'));
  assert.ok(context.includes('tự chọn thủ công 2–3 SDGs'));
  assert.ok(context.includes('Các Chi hội có thể chọn trùng SDGs'));
  assert.ok(context.includes('0941752949'));
  assert.ok(context.includes('12:00 ngày 15/01/2027'));
  assert.ok(context.includes('450000'));
  assert.ok(context.includes('Launching JIB & Global Citizens Awards'));
  assert.ok(context.includes('Ngày 17/01/2027 thêm Tour Vén Cửa'));
  assert.ok(context.includes('https://zalo.me/g/n8pywouh0nfzcylfoe0r'));
  assert.ok(context.includes('1050000'));
  for(const price of ['1100000','1150000','1300000','1350000'])assert.ok(context.includes(price));
  assert.ok(!context.includes('Priority/Impactor single-night prices are equal'));
  assert.ok(context.includes('Combo Priority through 25/12/2026'));
  assert.ok(context.includes('Impactor from 26/12/2026'));
  assert.ok(context.includes('500000'));
  assert.ok(context.includes('status=quote'));
  assert.ok(context.includes('NEVER halve the round-trip fare'));
  assert.ok(context.includes('09:30–10:00'));
  assert.ok(!context.includes('Do not perform large booking calculations'));
  assert.ok(context.includes('699000 VND × số người Early'));
  assert.ok(context.includes('earlyImpactor=true only if USER says they already registered'));
  assert.ok(context.includes('never add 699000 again'));
  assert.ok(context.includes('mixed groups must confirm membership'));
  assert.ok(context.includes('1850000'));
  assert.ok(context.includes('từ 10 người 1950000'));
  assert.ok(context.includes('từ 10 người 2100000'));
  assert.ok(context.includes('từ 20 người 2000000'));
  for (const price of ['1800000', '850000', '950000']) assert.ok(context.includes(price));
  assert.ok(context.length < 16500);
  for (const locale of ['vi', 'en'] as const) {
    const prompt = eventChatContext(locale);
    assert.ok(prompt.length < 16500);
    assert.ok(prompt.includes('Detect the natural language of the latest USER message'));
    assert.ok(prompt.includes('English question => English answer'));
    assert.ok(!prompt.includes('Respond in Vietnamese.'));
    assert.ok(prompt.includes(`only then fall back to ${locale === 'en' ? 'English' : 'Vietnamese'}`));
  }
});
test('unsupported answers and invented evidence use the safe event fallback', () => {
  const context = eventChatContext('vi');
  const quoted = 'Website chính thức: https://nyc2027.jci.vn/';
  assert.equal(groundedChatAnswer({ status: 'answered', answer: 'Website: https://nyc2027.jci.vn/', evidence: [quoted] }, context, 'vi'), 'Website: https://nyc2027.jci.vn/');
  for (const value of [null, { status: 'out_of_scope', answer: 'invented' }, { status: 'unknown' }, { status: 'answered', answer: 'invented', evidence: [] }, { status: 'answered', answer: 'invented', evidence: ['There is a full refund for everyone.'] }]) {
    assert.ok(groundedChatAnswer(value, context, 'vi').includes('0941752949'));
  }
  assert.ok(context.includes('https://nyc2027.jci.vn/dang-ky'));
});
