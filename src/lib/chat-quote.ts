import { addons,currentTier,money,programPrice,programTicketNames,type ProgramTicket } from './event';
import { internationalAddons,internationalGolfPriceUsd,internationalPackages,usd } from './international';

export const quoteItemIds=['combo','culture','gala','none',...addons.filter(a=>a.available!==false).map(a=>a.id),'delegate','experience','afterparty','bus_oneway','unknown'];
export const chatQuoteSchema={type:'object',properties:{currency:{type:'string',enum:['VND','USD']},member:{type:'string',enum:['member','non-member','unknown']},language:{type:'string',enum:['vi','en']},deposit:{type:'integer',minimum:0,maximum:10000000000},items:{type:'array',minItems:1,maxItems:12,items:{type:'object',properties:{id:{type:'string',enum:quoteItemIds},quantity:{type:'integer',minimum:1,maximum:1000},unit:{type:'string',enum:['person','room','villa']}},required:['id','quantity','unit'],additionalProperties:false}}},required:['currency','member','language','deposit','items'],additionalProperties:false};
type QuoteItem={id:string;quantity:number;unit:'person'|'room'|'villa'};
type Quote={currency:'VND'|'USD';member:'member'|'non-member'|'unknown';language:'vi'|'en';deposit:number;items:QuoteItem[]};
export function calculateChatQuote(input:unknown,fallbackLocale:'vi'|'en',date=new Date()):string|null {
 if(!input||typeof input!=='object')return null;const q=input as Quote;
 if(!['VND','USD'].includes(q.currency)||!['member','non-member','unknown'].includes(q.member)||(q.language!==undefined&&!['vi','en'].includes(q.language))||!Number.isSafeInteger(q.deposit)||q.deposit<0||q.deposit>1e10||!Array.isArray(q.items)||!q.items.length||q.items.length>12)return null;
 const en=(q.language||fallbackLocale)==='en';const format=q.currency==='USD'?usd:money;
 const tickets=['combo','culture','gala','none'];const members=q.currency==='VND'&&q.member==='unknown'?['member','non-member'] as const:[q.member==='non-member'?'non-member':'member'] as const;
 const unknown=new Set<string>();const lines:{label:string;prices:number[]}[]=[];
 for(const item of q.items){
  if(!item||!quoteItemIds.includes(item.id)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>1000||!['person','room','villa'].includes(item.unit))return null;
  const hotel=['stay15','stay16'].includes(item.id);const villa=item.id.startsWith('villa');
  if(item.unit==='room'&&!hotel||item.unit==='villa'&&!villa)return null;
  let count=item.quantity;if(hotel&&item.unit==='room')count*=2;if(villa&&item.unit==='person')count=Math.ceil(count/8);
  const addon=addons.find(a=>a.id===item.id&&a.available!==false);const pack=internationalPackages.find(a=>a.id===item.id);const extra=internationalAddons.find(a=>a.id===item.id);
  let label=addon?.name||pack?.name||extra?.name||item.id;
  let prices:number[];
  if(q.currency==='VND'&&tickets.includes(item.id)){
   label=en?({combo:'Culture Night + Gala Night',culture:'Culture Night',gala:'Gala Night',none:'No program ticket'}[item.id as ProgramTicket]):programTicketNames[item.id as ProgramTicket];
   prices=members.map(member=>programPrice(currentTier(date,item.id as ProgramTicket),member,item.id as ProgramTicket)*count);
  } else if(q.currency==='VND'&&addon){prices=members.map(()=>addon.price*count);}
  else if(q.currency==='USD'&&(pack||extra||item.id==='golf')){prices=members.map(()=>(pack?.price??extra?.price??internationalGolfPriceUsd)*count);}
  else{unknown.add(item.id==='bus_oneway'?(en?'One-way transfer':'Xe một chiều'):(en?'Unpublished service price':'Dịch vụ chưa có giá công bố'));continue;}
  if(hotel&&item.unit==='room')label+=en?` (${item.quantity} room(s), ${count} people)`:` (${item.quantity} phòng, ${count} người)`;
  else label+=` × ${count}${villa?(en?' villa(s)':' căn'):''}`;
  lines.push({label,prices});
 }
 if(!lines.length)return en?'No published price is available for these services. Please contact the COC at **0941752949**.':'Các dịch vụ này chưa có giá công bố. Vui lòng liên hệ BTC **0941752949** để báo giá.';
 const two=members.length===2&&lines.some(line=>line.prices[0]!==line.prices[1]);
 const totals=members.map((_,i)=>lines.reduce((sum,line)=>sum+line.prices[i],0));
 const header=two?`| ${en?'Item':'Hạng mục'} | Member | Non-member |\n|---|---:|---:|`:en?'| Item | Amount |\n|---|---:|':'| Hạng mục | Thành tiền |\n|---|---:|';
 const rows=lines.map(line=>`| ${line.label} | ${format(line.prices[0])} |${two?` ${format(line.prices[1])} |`:''}`);
 rows.push(`| **${en?'Subtotal':'Tạm tính'}** | **${format(totals[0])}** |${two?` **${format(totals[1])}** |`:''}`);
 if(q.deposit){rows.push(`| ${en?'Deposit you stated':'Cọc bạn cung cấp'} | −${format(q.deposit)} |${two?` −${format(q.deposit)} |`:''}`);}
 rows.push(`| **${en?'Remaining estimate':'Còn lại tạm tính'}** | **${format(Math.max(0,totals[0]-q.deposit))}** |${two?` **${format(Math.max(0,totals[1]-q.deposit))}** |`:''}`);
 const notes=[];
 if(unknown.size)notes.push(en?`**Not included:** ${[...unknown].join(', ')} — price needs COC confirmation; the amount above is a subtotal, not the final balance.`:`**Chưa gồm:** ${[...unknown].join(', ')} — cần BTC xác nhận giá; số trên chưa phải tổng thanh toán cuối.`);
 if(two)notes.push(en?'Please confirm whether you are a JCI Member.':'Bạn xác nhận giúp mình là JCI Member hay Non-member nhé.');
 if(q.items.some(item=>item.id.startsWith('villa')))notes.push(en?'Villa registration requires at least 8 delegates.':'Đăng ký Villa yêu cầu đoàn tối thiểu 8 người.');
 if(q.deposit)notes.push(en?'The stated deposit is an assumption for this estimate, not a payment confirmation.':'Khoản cọc tính theo thông tin bạn cung cấp, chưa phải xác nhận BTC đã nhận tiền.');
 const link=en?'[Register](https://nyc2027.jci.vn/en/dang-ky)':'[Đăng ký](https://nyc2027.jci.vn/dang-ky)';
 return [en?'**NYC 2027 estimate at current prices**':'**Dự toán NYC 2027 theo giá hiện tại**',header,...rows,...notes,link].join('\n\n').replace(/\|\n\n\|/g,'|\n|');
}
