'use client';
import { useState } from 'react';
import { emptyTicketCounts,paidProgramTickets,programTicketNames,ticketCountTotal,money,type PaidProgramTicket,type TicketCounts,type programPricing } from '@/lib/event';

type Props={quantity:number;counts:TicketCounts;earlyCounts:TicketCounts;disabled?:boolean;onChange:(ticket:PaidProgramTicket,count:number)=>void;onEarlyChange:(value:TicketCounts)=>void;pricing:(ticket:PaidProgramTicket)=>ReturnType<typeof programPricing>};
export default function GroupTicketPicker({quantity,counts,earlyCounts,disabled=false,onChange,onEarlyChange,pricing}:Props){
  const [earlyEnabled,setEarlyEnabled]=useState(ticketCountTotal(earlyCounts)>0);
  const showEarly=earlyEnabled||ticketCountTotal(earlyCounts)>0;
  const assigned=ticketCountTotal(counts);
  return <fieldset className="program-ticket-options group-ticket-picker" disabled={disabled} aria-describedby="group-ticket-help">
    <legend>Số người theo từng loại vé</legend>
    <p id="group-ticket-help" className="registration-help">Mỗi người chỉ thuộc một loại: combo 2 đêm, chỉ Culture Night hoặc chỉ Gala Night. Tổng ba ô phải bằng {quantity} người; để cả ba bằng 0 nếu chỉ đăng ký dịch vụ.</p>
    <label className="consent group-ticket-early"><input type="checkbox" checked={showEarly} disabled={assigned===0} onChange={event=>{setEarlyEnabled(event.target.checked);if(!event.target.checked)onEarlyChange(emptyTicketCounts());}}/>Đoàn có người đã đăng ký Early Impactor</label>
    <div className="group-ticket-grid">{paidProgramTickets.map(ticket=>{
      const price=pricing(ticket);
      return <div className="group-ticket-item" key={ticket}>
        <label className="field" htmlFor={`ticket-${ticket}-count`}>{programTicketNames[ticket]}<small>{ticket==='combo'?'Tham dự cả Culture Night và Gala Night':ticket==='culture'?'Chỉ tham dự đêm 15/01':'Chỉ tham dự đêm 16/01'}</small><input id={`ticket-${ticket}-count`} name={`ticket-${ticket}-count`} type="number" min={0} max={quantity} step={1} required value={counts[ticket]} onChange={event=>onChange(ticket,Number(event.target.value))}/></label>
        {showEarly&&<label className="field group-ticket-early-count" htmlFor={`early-${ticket}-count`}>Trong đó Early Impactor<input id={`early-${ticket}-count`} type="number" min={0} max={counts[ticket]} step={1} required value={earlyCounts[ticket]} onChange={event=>onEarlyChange({...earlyCounts,[ticket]:Number(event.target.value)})}/></label>}
        <div className="group-ticket-line-price"><small>{price.parts.map(part=>`${money(part.price)} × ${part.quantity}${part.early?' Early':''}`).join(' + ')||'Chưa chọn vé'}</small><strong>{money(price.total)}</strong></div>
      </div>;
    })}</div>
    <p className={`registration-help group-ticket-count${assigned!==0&&assigned!==quantity?' group-ticket-count-error':''}`} role="status">{assigned===0?`Chỉ đăng ký dịch vụ cho ${quantity} người.`:`Đã phân bổ ${assigned}/${quantity} người.`}{showEarly&&assigned>0?` Tổng Early Impactor: ${ticketCountTotal(earlyCounts)} người.`:''}</p>
    <p className="showcase-note">Vé chương trình không bao gồm ăn sáng, ăn trưa, phòng/villa, di chuyển, tour, golf và dịch vụ mua thêm.</p>
  </fieldset>;
}
