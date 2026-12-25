export type ExtraQuantities = Record<string, number>;
type Group = 'stay15' | 'stay16' | 'tour15' | 'tour16' | 'resort';
export type ExtraService = { id: string; group: Group; name: string; en: string; price: number; unit: string; unitEn: string; max?: number };
export const extraServices: ExtraService[] = [
  ...(['15', '16'] as const).flatMap(day => [
    { id: `room-child${day}`, group: `stay${day}` as Group, name: `Phụ thu phòng & buffet · 6–11 tuổi · Đêm ${day}/01`, en: `Room & buffet supplement · ages 6–11 · ${day} Jan`, price: 400000, unit: 'trẻ/đêm', unitEn: 'child/night' },
    { id: `room-extra${day}`, group: `stay${day}` as Group, name: `Phụ thu người ở thêm · từ 12 tuổi · Đêm ${day}/01`, en: `Extra guest supplement · ages 12+ · ${day} Jan`, price: 600000, unit: 'người/đêm', unitEn: 'guest/night' },
    { id: `tour-infant${day}`, group: `tour${day}` as Group, name: `Tour ${day}/01 · Trẻ 0–4 tuổi (miễn phí)`, en: `Tour ${day} Jan · Children aged 0–4 (free)`, price: 0, unit: 'trẻ', unitEn: 'child' },
    { id: `tour-child${day}`, group: `tour${day}` as Group, name: `Tour ${day}/01 · Trẻ 5–8 tuổi (75%)`, en: `Tour ${day} Jan · Ages 5–8 (75%)`, price: (day === '15' ? 700000 : 450000) * .75, unit: 'trẻ', unitEn: 'child' },
    { id: `tour-older${day}`, group: `tour${day}` as Group, name: `Tour ${day}/01 · Trẻ từ 9 tuổi (100%)`, en: `Tour ${day} Jan · Children aged 9+ (100%)`, price: day === '15' ? 700000 : 450000, unit: 'trẻ', unitEn: 'child' },
  ]),
  { id: 'mineral-adult', group: 'resort', name: 'Tắm khoáng · Người lớn', en: 'Mineral bathing · Adult', price: 200000, unit: 'người', unitEn: 'person' },
  { id: 'mineral-child', group: 'resort', name: 'Tắm khoáng · Trẻ cao 90 cm–1,3 m', en: 'Mineral bathing · Child 90 cm–1.3 m tall', price: 150000, unit: 'trẻ', unitEn: 'child' },
  { id: 'bicycle', group: 'resort', name: 'Xe đạp · Thêm 30 phút sau 30 phút miễn phí', en: 'Bicycle · Extra 30 minutes after the free first 30 minutes', price: 50000, unit: 'suất 30 phút/xe', unitEn: '30-minute block/bicycle' },
  { id: 'kart-single', group: 'resort', name: 'Go-Kart xe đơn · 30 phút', en: 'Single Go-Kart · 30 minutes', price: 300000, unit: 'lượt xe', unitEn: 'ride' },
  { id: 'kart-double', group: 'resort', name: 'Go-Kart xe đôi · 40 phút', en: 'Double Go-Kart · 40 minutes', price: 400000, unit: 'lượt xe', unitEn: 'ride' },
];

export function extraAvailable(item: ExtraService, addons: string[], international = false) {
  if (item.group === 'resort') return true;
  if (item.group.startsWith('stay')) return international || addons.includes(item.group) || addons.includes(item.group.replace('stay', 'villa'));
  return (international && item.group === 'tour15') || (!international && addons.includes(item.group));
}
export function activeExtras(quantities: ExtraQuantities, addons: string[], international = false): ExtraQuantities {
  return Object.fromEntries(extraServices.filter(item => quantities[item.id] > 0 && extraAvailable(item, addons, international)).map(item => [item.id, quantities[item.id]]));
}
export function extraLines(quantities: ExtraQuantities = {}, en = false) {
  return extraServices.filter(item => quantities[item.id] > 0).map(item => ({ id: item.id, name: en ? item.en : item.name, price: item.price, quantity: quantities[item.id], unit: en ? item.unitEn : item.unit, total: item.price * quantities[item.id] }));
}
export function extraTotal(quantities: ExtraQuantities = {}) { return extraLines(quantities).reduce((sum, line) => sum + line.total, 0); }
export function extraDescriptions(quantities: ExtraQuantities = {}, en = false) {
  const money = (value: number) => new Intl.NumberFormat(en ? 'en-US' : 'vi-VN').format(value) + (en ? ' VND' : 'đ');
  return extraLines(quantities, en).map(line => `${line.name}: ${line.quantity} ${line.unit} × ${money(line.price)} = ${money(line.total)}`);
}
export function validateExtras(input: unknown, addons: string[], international = false): ExtraQuantities {
  if (input === undefined) return {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid extra services');
  const result: ExtraQuantities = {};
  for (const [id, count] of Object.entries(input)) {
    const item = extraServices.find(item => item.id === id);
    if (!item || typeof count !== 'number' || !Number.isInteger(count) || count < 0 || count > (item.max ?? 1000)) throw new Error('Invalid extra service quantity');
    if (count === 0) continue;
    if (!extraAvailable(item, addons, international)) throw new Error('Extra service requires its accommodation or tour');
    if (addons.includes('mineral') && id.startsWith('mineral-')) throw new Error('Choose mineral bathing quantities once');
    result[id] = count;
  }
  return result;
}
export const countedServices = ['stay15', 'stay16', 'villa15', 'villa16', 'tour15', 'tour16'] as const;
export function validateServiceCounts(input: unknown, addons: string[], quantity: number): ExtraQuantities {
  if (input === undefined) return {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid service counts');
  const result: ExtraQuantities = {};
  for (const [id, count] of Object.entries(input)) {
    if (!(countedServices as readonly string[]).includes(id) || !addons.includes(id) || typeof count !== 'number' || !Number.isInteger(count) || count < (id.startsWith('tour') ? 0 : 1) || count > quantity) throw new Error('Invalid service count');
    result[id] = count;
  }
  return result;
}
