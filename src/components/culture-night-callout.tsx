'use client';
import { LocalizedLink as Link,useLocale } from './locale-provider';
export default function CultureNightCallout(){
  const {locale}=useLocale();const en=locale==='en';
  return <section className="culture-callout container"><div><p className="eyebrow">CULTURE NIGHT · 15.01.2027</p><h2>17 SDGs Costume Challenge</h2><p>17 Colors – One Shared Impact</p><p>{en?'One chapter, one costume performance. Draw 1–3 random SDGs and reveal your chapter’s colors.':'Một Chi hội, một tiết mục trang phục. Bốc ngẫu nhiên 1–3 SDGs, khám phá sắc màu của Chi hội.'}</p></div><Link href="/17SDGs-COSTUME-RUNWAY" className="button gold">{en?'Register your chapter':'Đăng ký cho Chi hội'}</Link></section>;
}
