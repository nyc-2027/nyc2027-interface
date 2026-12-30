import { extraTotal, type ExtraQuantities } from './resort-services';
export const money = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);
export type MemberType = 'member' | 'non-member';
export type Tier = 'early' | 'priority' | 'impactor';
export const tierNames = { early: 'Early Impactor', priority: 'Priority Impactor', impactor: 'Impactor' };
export type TravelMode = 'group' | 'individual';
export type ProgramTicket = 'combo' | 'culture' | 'gala' | 'none';
export const paidProgramTickets = ['combo','culture','gala'] as const;
export type PaidProgramTicket = typeof paidProgramTickets[number];
export type TicketCounts = Record<PaidProgramTicket,number>;
export function emptyTicketCounts():TicketCounts { return {combo:0,culture:0,gala:0}; }
export function ticketCountTotal(counts:TicketCounts) { return paidProgramTickets.reduce((sum,ticket)=>sum+counts[ticket],0); }
export function validateTicketCounts(value:unknown,quantity:number):TicketCounts {
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!(paidProgramTickets as readonly string[]).includes(key)))throw new Error('Invalid ticket counts');
  const input=value as Record<string,unknown>;
  const counts=emptyTicketCounts();
  for(const ticket of paidProgramTickets){
    const count=input[ticket]===undefined?0:input[ticket];
    if(!Number.isInteger(count)||Number(count)<0||Number(count)>quantity)throw new Error('Invalid ticket counts');
    counts[ticket]=Number(count);
  }
  if(ticketCountTotal(counts)>quantity)throw new Error('Ticket counts exceed group size');
  return counts;
}
export function validateEarlyTicketCounts(value:unknown,counts:TicketCounts):TicketCounts {
  const early=value===undefined?emptyTicketCounts():validateTicketCounts(value,ticketCountTotal(counts));
  if(paidProgramTickets.some(ticket=>early[ticket]>counts[ticket]))throw new Error('Early ticket counts exceed ticket quantities');
  return early;
}
export const programTicketNames = { none: 'Không tham gia Culture Night / Gala Night', combo: 'Combo Culture Night + Gala Night', culture: 'Culture Night · 15/01', gala: 'Gala Night · 16/01' };
export function programPrice(tier: Tier, member: MemberType, ticket: ProgramTicket = 'combo') {
  if (ticket === 'none') return 0;
  if (ticket === 'combo') return comboPrice(tier, member);
  if (tier === 'early') return ticket === 'culture' ? 850000 : 950000;
  if (tier === 'impactor') return (ticket === 'culture' ? 1100000 : 1300000) + (member === 'non-member' ? 50000 : 0);
  return (ticket === 'culture' ? 950000 : 1000000) + (member === 'non-member' ? 50000 : 0);
}
export function programTicketSummary(order:Pick<Order,'programTicket'|'ticketCounts'|'quantity'>) {
  if(!order.ticketCounts)return programTicketNames[order.programTicket||'combo'];
  const labels=paidProgramTickets.filter(ticket=>order.ticketCounts![ticket]>0).map(ticket=>`${programTicketNames[ticket]} × ${order.ticketCounts![ticket]}`);
  const noTicket=Math.max(0,(order.quantity??ticketCountTotal(order.ticketCounts))-ticketCountTotal(order.ticketCounts));
  if(noTicket)labels.push(`${programTicketNames.none} × ${noTicket}`);
  return labels.join('; ')||programTicketNames.none;
}
export function programTicketLabel(order: Pick<Order, 'programTicket' | 'internationalPackageId' | 'tier' | 'ticketCounts' | 'quantity'>) {
  return order.internationalPackageId ? `${order.internationalPackageId === 'delegate' ? 'Delegate' : 'Experience'} Package` : `${programTicketSummary(order)} · ${tierNames[order.tier]}`;
}
export function servicesForMode(mode: TravelMode, selected: string[]) {
  const allowed = addonsForMode(mode).map(a => a.id);
  return [...new Set(selected.filter(id => allowed.includes(id)))];
}
export type Addon = { id: string; name: string; detail: string; price: number; category: 'transport' | 'stay' | 'experience'; day?: '15' | '16' | '17'; available?: boolean };
export const addons: Addon[] = [
  { id: 'bus', name: 'Xe khứ hồi', detail: 'Hà Nội – Ninh Bình – Hà Nội', price: 500000, category: 'transport' },
  { id: 'stay15', day: '15', name: 'Wyndham · Đêm 15/01', detail: '820.000đ/người · Phòng 2 người · Bao gồm ăn sáng', price: 820000, category: 'stay' },
  { id: 'stay16', day: '16', name: 'Wyndham · Đêm 16/01', detail: '920.000đ/người · Phòng 2 người · Bao gồm ăn sáng', price: 920000, category: 'stay' },
  { id: 'villa15', day: '15', name: 'Villa · Đêm 15/01', detail: '7.200.000đ/căn · 8 người · Bao gồm ăn sáng, bể bơi, phòng bếp, phòng sinh hoạt chung/phòng khách, khuôn viên vườn trước – sau', price: 7200000, category: 'stay' },
  { id: 'villa16', day: '16', name: 'Villa · Đêm 16/01', detail: '8.200.000đ/căn · 8 người · Bao gồm ăn sáng, bể bơi, phòng bếp, phòng sinh hoạt chung/phòng khách, khuôn viên vườn trước – sau', price: 8200000, category: 'stay' },
  { id: 'tour15', day: '15', name: 'Tour Bái Đính – Tràng An · 15/01', detail: '13:00–17:00 · 700.000đ/người · Bao gồm phương tiện di chuyển, vé tham quan & trải nghiệm, bữa trưa đặc sản Ninh Bình', price: 700000, category: 'experience' },
  { id: 'tour16', day: '16', name: 'Tour Cúc Phương · Sáng 16/01', detail: '08:30 · Vườn quốc gia Cúc Phương · 450.000đ/người · Bao gồm phương tiện di chuyển, vé tham quan & trải nghiệm, bữa trưa đặc sản Ninh Bình', price: 450000, category: 'experience' },
  { id: 'tour17', day: '17', name: 'Tour · Sáng 17/01', detail: '08:00–12:00 · Bái Đính – Tràng An', price: 700000, category: 'experience', available: false },
  { id: 'mineral', name: 'Tắm khoáng nóng', detail: '07:00–19:00 · Người lớn 200.000đ/người · Trẻ sơ sinh không được xuống bể', price: 200000, category: 'experience' },
  { id: 'pickleball', day: '17', name: 'Giải Pickleball giao hữu', detail: '08:00 ngày 17/01 · 500.000đ/người', price: 500000, category: 'experience' },
  { id: 'jib', day: '17', name: 'Launching JIB & Global Citizens Awards', detail: '08:00–12:00 ngày 17/01 · Wyndham Grand Vedana · Miễn phí', price: 0, category: 'experience' },
  { id: 'ga01', day: '15', name: 'JCI Vietnam General Assembly 01', detail: 'Chiều 15/01 · Miễn phí', price: 0, category: 'experience' },
  { id: 'thanglong', day: '16', name: 'Inauguration Ceremony JCI Thanglong', detail: 'Từ 22:00 ngày 16/01 · Miễn phí', price: 0, category: 'experience' },
  { id: 'awards', day: '16', name: 'JCI Vietnam Awards', detail: 'Chiều 16/01 · Miễn phí', price: 0, category: 'experience' },
  { id: 'golf', day: '15', name: 'Impactor Golf Cup', detail: '12:00 ngày 15/01 · Tràng An Golf & Resort · 3.000.000đ/người', price: 3000000, category: 'experience' },
];
export function addonsForMode(mode: TravelMode) { return addons.filter(a => a.available !== false && (mode === 'group' || !['villa15', 'villa16'].includes(a.id))); }
export function serviceQuantity(id: string, quantity: number) { return id.startsWith('villa') ? Math.ceil(quantity / 8) : quantity; }
export function orderServiceQuantity(order: Pick<Order, 'quantity' | 'serviceCounts'>, id: string) { return order.serviceCounts?.[id] ?? serviceQuantity(id, order.quantity ?? 1); }
export function comboPrice(tier: Tier, member: MemberType) {
  if (tier === 'early') return 1800000;
  return (tier === 'priority' ? 1950000 : 2200000) + (member === 'non-member' ? 100000 : 0);
}
export const EARLY_IMPACTOR_CREDIT = 699000;
export const GROUP_COMBO_PROMOTION_CUTOFF = '2027-01-01T00:00:00+07:00';
export const GROUP_COMBO_PROMOTIONS = [
  { label:'Đến hết 31/12/2026', offers:[{minimum:10,price:1950000},{minimum:20,price:1850000}] },
  { label:'Từ 01/01/2027', offers:[{minimum:10,price:2100000},{minimum:20,price:2000000}] },
] as const;
export function groupComboOffers(date = new Date()) {
  return GROUP_COMBO_PROMOTIONS[date.getTime()<Date.parse(GROUP_COMBO_PROMOTION_CUTOFF)?0:1].offers;
}
export function groupComboPrice(quantity: number, date = new Date()): number|null {
  const offers=groupComboOffers(date);
  return quantity>=offers[1].minimum?offers[1].price:quantity>=offers[0].minimum?offers[0].price:null;
}
export const GROUP_SINGLE_NIGHT_OFFERS = [
  {minimum:10,culture:900000,gala:1050000},
  {minimum:20,culture:850000,gala:1000000},
] as const;
export const GROUP_SINGLE_NIGHT_PROMOTIONS = [
  {label:'Đến hết 31/12/2026',offers:GROUP_SINGLE_NIGHT_OFFERS},
  {label:'Từ 01/01/2027',offers:[{minimum:10,culture:1000000,gala:1100000},{minimum:20,culture:950000,gala:1050000}]},
] as const;
export function groupSingleNightOffers(date=new Date()) {
  return GROUP_SINGLE_NIGHT_PROMOTIONS[date.getTime()<Date.parse(GROUP_COMBO_PROMOTION_CUTOFF)?0:1].offers;
}
export const GROUP_REGISTRATION_CLOSE_AT = '2027-01-06T00:00:00+07:00';
export const GROUP_REGISTRATION_CLOSED_MESSAGE = 'Đăng ký đoàn đã đóng từ 06/01/2027 (giờ Việt Nam). Bạn có thể đăng ký cá nhân hoặc liên hệ BTC 0941752949.';
export function groupRegistrationOpen(date=new Date()) { return date.getTime()<Date.parse(GROUP_REGISTRATION_CLOSE_AT); }
export function groupProgramPrice(ticket:ProgramTicket,groupSize:number,date=new Date()):number|null {
  if(ticket==='combo')return groupComboPrice(groupSize,date);
  if(ticket==='none')return null;
  const offers=groupSingleNightOffers(date);
  const offer=groupSize>=20?offers[1]:groupSize>=10?offers[0]:null;
  return offer?.[ticket]??null;
}
export function programPricing(tier: Tier, member: MemberType, ticket: ProgramTicket, quantity: number, mode: TravelMode, earlyCount: number, date = new Date(), groupSize=quantity) {
  const count = Math.min(quantity, Math.max(0, earlyCount));
  const offer = mode === 'group' ? groupProgramPrice(ticket,groupSize,date) : null;
  const regularPrice = offer ?? programPrice(tier, member, ticket);
  const parts = [
    { early: true, quantity: count, price: programPrice('early', member, ticket) },
    { early: false, quantity: quantity - count, price: regularPrice },
  ].filter(part => part.quantity > 0);
  return { parts, total: parts.reduce((sum, part) => sum + part.price * part.quantity, 0) };
}
export function mixedProgramPricing(tier:Tier,member:MemberType,counts:TicketCounts,mode:TravelMode,earlyCounts:TicketCounts=emptyTicketCounts(),date=new Date(),groupSize=ticketCountTotal(counts)) {
  const rows=paidProgramTickets.map(ticket=>({ticket,quantity:counts[ticket],...programPricing(tier,member,ticket,counts[ticket],mode,earlyCounts[ticket],date,groupSize)}));
  return {rows,total:rows.reduce((sum,row)=>sum+row.total,0)};
}
export function orderEarlyCount(order: Pick<Order, 'earlyImpactor' | 'earlyImpactorCount'>) {
  return order.earlyImpactorCount ?? (order.earlyImpactor ? 1 : 0);
}
export function orderEarlyCredit(order: Pick<Order, 'earlyImpactor' | 'earlyImpactorCount'>) { return orderEarlyCount(order) * EARLY_IMPACTOR_CREDIT; }
export function calculateTotal(tier: Tier, member: MemberType, selected: string[], quantity = 1, ticket: ProgramTicket = 'combo', earlyImpactor = false, earlyCount?: number, mode: TravelMode = 'individual', extraServices: ExtraQuantities = {}, serviceCounts: ExtraQuantities = {}, date = new Date(),ticketCounts?:TicketCounts,earlyTicketCounts?:TicketCounts) {
  const early = earlyImpactor || tier === 'early';
  const tickets = ticketCounts?mixedProgramPricing(tier,member,ticketCounts,mode,earlyTicketCounts,date,quantity).total:programPricing(tier,member,ticket,quantity,mode,earlyCount??(early?quantity:0),date).total;
  const credit = (earlyCount ?? (early ? 1 : 0)) * EARLY_IMPACTOR_CREDIT;
  return Math.max(0, tickets + addons.filter(a => a.available !== false && selected.includes(a.id)).reduce((sum, a) => sum + a.price * (serviceCounts[a.id] ?? serviceQuantity(a.id, quantity)), 0) + extraTotal(extraServices) - credit);
}
export function currentTier(date = new Date(), _ticket: ProgramTicket = 'combo'): Tier {
  const cutoff = '2026-12-26T00:00:00+07:00';
  return date.getTime() < Date.parse(cutoff) ? 'priority' : 'impactor';
}
export type Order = {
  ticketCounts?: TicketCounts;
  earlyTicketCounts?: TicketCounts;
  extraServices?: ExtraQuantities;
  serviceCounts?: ExtraQuantities;
  transfers?: string[];
  earlyImpactor?: boolean;
  earlyImpactorCount?: number;
  programTicket?: ProgramTicket;
  handicap?: string;
  quantity?: number;
  currency?: 'VND' | 'USD';
  internationalPackageId?: 'delegate' | 'experience';
  country?: string;
  travelMode?: TravelMode;
  id: string; name: string; email: string; phone: string; chapter: string; note: string;
  tier: Tier; member: MemberType; addons: string[]; total: number; createdAt: string;
  status: 'pending' | 'reported' | 'confirmed';
};
export const ORDER_KEY = 'nyc2027-demo-orders-v1';
export function orderMoney(order: Pick<Order, 'currency' | 'total'>) {
  return order.currency === 'USD'
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(order.total) + ' USD'
    : money(order.total);
}
export function confirmedRevenue(orders: Order[]) {
  const confirmed = orders.filter(order => order.status === 'confirmed');
  const vnd = confirmed.filter(order => order.currency !== 'USD').reduce((sum, order) => sum + order.total, 0);
  const usd = confirmed.filter(order => order.currency === 'USD').reduce((sum, order) => sum + order.total, 0);
  return usd ? `${money(vnd)} · ${orderMoney({ currency: 'USD', total: usd })}` : money(vnd);
}
export function readOrders(): Order[] {
  try { const data: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]'); return Array.isArray(data) ? data.filter((o): o is Order => !!o && typeof o === 'object' && typeof o.id === 'string' && typeof o.total === 'number' && ['pending', 'reported', 'confirmed'].includes(o.status)) : []; } catch { return []; }
}
export function saveOrder(order: Order) {
  const orders = readOrders();
  localStorage.setItem(ORDER_KEY, JSON.stringify([order, ...orders.filter(o => o.id !== order.id)]));
}
