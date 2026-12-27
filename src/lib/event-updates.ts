import { TOUR_CATALOG_URL } from './tour-resources';
export const EVENT_ZALO_URL = 'https://zalo.me/g/n8pywouh0nfzcylfoe0r';

export const upcomingTours = [{
  id: 'tour-ven-cua', day: '17',
  name: { vi: 'Tour Vén Cửa', en: 'Vén Cửa Tour' },
  infoUrl: TOUR_CATALOG_URL,
  contact: { name: 'Mai Ngân Hà', phone: '0971986125' },
  description: {
    vi: 'Giá, giờ khởi hành và lịch trình chi tiết sẽ được BTC công bố. Chưa mở đăng ký.',
    en: 'Price, departure time and itinerary will be announced by the COC. Registration is not yet open.',
  },
}] as const;
