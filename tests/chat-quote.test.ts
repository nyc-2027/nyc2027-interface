import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateChatQuote } from '../src/lib/chat-quote';
const date=new Date('2026-12-22T12:00:00+07:00');
const base={currency:'VND',language:'vi',member:'unknown',deposit:699000,items:[{id:'stay15',quantity:2,unit:'person'},{id:'stay16',quantity:2,unit:'person'},{id:'culture',quantity:2,unit:'person'},{id:'gala',quantity:2,unit:'person'},{id:'bus_oneway',quantity:2,unit:'person'}]};

test('Impactor quotes use the revised single-night prices while retaining Early and group rates',()=>{
 const when=new Date('2026-12-28T12:00:00+07:00');
 for(const [member,culture,gala] of [['member','1.100.000','1.300.000'],['non-member','1.150.000','1.350.000']]){
  for(const [id,price] of [['culture',culture],['gala',gala]]){
   const answer=calculateChatQuote({...base,member,deposit:0,earlyImpactor:false,items:[{id,quantity:1,unit:'person'}]},'vi',when)!;
   assert.ok(answer.includes(price));
  }
 }
 assert.ok(calculateChatQuote({...base,member:'member',deposit:0,earlyImpactorCount:0,items:[{id:'combo',quantity:20,unit:'person'}]},'vi',when)!.includes('37.000.000'));
});

test('group quotes share registration pricing and only deduct stated Early headcounts',()=>{
 const quote={...base,member:'member',deposit:0,earlyImpactor:false,earlyImpactorCount:0,items:[{id:'combo',quantity:20,unit:'person'}]};
 assert.ok(calculateChatQuote(quote,'vi',date)!.includes('37.000.000'));
 const mixed=calculateChatQuote({...quote,earlyImpactor:true,earlyImpactorCount:2},'vi',date)!;
 assert.ok(mixed.includes('35.502.000'));assert.ok(mixed.includes('1.398.000'));
 assert.ok(calculateChatQuote({...quote,earlyImpactor:true,earlyImpactorCount:2,deposit:1398000},'vi',date)!.includes('35.502.000'));
 assert.equal(calculateChatQuote({...quote,earlyImpactorCount:21},'vi',date),null);
});

test('group combo quotes follow the new-year cutoff in both languages',()=>{
 for(const [timestamp,ten,twenty] of [['2026-12-31T23:59:59.999+07:00',1950000,1850000],['2027-01-01T00:00:00+07:00',2100000,2000000]] as const){
  for(const language of ['vi','en'] as const)for(const member of ['member','non-member'] as const){
   for(const [quantity,unitPrice] of [[10,ten],[19,ten],[20,twenty],[21,twenty]]){
    const quote={...base,language,member,deposit:0,earlyImpactor:false,earlyImpactorCount:0,items:[{id:'combo',quantity,unit:'person'}]};
    const answer=calculateChatQuote(quote,language,new Date(timestamp))!;
    const expected=new Intl.NumberFormat('vi-VN').format(quantity*unitPrice);
    assert.ok(answer.includes(expected),`${timestamp} ${quantity} ${language}`);
   }
  }
 }
});
test('Early Impactor deducts 699k once per domestic order and never doubles a stated deposit',()=>{
 const quote={...base,member:'member',earlyImpactor:true,deposit:0,items:[{id:'combo',quantity:2,unit:'person'}]};
 assert.ok(calculateChatQuote(quote,'vi',date)!.includes('2.901.000'));
 const deposited=calculateChatQuote({...quote,deposit:699000},'vi',date)!;
 assert.ok(deposited.includes('2.901.000'));assert.match(deposited,/không trừ thêm/);
 assert.ok(calculateChatQuote({...quote,deposit:1000000},'vi',date)!.includes('2.600.000'));
 const free=calculateChatQuote({...quote,items:[{id:'jib',quantity:1,unit:'person'}]},'vi',date)!;
 assert.match(free,/Còn lại tạm tính\*\* \| \*\*0/);
 assert.equal(calculateChatQuote({...quote,earlyImpactor:'true'},'vi',date),null);
 const en=calculateChatQuote({...quote,currency:'USD',language:'en',items:[{id:'delegate',quantity:1,unit:'person'}]},'en',date)!;
 assert.ok(en.includes('$295'));assert.ok(!en.includes('−$699'));assert.match(en,/domestic registrations only/);
});
test('unknown membership asks first except for existing domestic Early Impactors',()=>{
 for(const currency of ['VND','USD'])for(const language of ['vi','en']){
  const answer=calculateChatQuote({...base,currency,language,earlyImpactor:currency==='USD'},'vi',date)!;
  assert.match(answer,/JCI Member.*Non-member/);
  assert.ok(!/[0-9|]/.test(answer));
  assert.ok(!answer.includes('Tạm tính'));assert.ok(!answer.includes('Subtotal'));
 }
});

test('domestic Early quotes infer membership and keep early prices after the cutoff',()=>{
 for(const member of ['unknown','member','non-member'])for(const language of ['vi','en']){
  const quote={...base,member,language,earlyImpactor:true,deposit:0,items:[{id:'combo',quantity:1,unit:'person'},{id:'culture',quantity:1,unit:'person'},{id:'gala',quantity:1,unit:'person'}]};
  for(const when of [date,new Date('2026-12-26T00:00:00+07:00')]){
   const answer=calculateChatQuote(quote,'vi',when)!;
   for(const amount of ['1.800.000','850.000','950.000','2.901.000'])assert.ok(answer.includes(amount));
   assert.ok(!answer.includes('JCI Member** or **Non-member'));
  }
 }
});
test('after membership confirmation the screenshot estimate deducts deposit and flags one-way fare',()=>{
 for(const [member,expected] of [['member','6.681.000'],['non-member','6.881.000']]){
  const answer=calculateChatQuote({...base,member},'vi',date)!;
  assert.ok(answer.includes(expected));assert.match(answer,/Xe một chiều/);assert.match(answer,/chưa phải tổng thanh toán cuối/);
  assert.ok(!answer.includes('250.000'));assert.match(answer,/chưa phải xác nhận BTC đã nhận tiền/);
 }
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
 const answer=calculateChatQuote({...base,currency:'USD',language:'en',member:'non-member',deposit:0,items:[{id:'delegate',quantity:2,unit:'person'},{id:'golf',quantity:1,unit:'person'}]},'vi',date)!;
 assert.ok(answer.includes('$710'));assert.match(answer,/Remaining estimate/);assert.ok(!answer.includes('VND'));
});
