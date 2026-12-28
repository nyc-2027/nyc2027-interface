import type { Metadata } from 'next';
import Sponsorship from '@/components/sponsorship';
export const metadata:Metadata={
  title:'Đồng hành tài trợ · NYC 2027',
  description:'Khám phá 5 gói tài trợ NYC 2027 từ 5–50 triệu đồng, quyền lợi truyền thông và tại sự kiện. Xem hồ sơ và liên hệ Ban Tài trợ.',
  alternates:{canonical:'/tai-tro',languages:{vi:'/tai-tro',en:'/en/tai-tro'}},
  openGraph:{title:'Đồng hành tài trợ · NYC 2027',description:'Năm cấp độ đồng hành. Cùng tạo tác động tại NYC 2027.',url:'/tai-tro',images:[{url:'/images/sponsorship/nyc2027-prospectus.webp',width:936,height:527}]},
};
export default function SponsorshipPage(){return <Sponsorship/>;}
