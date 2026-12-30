import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRegistration} from '../src/lib/registration-server';
import {validateTicketCounts,validateEarlyTicketCounts,programPricing,currentTier,programPrice,programTicketLabel,type TicketCounts} from '../src/lib/event';
import {calculateChatQuote} from '../src/lib/chat-quote';
import {confirmationEmail} from '../src/lib/email-template';
import {registrationWorkbook,appendRegistration} from '../src/lib/admin-excel';
import {registrationSheetRow} from '../src/lib/sheets-data';
import type {AdminRegistration} from '../src/lib/admin-registrations';

const details={name:'Group Delegate',email:'group@example.invalid',phone:'0901234567',member:'member',chapter:'JCI Hà Nội',travelMode:'group',quantity:20,addons:[],earlyImpactorCount:0};
const counts:TicketCounts={combo:10,culture:5,gala:5};
const dates=[new Date('2026-12-31T23:59:59.999+07:00'),new Date('2027-01-01T00:00:00+07:00')];

test('mixed ticket quantities are integer, bounded, and Early allocations stay inside each type',()=>{
 assert.deepEqual(validateTicketCounts(counts,20),counts);
 for(const bad of [null,[],{combo:-1},{combo:1.5},{combo:'10'},{combo:null},{combo:21},{combo:15,culture:10},{combo:10,none:10}])assert.throws(()=>validateTicketCounts(bad,20));
 assert.throws(()=>validateEarlyTicketCounts({combo:11},counts));
 assert.deepEqual(validateEarlyTicketCounts({combo:2,culture:1,gala:1},counts),{combo:2,culture:1,gala:1});
});

test('mixed groups use total headcount for every line and match QR totals across the date cutoff',()=>{
 for(const member of ['member','non-member'])for(const [index,date] of dates.entries()){
  const booking=buildRegistration({...details,member,ticketCounts:counts,total:1,programTicket:'none'},date);
  assert.equal(booking.order.total,[27750000,30000000][index]);
  assert.equal(booking.payment.amount,booking.order.total);
  assert.equal(new URL(booking.payment.qrUrl).searchParams.get('amount'),String(booking.order.total));
  assert.deepEqual(booking.order.ticketCounts,counts);
  const ten=buildRegistration({...details,member,quantity:10,ticketCounts:{combo:4,culture:3,gala:3}},date);
  assert.equal(ten.order.total,[13650000,14700000][index]);
 }
});

test('single-night group rates use 9/10/19/20 boundaries in both periods and member categories',()=>{
 for(const [index,date] of dates.entries())for(const member of ['member','non-member'] as const)for(const quantity of [9,10,19,20,21])for(const ticket of ['culture','gala'] as const){
  const rate=quantity<10?programPrice(currentTier(date),member,ticket):ticket==='culture'?(quantity>=20?[850000,950000][index]:[900000,1000000][index]):(quantity>=20?[1000000,1050000][index]:[1050000,1100000][index]);
  assert.equal(programPricing(currentTier(date),member,ticket,quantity,'group',0,date).total,quantity*rate);
  assert.equal(programPricing(currentTier(date),member,ticket,quantity,'individual',0,date).total,quantity*programPrice(currentTier(date),member,ticket));
 }
});

test('mixed Early guests receive their own ticket price and deposit credit once',()=>{
 for(const [index,date] of dates.entries()){
  const booking=buildRegistration({...details,ticketCounts:counts,earlyImpactorCount:4,earlyTicketCounts:{combo:2,culture:1,gala:1}},date);
  assert.equal(booking.order.total,[24804000,26604000][index]);
  assert.equal(booking.order.earlyImpactorCount,4);
  assert.deepEqual(booking.order.earlyTicketCounts,{combo:2,culture:1,gala:1});
 }
 const services=buildRegistration({...details,ticketCounts:counts,earlyImpactorCount:4,earlyTicketCounts:{combo:2,culture:1,gala:1},addons:['bus','stay15'],serviceCounts:{stay15:10},extraServices:{'kart-double':1}},dates[0]);
 assert.equal(services.order.total,43404000);
});

test('mixed payloads cannot invent heads, over-allocate Early guests, or affect international registration',()=>{
 for(const change of [{ticketCounts:{combo:10,culture:5,gala:4}},{ticketCounts:{combo:10,culture:5,gala:6}},{ticketCounts:counts,earlyImpactorCount:2},{ticketCounts:counts,earlyImpactorCount:1,earlyTicketCounts:{combo:2}},{ticketCounts:counts,earlyImpactorCount:6,earlyTicketCounts:{culture:6}},{earlyTicketCounts:{combo:1}},{ticketCounts:counts,travelMode:'individual'},{ticketCounts:counts,currency:'USD',country:'Singapore',internationalPackageId:'delegate'}])assert.throws(()=>buildRegistration({...details,...change},dates[0]));
 const services=buildRegistration({...details,ticketCounts:{combo:0,culture:0,gala:0},earlyImpactorCount:2,addons:['bus']},dates[0]);
 assert.equal(services.order.total,8602000);assert.equal(services.order.programTicket,'none');
});

test('admin Excel, Sheets and confirmation emails retain all ticket counts',()=>{
 const booking=buildRegistration({...details,ticketCounts:counts},dates[0]);
 const row:AdminRegistration={id:booking.order.id,created_at:booking.order.createdAt,reported_at:null,receipt_path:null,status:'pending',order_data:booking.order,payment_data:booking.payment};
 const label=programTicketLabel(booking.order);
 for(const text of ['Combo Culture Night + Gala Night × 10','Culture Night · 15/01 × 5','Gala Night · 16/01 × 5'])assert.ok(label.includes(text));
 const {sheet}=registrationWorkbook();appendRegistration(sheet,row);
 assert.equal(sheet.getRow(2).getCell('combo').value,label);
 assert.equal(registrationSheetRow(row)[9],label);
 const email=confirmationEmail(booking,'registered');assert.ok(email.text.includes(label));
});

test('bot quotes mixed groups using total headcount and allocates Early credit only once',()=>{
 const quote={currency:'VND',language:'vi',member:'member',deposit:0,earlyImpactor:false,earlyImpactorCount:0,items:[{id:'combo',quantity:10,unit:'person'},{id:'culture',quantity:5,unit:'person'},{id:'gala',quantity:5,unit:'person'}]};
 for(const [index,date] of dates.entries()){
  assert.ok(calculateChatQuote(quote,'vi',date)!.includes(['27.750.000','30.000.000'][index]));
  const early={...quote,earlyImpactor:true,earlyImpactorCount:4,items:quote.items.map((item,i)=>({...item,earlyQuantity:[2,1,1][i]}))};
  assert.ok(calculateChatQuote(early,'vi',date)!.includes(['24.804.000','26.604.000'][index]));
  assert.ok(calculateChatQuote({...quote,earlyImpactor:true,earlyImpactorCount:2},'vi',date)!.includes('số người Early Impactor'));
 }
 const repeatedGuests={...quote,groupSize:10,items:[{id:'culture',quantity:10,unit:'person'},{id:'gala',quantity:10,unit:'person'}]};
 assert.ok(calculateChatQuote(repeatedGuests,'vi',dates[0])!.includes('19.500.000'));
 assert.equal(calculateChatQuote({...quote,groupSize:9},'vi',dates[0]),null);
});
