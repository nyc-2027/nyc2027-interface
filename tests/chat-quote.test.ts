import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateChatQuote } from '../src/lib/chat-quote';
const date=new Date('2026-12-22T12:00:00+07:00');
const base={currency:'VND',language:'vi',member:'unknown',deposit:699000,items:[{id:'stay15',quantity:2,unit:'person'},{id:'stay16',quantity:2,unit:'person'},{id:'culture',quantity:2,unit:'person'},{id:'gala',quantity:2,unit:'person'},{id:'bus_oneway',quantity:2,unit:'person'}]};
test('screenshot example calculates both membership totals, deducts stated deposit once and flags one-way fare',()=>{
 const answer=calculateChatQuote(base,'vi',date)!;
 assert.ok(answer.includes('6.681.000'));assert.ok(answer.includes('6.881.000'));
 assert.match(answer,/Member.*Non-member/);assert.match(answer,/Xe một chiều/);assert.match(answer,/chưa phải tổng thanh toán cuối/);
 assert.ok(!answer.includes('250.000'));assert.match(answer,/chưa phải xác nhận BTC đã nhận tiền/);
});
test('a twin room counts as two guests; a full villa is charged once per villa',()=>{
 const room=calculateChatQuote({...base,member:'member',deposit:0,items:[{id:'stay15',quantity:1,unit:'room'}]},'vi',date)!;
 assert.ok(room.includes('1.640.000'));assert.match(room,/1 phòng, 2 người/);
 const villa=calculateChatQuote({...base,member:'member',deposit:0,items:[{id:'villa15',quantity:9,unit:'person'}]},'vi',date)!;
 assert.ok(villa.includes('14.400.000'));assert.match(villa,/2 căn/);
});
test('quote prices come from current catalog, not model arithmetic or invented prices',()=>{
 const quote={...base,member:'non-member',deposit:0,items:[{id:'combo',quantity:2,unit:'person',price:1}]};
 assert.ok(calculateChatQuote(quote,'vi',date)!.includes('4.100.000'));
 assert.ok(calculateChatQuote(quote,'vi',new Date('2026-12-26T00:00:00+07:00'))!.includes('4.600.000'));
 for(const items of [[{id:'unknown-id',quantity:1,unit:'person'}],[{id:'combo',quantity:-1,unit:'person'}],[{id:'combo',quantity:1,unit:'room'}]])assert.equal(calculateChatQuote({...quote,items},'vi',date),null);
 assert.equal(calculateChatQuote({...quote,deposit:-1},'vi',date),null);
});
test('international quote keeps USD prices and the language chosen from the latest question',()=>{
 const answer=calculateChatQuote({...base,currency:'USD',language:'en',member:'unknown',deposit:0,items:[{id:'delegate',quantity:2,unit:'person'},{id:'golf',quantity:1,unit:'person'}]},'vi',date)!;
 assert.ok(answer.includes('$710'));assert.match(answer,/Remaining estimate/);assert.ok(!answer.includes('VND'));
});
