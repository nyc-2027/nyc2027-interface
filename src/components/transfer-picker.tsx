'use client';
import { transfers, transferPlaces } from '@/lib/transfers';
import TransferSchedule from './transfer-schedule';
import './transfer-schedule.css';

export default function TransferPicker({ value, onChange, en = false }: { value: string[]; onChange: (value: string[]) => void; en?: boolean }) {
 const locale = en ? 'en' : 'vi';
 function choose(date: string, id: string) {
  onChange([...value.filter(selected => transfers.find(trip => trip.id === selected)?.date !== date), ...(id ? [id] : [])]);
 }
 return <div className="transfer-picker"><p className="registration-help">{en ? 'Choose one outbound and one return transfer, or arrange your own transport. Pickup times are recommended windows (UTC+7).' : 'Chọn một chuyến đi và một chuyến về, hoặc tự sắp xếp di chuyển. Khung giờ đón/tiễn khuyến nghị (giờ Việt Nam).'}<br/>{en ? 'Your selection applies to everyone on this registration and does not change the package price.' : 'Lựa chọn áp dụng cho toàn bộ số vé trong đơn, không thay đổi giá xe khứ hồi đã chọn.'}</p>
 {(['15/01/2027','17/01/2027'] as const).map((date,index) => <fieldset className="transfer-direction" key={date}><legend>{index === 0 ? (en ? 'Outbound · 15 January' : 'Chiều đi · 15/01') : (en ? 'Return · 17 January' : 'Chiều về · 17/01')}</legend>
 <label className="transfer-choice"><input type="radio" name={`transfer-${date}`} checked={!value.some(id => transfers.find(trip=>trip.id===id)?.date === date)} onChange={()=>choose(date,'')}/><span>{en ? 'Arrange my own transport / Choose later' : 'Tự di chuyển / Chọn sau'}</span></label>
 {transfers.filter(trip=>trip.date === date).map(trip=><label className={`transfer-choice ${value.includes(trip.id)?'selected':''}`} key={trip.id}><input type="radio" name={`transfer-${date}`} checked={value.includes(trip.id)} onChange={()=>choose(date,trip.id)}/><span><strong>{trip.time}</strong><small>{transferPlaces[trip.from][locale]} → {transferPlaces[trip.to][locale]}</small></span></label>)}
 </fieldset>)}<TransferSchedule en={en}/></div>;
}
