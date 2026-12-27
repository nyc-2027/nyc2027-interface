import { TOUR_CATALOG_URL } from './tour-resources';
import { EVENT_ZALO_URL } from './event-updates';

export function safeChatLink(href:string|undefined):string|null {
 try {
  const url=new URL(href||'', 'https://nyc2027.jci.vn');
  if(!href||url.protocol!=='https:'||url.username||url.password)return null;
  const paths=['/','/en','/dang-ky','/en/dang-ky','/challenge','/en/challenge','/17SDGs-COSTUME-RUNWAY','/en/17SDGs-COSTUME-RUNWAY'];
  if(url.origin==='https://nyc2027.jci.vn'&&paths.includes(url.pathname))return url.href;
  const allowed=[TOUR_CATALOG_URL,EVENT_ZALO_URL].some(link=>{const target=new URL(link);return url.origin===target.origin&&url.pathname===target.pathname;});
  return allowed?url.href:null;
 }catch{return null;}
}
