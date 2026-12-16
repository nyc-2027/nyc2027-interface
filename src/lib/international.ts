export const indicativeUsdRate = 26000;
export const internationalGolfPriceUsd = 120;
export const internationalAddons = [
  { id: 'pickleball', name: 'Pickleball', price: 20 },
  { id: 'afterparty', name: 'After party', price: 60 },
] as const;
export const internationalPackages = [
  { id: 'delegate', name: 'Delegate Package', price: 295 },
  { id: 'experience', name: 'Experience Package', price: 350 },
] as const;
export type InternationalPackageId = typeof internationalPackages[number]['id'];
export const delegateBenefits = [
  '2 nights at Wyndham Grand Vedana', 'Breakfast on 16 & 17 January',
  'Lunch on 15 & 16 January', 'Welcome Night & Gala Night',
  'Hanoi – Ninh Binh return transfers', 'Scheduled group airport pickup & drop-off',
  'Half-day Ninh Binh tour on 15 January'

];
export const experienceBenefits = [
  'Private after-party for international delegates',
];
export const usd = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
