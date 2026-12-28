'use client';
import { ArrowUpRight } from 'lucide-react';
import { LocalizedLink as Link,useLocale } from './locale-provider';
import './sponsorship.css';
export default function SponsorshipCallout(){
  const {locale}=useLocale();const en=locale==='en';
  return <section className="sponsor-home-callout container"><div><p className="eyebrow">NYC 2027 · {en?'SPONSORSHIP':'ĐỒNG HÀNH TÀI TRỢ'}</p><h2>{en?'Partner for shared impact.':'Đồng hành cùng NYC 2027.'}</h2><p>{en?'Five sponsorship packages from VND 5 million. Explore brand benefits, view the prospectus and connect with our sponsorship team.':'5 gói tài trợ từ 5 triệu đồng. Khám phá quyền lợi thương hiệu, xem hồ sơ và kết nối cùng Ban Tài trợ sự kiện.'}</p></div><Link className="button gold" href="/tai-tro">{en?'Explore sponsorship':'Khám phá gói tài trợ'}<ArrowUpRight size={18}/></Link></section>;
}
