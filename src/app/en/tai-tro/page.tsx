import type { Metadata } from 'next';
import Sponsorship from '@/components/sponsorship';
export const metadata:Metadata={
  title:'Sponsorship · NYC 2027',
  description:'Explore five NYC 2027 sponsorship packages from VND 5–50 million, online and event benefits. View the prospectus and contact the sponsorship team.',
  alternates:{canonical:'/en/tai-tro',languages:{vi:'/tai-tro',en:'/en/tai-tro'}},
  openGraph:{title:'Sponsorship · NYC 2027',description:'Five ways to partner for shared impact at NYC 2027.',url:'/en/tai-tro',locale:'en_US',images:[{url:'/images/sponsorship/nyc2027-prospectus.webp',width:936,height:527}]},
};
export default function SponsorshipEnglishPage(){return <Sponsorship/>;}
