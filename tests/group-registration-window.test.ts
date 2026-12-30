import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { groupProgramPrice, groupRegistrationOpen } from '../src/lib/event';
import { buildRegistration } from '../src/lib/registration-server';
import { register } from '../src/lib/registration-client';
import { POST } from '../src/app/api/registrations/route';
import { calculateChatQuote } from '../src/lib/chat-quote';
import TravelModeSelector from '../src/components/travel-mode-selector';

const input={name:'Group Delegate',phone:'0901234567',email:'guest@example.invalid',member:'member',chapter:'JCI Hà Nội',travelMode:'group',quantity:20,addons:[],earlyImpactorCount:0};

test('single-night rates change exactly at Vietnam New Year across group thresholds',()=>{
 for(const [time,tenCulture,tenGala,twentyCulture,twentyGala] of [
  ['2026-12-31T16:59:59.999Z',900000,1050000,850000,1000000],
  ['2026-12-31T17:00:00.000Z',1000000,1100000,950000,1050000],
 ] as const){
  for(const quantity of [9,10,19,20,21]){
   const culture=quantity<10?null:quantity<20?tenCulture:twentyCulture;
   const gala=quantity<10?null:quantity<20?tenGala:twentyGala;
   assert.equal(groupProgramPrice('culture',quantity,new Date(time)),culture);
   assert.equal(groupProgramPrice('gala',quantity,new Date(time)),gala);
   if(quantity>=10)for(const member of ['member','non-member']){
    const booking=buildRegistration({...input,member,quantity,ticketCounts:{combo:0,culture:quantity,gala:0},total:1,pricingDate:'2026-12-31'},new Date(time));
    assert.equal(booking.order.total,quantity*culture!);
    assert.equal(new URL(booking.payment.qrUrl).searchParams.get('amount'),String(quantity*culture!));
   }
  }
 }
});

test('domestic group registration stays open throughout January 5 and closes at Vietnam midnight',()=>{
 const before=new Date('2027-01-05T16:59:59.999Z'),after=new Date('2027-01-05T17:00:00.000Z');
 assert.equal(groupRegistrationOpen(before),true);assert.equal(groupRegistrationOpen(after),false);
 assert.doesNotThrow(()=>buildRegistration(input,before));
 for(const change of [{},{quantity:1},{programTicket:'none'},{earlyImpactorCount:20},{ticketCounts:{combo:10,culture:5,gala:5}}])assert.throws(()=>buildRegistration({...input,...change},after),/GROUP_REGISTRATION_CLOSED/);
 assert.doesNotThrow(()=>buildRegistration({...input,travelMode:'individual'},after));
 assert.doesNotThrow(()=>buildRegistration({...input,currency:'USD',country:'Singapore',internationalPackageId:'delegate'},after));
});

test('closed group choice is disabled without disabling individual registration',()=>{
 const html=renderToStaticMarkup(createElement(TravelModeSelector,{value:'individual',onChange:()=>{},groupClosed:true}));
 assert.match(html,/<input(?=[^>]*value="group")(?=[^>]*disabled="")[^>]*>/);assert.ok(html.includes('06/01/2027'));
 assert.ok(!/<input(?=[^>]*value="individual")(?=[^>]*disabled)[^>]*>/.test(html));
});

test('API rejects expired group submissions without storage calls and client retains the error code',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date('2027-01-06T00:00:00+07:00')});
 t.mock.method(globalThis,'fetch',async()=>{throw new Error('No storage/provider calls expected');});
 const response=await POST(new Request('https://nyc2027.test/api/registrations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)}));
 assert.equal(response.status,403);assert.equal((await response.json()).code,'GROUP_REGISTRATION_CLOSED');
 const booking=buildRegistration(input,new Date('2027-01-05T23:59:59+07:00'));
 t.mock.method(globalThis,'fetch',async()=>Response.json({code:'GROUP_REGISTRATION_CLOSED',error:'Closed'},{status:403}));
 await assert.rejects(()=>register(booking.order),/GROUP_REGISTRATION_CLOSED/);
});

test('bot explains the deadline instead of offering new group registrations after closing',()=>{
 for(const language of ['vi','en'] as const){
  const reply=calculateChatQuote({currency:'VND',language,member:'member',deposit:0,earlyImpactor:false,items:[{id:'combo',quantity:20,unit:'person'}]},language,new Date('2027-01-06T00:00:00+07:00'))!;
  assert.ok(reply.includes(language==='vi'?'đã đóng':'closed'));assert.ok(!reply.includes('Subtotal'));assert.ok(!reply.includes('Tạm tính'));
 }
});
