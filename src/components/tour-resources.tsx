import { FileText, ArrowUpRight } from 'lucide-react';
import { TOUR_CATALOG_URL } from '@/lib/tour-resources';

export default function TourResources({en=false,compact=false}:{en?:boolean;compact?:boolean}) {
 return <aside className={`tour-resources ${compact?'compact':''}`} aria-label={en?'Tour resources':'Tài liệu tham khảo tour'}>
  <div className="tour-resources-copy"><h3>{en?'Explore the tours':'Khám phá các tuyến tour'}</h3><p>{en?'Browse tour itineraries and experiences. Please confirm details and prices with the COC.':'Khám phá hành trình và trải nghiệm. Liên hệ BTC để xác nhận chi tiết và giá tour.'}</p></div>
  <div className="tour-resources-links">
   <a href={TOUR_CATALOG_URL} target="_blank" rel="noopener noreferrer"><FileText size={17}/><span>{en?'Tour catalog':'Catalog giới thiệu tour'}</span><ArrowUpRight size={15}/></a>
  </div>
 </aside>;
}
