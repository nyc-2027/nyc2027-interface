import { EARLY_IMPACTOR_CREDIT,addons,programPricing,currentTier,groupRegistrationOpen,money,programPrice,programTicketNames,type ProgramTicket } from './event';
import { internationalAddons,internationalGolfPriceUsd,internationalPackages,usd } from './international';
import { extraServices } from './resort-services';
import { upcomingTours } from './event-updates';

export const quoteItemIds=['combo','culture','gala','none',...addons.filter(a=>a.available!==false).map(a=>a.id),...extraServices.map(a=>a.id),...upcomingTours.map(tour=>tour.id),'delegate','experience','afterparty','bus_oneway','unknown'];
export const chatQuoteSchema={type:'object',properties:{groupSize:{type:'integer',minimum:1,maximum:1000},earlyImpactorCount:{type:'integer',minimum:0,maximum:1000},earlyImpactor:{type:'boolean'},currency:{type:'string',enum:['VND','USD']},member:{type:'string',enum:['member','non-member','unknown']},language:{type:'string',enum:['vi','en']},deposit:{type:'integer',minimum:0,maximum:10000000000},items:{type:'array',minItems:1,maxItems:32,items:{type:'object',properties:{earlyQuantity:{type:'integer',minimum:0,maximum:1000},id:{type:'string',enum:quoteItemIds},quantity:{type:'integer',minimum:1,maximum:1000},unit:{type:'string',enum:['person','room','villa']}},required:['id','quantity','unit'],additionalProperties:false}}},required:['currency','member','language','deposit','earlyImpactor','items'],additionalProperties:false};
type QuoteItem={id:string;quantity:number;earlyQuantity?:number;unit:'person'|'room'|'villa'};
type Quote={groupSize?:number;currency:'VND'|'USD';member:'member'|'non-member'|'unknown';language:'vi'|'en';deposit:number;earlyImpactor?:boolean;earlyImpactorCount?:number;items:QuoteItem[]};
export function calculateChatQuote(input:unknown,fallbackLocale:'vi'|'en',date=new Date()):string|null {
 if(!input||typeof input!=='object')return null;const q=input as Quote;
 if(!['VND','USD'].includes(q.currency)||!['member','non-member','unknown'].includes(q.member)||(q.language!==undefined&&!['vi','en'].includes(q.language))||!Number.isSafeInteger(q.deposit)||q.deposit<0||q.deposit>1e10||!Array.isArray(q.items)||!q.items.length||q.items.length>32)return null;
 const en=(q.language||fallbackLocale)==='en';const format=q.currency==='USD'?usd:money;
 if(q.earlyImpactor!==undefined&&typeof q.earlyImpactor!=='boolean')return null;
 if(q.earlyImpactorCount!==undefined&&(!Number.isInteger(q.earlyImpactorCount)||q.earlyImpactorCount<0||q.earlyImpactorCount>1000))return null;
 const tickets=['combo','culture','gala','none'];
 if(q.items.some(item=>!item||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>1000))return null;
 const ticketItems=q.items.filter(item=>tickets.includes(item.id));
 const paidItems=ticketItems.filter(item=>item.id!=='none');
 const ticketQuantity=ticketItems.reduce((sum,item)=>sum+item.quantity,0);
 const groupSize=q.groupSize??ticketQuantity;
 if(q.groupSize!==undefined&&(!Number.isInteger(q.groupSize)||q.groupSize<1||q.groupSize>1000||ticketItems.some(item=>item.quantity>q.groupSize!)||(ticketQuantity>0&&q.groupSize>ticketQuantity)))return null;
 if(ticketQuantity>1000)return null;
 if(q.items.some(item=>item.earlyQuantity!==undefined&&(!tickets.includes(item.id)||item.id==='none'||!Number.isInteger(item.earlyQuantity)||item.earlyQuantity<0||item.earlyQuantity>item.quantity)))return null;
 const allocated=paidItems.some(item=>item.earlyQuantity!==undefined);
 const allocatedCount=paidItems.reduce((sum,item)=>sum+(item.earlyQuantity??0),0);
 if(allocated&&q.earlyImpactorCount!==undefined&&allocatedCount!==q.earlyImpactorCount)return null;
 const early=q.currency==='VND'&&(q.earlyImpactor===true||!!q.earlyImpactorCount||allocatedCount>0);
 const earlyCount=q.earlyImpactorCount??(allocated?allocatedCount:early?1:0);
 const legacyEarly=early&&q.earlyImpactorCount===undefined&&!allocated;
 if(ticketQuantity>0&&earlyCount>groupSize)return null;
 if(q.currency==='VND'&&groupSize>1&&!groupRegistrationOpen(date))return en?'New group registration closed on 6 January 2027 (Vietnam time). You can register individually or contact the COC at **0941752949**. Existing orders retain their saved payment details.':'Đăng ký đoàn mới đã đóng từ 06/01/2027 (giờ Việt Nam). Bạn có thể đăng ký cá nhân hoặc liên hệ BTC **0941752949**. Đơn đã tạo vẫn dùng nội dung thanh toán đã lưu.';
 if(early&&!legacyEarly&&!allocated&&paidItems.length>1)return en?'How many Early Impactor guests have combo, Culture Night and Gala Night tickets? Please specify the split.':'Bạn cho biết số người Early Impactor đi combo, Culture Night lẻ và Gala Night lẻ để mình tính đúng giá nhé.';
 if(q.member==='unknown'&&!legacyEarly)return en?'Are you a **JCI Member** or **Non-member**? Please confirm so I can calculate the correct price.':'Bạn là **JCI Member** hay **Non-member**? Bạn xác nhận giúp mình để mình tính đúng giá nhé.';
 const earlyCredit=q.currency==='VND'&&earlyCount>0&&q.deposit===0;
 const credit=earlyCredit?EARLY_IMPACTOR_CREDIT*earlyCount:q.deposit;
 const members=[legacyEarly?'member':q.member] as ('member'|'non-member')[];
 const unknown=new Set<string>();const seen = new Set<string>();const lines:{label:string;prices:number[]}[]=[];
 for(const item of q.items){
  if(!item||!quoteItemIds.includes(item.id)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>1000||!['person','room','villa'].includes(item.unit))return null;
  if(seen.has(item.id))return null;seen.add(item.id);
  const upcoming = upcomingTours.find(tour => tour.id === item.id);
  if(upcoming){unknown.add(en ? upcoming.name.en + ' (price to be announced)' : upcoming.name.vi + ' (giá chưa công bố)');continue;}
  const hotel=['stay15','stay16'].includes(item.id);const villa=item.id.startsWith('villa');
  if(item.unit==='room'&&!hotel||item.unit==='villa'&&!villa)return null;
  let count=item.quantity;if(hotel&&item.unit==='room')count*=2;if(villa&&item.unit==='person')count=Math.ceil(count/8);
  const addon=addons.find(a=>a.id===item.id&&a.available!==false);const pack=internationalPackages.find(a=>a.id===item.id);const extra=internationalAddons.find(a=>a.id===item.id);const resort=extraServices.find(a=>a.id===item.id);
  if(resort && (item.unit!=='person' || item.quantity>(resort.max??1000)))return null;
  let label=(resort ? en ? resort.en : resort.name : undefined)||addon?.name||pack?.name||extra?.name||item.id;
  let prices:number[];
  if(q.currency==='VND'&&tickets.includes(item.id)){
   label=en?({combo:'Culture Night + Gala Night',culture:'Culture Night',gala:'Gala Night',none:'No program ticket'}[item.id as ProgramTicket]):programTicketNames[item.id as ProgramTicket];
   prices=members.map(member=>legacyEarly?programPrice('early',member,item.id as ProgramTicket)*count:programPricing(currentTier(date,item.id as ProgramTicket),member,item.id as ProgramTicket,count,groupSize>1?'group':'individual',allocated?(item.earlyQuantity??0):(q.earlyImpactorCount??0),date,groupSize).total);
  } else if(q.currency==='VND'&&resort){prices=members.map(()=>resort.price*count);}
  else if(q.currency==='VND'&&addon){prices=members.map(()=>addon.price*count);}
  else if(q.currency==='USD'&&(pack||extra||item.id==='golf')){prices=members.map(()=>(pack?.price??extra?.price??internationalGolfPriceUsd)*count);}
  else{unknown.add(item.id==='bus_oneway'?(en?'One-way transfer':'Xe một chiều'):(en?'Unpublished service price':'Dịch vụ chưa có giá công bố'));continue;}
  if(hotel&&item.unit==='room')label+=en?` (${item.quantity} room(s), ${count} people)`:` (${item.quantity} phòng, ${count} người)`;
  else label+=` × ${count}${villa?(en?' villa(s)':' căn'):''}`;
  lines.push({label,prices});
 }
 const tourContacts=upcomingTours.filter(tour=>q.items.some(item=>item.id===tour.id)).map(tour=>`[${en?'View tour information':'Xem thông tin tour'}](${tour.infoUrl}) · ${en?'Contact':'Liên hệ'}: ${tour.contact.name} · **${tour.contact.phone}**`);
 if(!lines.length){const message=en?`No published price is available for these services${unknown.size ? ': '+[...unknown].join(', ') : ''}.`:`Các dịch vụ này chưa có giá công bố${unknown.size ? ': '+[...unknown].join(', ') : ''}.`;return message+'\n\n'+(tourContacts.length?tourContacts.join('\n\n'):(en?'Please contact the COC at **0941752949**.':'Vui lòng liên hệ BTC **0941752949** để báo giá.'));}
 const totals=members.map((_,i)=>lines.reduce((sum,line)=>sum+line.prices[i],0));
 const header=en?'| Item | Amount |\n|---|---:|':'| Hạng mục | Thành tiền |\n|---|---:|';
 const rows=lines.map(line=>`| ${line.label} | ${format(line.prices[0])} |`);
 rows.push(`| **${en?'Subtotal':'Tạm tính'}** | **${format(totals[0])}** |`);
 if(credit){rows.push(`| ${earlyCredit?`Early Impactor (${earlyCount})`:en?'Deposit you stated':'Cọc bạn cung cấp'} | −${format(credit)} |`);}
 rows.push(`| **${en?'Remaining estimate':'Còn lại tạm tính'}** | **${format(Math.max(0,totals[0]-credit))}** |`);
 const notes=[...tourContacts];
 if(unknown.size)notes.push(en?`**Not included:** ${[...unknown].join(', ')} — price needs COC confirmation; the amount above is a subtotal, not the final balance.`:`**Chưa gồm:** ${[...unknown].join(', ')} — cần BTC xác nhận giá; số trên chưa phải tổng thanh toán cuối.`);
 if(q.items.some(item=>item.id.startsWith('villa')))notes.push(en?'Villa registration requires at least 8 delegates.':'Đăng ký Villa yêu cầu đoàn tối thiểu 8 người.');
 if(credit)notes.push(en?'The stated deposit or credit is an assumption for this estimate, not a payment confirmation. Early Impactor credit is per stated Early delegate; a stated deposit replaces that credit.':'Khoản cọc hoặc khấu trừ tính theo thông tin bạn cung cấp, chưa phải xác nhận BTC đã nhận tiền. Early Impactor khấu trừ theo số người đã nêu; khoản cọc cụ thể thay thế khoản này.');
 if(q.earlyImpactor&&q.deposit&&q.currency==='VND')notes.push(en?'Your stated deposit already includes the Early Impactor credit; it is not deducted again.':'Khoản cọc đã nêu được hiểu đã bao gồm Early Impactor; không trừ thêm lần nữa.');
 if(q.earlyImpactor&&q.currency==='USD')notes.push(en?'Early Impactor credit is 699,000 VND for domestic registrations only. Please contact the COC about international payment arrangements.':'Early Impactor chỉ khấu trừ 699.000đ cho đăng ký trong nước. Vui lòng liên hệ BTC về thanh toán gói quốc tế.');
 const link=en?'[Register](https://nyc2027.jci.vn/en/dang-ky)':'[Đăng ký](https://nyc2027.jci.vn/dang-ky)';
 return [en?'**NYC 2027 estimate at current prices**':'**Dự toán NYC 2027 theo giá hiện tại**',header,...rows,...notes,link].join('\n\n').replace(/\|\n\n\|/g,'|\n|');
}
