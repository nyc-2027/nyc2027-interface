import { transfers,transferPlaces } from '@/lib/transfers';
import './transfer-schedule.css';
export default function TransferSchedule({en=false}:{en?:boolean}) {
 const locale=en?'en':'vi';
 return <details className="transfer-schedule"><summary>{en?'Airport & Hanoi transfer schedule':'Lịch xe sân bay & Hà Nội'}</summary><p>{en?'Recommended pickup times · Vietnam time (UTC+7)':'Khung giờ đón/tiễn khuyến nghị · Giờ Việt Nam (UTC+7)'}</p><div className="transfer-table"><table><thead><tr><th>{en?'Date':'Ngày'}</th><th>{en?'Time':'Giờ'}</th><th>{en?'Pickup':'Điểm đón'}</th><th>{en?'Drop-off':'Điểm trả'}</th></tr></thead><tbody>{transfers.map(row=><tr key={`${row.date}-${row.time}-${row.from}-${row.to}`}><td>{row.date}</td><td>{row.time}</td><td>{transferPlaces[row.from][locale]}</td><td>{transferPlaces[row.to][locale]}</td></tr>)}</tbody></table></div></details>;
}
