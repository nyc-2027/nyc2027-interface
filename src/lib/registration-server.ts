import { createHash, randomBytes } from 'node:crypto';
import { addons, calculateTotal, currentTier, servicesForMode, type Order, type ProgramTicket } from './event';
import { internationalPackages, internationalGolfPriceUsd, internationalAddons } from './international';
import { jciChapters } from './chapters';
import { validateTransfers } from './transfers';
import { validateExtras, validateServiceCounts, extraTotal } from './resort-services';

export function digest(token: string) { return createHash('sha256').update(token).digest('hex'); }
export async function supabase(path: string, init: RequestInit = {}) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Registration service is not configured.');
  const response = await fetch(`${url.replace(/\/$/, '')}/${path}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, ...init.headers }, cache: 'no-store' });
  if (!response.ok) throw new Error('Registration service could not complete the request.');
  return response;
}
export function buildRegistration(input: Record<string, unknown>) {
  if (!input || typeof input !== 'object' || !['member', 'non-member'].includes(String(input.member)) || !['individual', 'group'].includes(String(input.travelMode)) || (input.currency !== undefined && !['VND', 'USD'].includes(String(input.currency)))) throw new Error('Invalid registration');
  const text = (key: string, max: number, required = false) => {
    const value = typeof input[key] === 'string' ? input[key].trim() : '';
    if (value.length > max || (required && !value)) throw new Error(`Invalid ${key}`);
    return value;
  };
  const email = text('email', 180, true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid email');
  let member: 'member' | 'non-member' = input.member === 'member' ? 'member' : 'non-member';
  const travelMode = input.travelMode === 'group' ? 'group' : 'individual';
  if (!Array.isArray(input.addons) || input.addons.some(id => typeof id !== 'string' || !addons.some(a => a.id === id && a.available !== false) && !(input.currency === 'USD' && internationalAddons.some(a => a.id === id)))) throw new Error('Invalid services');
  const selected = input.currency === 'USD' ? [...new Set(input.addons as string[])] : servicesForMode(travelMode, input.addons);
  const international = input.currency === 'USD';
  const transfers = validateTransfers(input.transfers);
  if (transfers.length && !international && !selected.includes('bus')) throw new Error('Transfer requires bus service');
  if (input.earlyImpactor !== undefined && typeof input.earlyImpactor !== 'boolean') throw new Error('Invalid Early Impactor selection');
  if (international && input.earlyImpactor === true) throw new Error('Early Impactor applies to domestic registrations only');
  const legacyEarly = !international && input.earlyImpactor === true;
  if (international && input.earlyImpactorCount !== undefined && input.earlyImpactorCount !== 0) throw new Error('Early Impactor applies to domestic registrations only');
  const pack = internationalPackages.find(p => p.id === input.internationalPackageId);
  if (international && !pack) throw new Error('Invalid package');
  const programTicket = input.programTicket ?? 'combo';
  if (!['combo', 'culture', 'gala', 'none'].includes(String(programTicket))) throw new Error('Invalid program ticket');

  if (international && input.addons.some(id => id !== 'golf' && !internationalAddons.some(a => a.id === id))) throw new Error('Invalid international add-on');
  const quantity = !international && travelMode === 'group' ? input.quantity ?? 1 : 1;
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) throw new Error('Invalid ticket quantity');
  const legacyEarlySelection = legacyEarly && input.earlyImpactorCount === undefined;
  const earlyImpactorCount = international ? 0 : input.earlyImpactorCount === undefined ? (legacyEarlySelection ? quantity : 0) : input.earlyImpactorCount;
  if (typeof earlyImpactorCount !== 'number' || !Number.isInteger(earlyImpactorCount) || earlyImpactorCount < 0 || earlyImpactorCount > quantity) throw new Error('Invalid Early Impactor count');
  const earlyImpactor = earlyImpactorCount > 0;
  if (!international && (travelMode === 'individual' || legacyEarlySelection) && earlyImpactor) member = 'member';
  const tier = earlyImpactorCount === quantity ? 'early' : currentTier(new Date(), programTicket as ProgramTicket);
  const chapter = text('chapter', 120, member === 'member');
  if (!international && member === 'member' && !jciChapters.includes(chapter)) throw new Error('Invalid chapter');
  if (!international && selected.some(id => id.startsWith('villa')) && quantity < 8) throw new Error('Villa requires at least 8 guests');
  for (const night of ['15', '16']) if (selected.includes(`stay${night}`) && selected.includes(`villa${night}`)) throw new Error('Choose hotel or villa for each night');
  const handicap = selected.includes('golf') ? text('handicap', 10, true) : undefined;
  if (handicap !== undefined && (!Number.isFinite(Number(handicap)) || Number(handicap) < -10 || Number(handicap) > 54)) throw new Error('Invalid handicap');
  const country = text('country', 100, international);
  const rate = Number(process.env.USD_VND_RATE || 26000);
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid exchange rate');
  const extraServices = validateExtras(input.extraServices, selected, international);
  const serviceCounts = validateServiceCounts(input.serviceCounts, selected, quantity);
  if (international && Object.keys(serviceCounts).length) throw new Error('Invalid international service counts');
  const extrasVnd = extraTotal(extraServices);
  const golfUsd = international && selected.includes('golf') ? internationalGolfPriceUsd : 0;
  const extrasUsd = internationalAddons.filter(item => selected.includes(item.id)).reduce((sum, item) => sum + item.price, 0);
  const total = international ? Math.round((pack!.price + extrasUsd + golfUsd + extrasVnd / rate) * 100) / 100 : calculateTotal(tier, member, selected, quantity, programTicket as ProgramTicket, earlyImpactor, legacyEarlySelection ? undefined : earlyImpactorCount, travelMode, extraServices, serviceCounts);
  const order: Order = { earlyImpactor, earlyImpactorCount, programTicket: international ? undefined : programTicket as ProgramTicket, handicap, quantity, id: `NYC27-${randomBytes(8).toString('hex').toUpperCase()}`, name: text('name', 120, true), email, phone: text('phone', 30, true), chapter, country, note: text('note', 1000), member, tier, travelMode, addons: selected, total, currency: international ? 'USD' : 'VND', ...(international ? { internationalPackageId: pack!.id } : {}), status: 'pending', createdAt: new Date().toISOString() };
  order.transfers = transfers;
  order.extraServices = extraServices;
  order.serviceCounts = serviceCounts;
  if (legacyEarlySelection) delete order.earlyImpactorCount;
  const amount = international ? Math.round((pack!.price + extrasUsd + golfUsd) * rate) + extrasVnd : total;
  // Use only the final name word; bank references are uppercase, without accents.
  const givenName = order.name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'D').toUpperCase().match(/[A-Z]+/g)?.at(-1) || 'KHACH';
  const phone = order.phone.replace(/\D/g, '');
  if (!phone) throw new Error('Invalid phone');
  const transferContent = `NYC27 ${givenName} ${phone}`;
  const bankId = process.env.BANK_ID || '970436';
  const account = process.env.BANK_ACCOUNT || '1050120408';
  const accountName = process.env.BANK_NAME || 'CLB DOANH NHAN TRE THE GIOI TAI VIET NAM';
  const query = new URLSearchParams({ amount: String(amount), addInfo: transferContent, accountName });
  return { order, payment: { amount, transferContent, account, accountName, bankId, exchangeRate: international ? rate : null, qrUrl: `https://img.vietqr.io/image/${bankId}-${account}-compact2.png?${query}` } };
}
