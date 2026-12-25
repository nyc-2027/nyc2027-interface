import { extraDescriptions } from './resort-services';
import { orderEarlyCount, orderEarlyCredit, addons, programTicketLabel } from './event';
import { internationalAddons } from './international';
import type { AdminRegistration } from './admin-registrations';
import { transferLabels } from './transfers';

export const sheetHeaders = ['Mã đăng ký','Ngày đăng ký (giờ VN)','Người đại diện','Email','Điện thoại','Chapter / Đơn vị','Quốc gia','Hình thức','Số vé','Vé chương trình','Dịch vụ đã chọn','Handicap','Giá trị đăng ký','Tiền tệ','Số tiền chuyển (VND)','Nội dung chuyển khoản','Trạng thái','Có ảnh chuyển khoản','Ghi chú','Đối tượng','Ngày báo chuyển khoản (giờ VN)','Early Impactor','Khấu trừ Early Impactor (VND)'];
export const sheetLastColumn = 'W';
const date = (value: string | null) => value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '';
export function registrationSheetRow(row: AdminRegistration): (string | number)[] {
 const o=row.order_data;
 const services=o.addons.map(id => (o.currency==='USD' ? internationalAddons.find(a=>a.id===id)?.name : undefined) || addons.find(a=>a.id===id)?.name || id);
 for (const [id, count] of Object.entries(o.serviceCounts ?? {})) { const index = o.addons.indexOf(id); if (index >= 0) services[index] += ' x ' + count; }
 services.push(...extraDescriptions(o.extraServices));
 services.push(...transferLabels(o.transfers).map(label => `Chuyến xe: ${label}`));
 return [row.id,date(row.created_at),o.name,o.email,o.phone,o.chapter||'',o.country||'',o.currency==='USD'?'Quốc tế':o.travelMode==='group'?'Theo đoàn':'Cá nhân',o.quantity??1,programTicketLabel(o),services.join('; '),o.handicap||'',o.total,o.currency||'VND',row.payment_data.amount,row.payment_data.transferContent,{pending:'Chờ thanh toán',reported:'Chờ đối soát',confirmed:'Đã xác nhận'}[row.status],row.receipt_path?'Có':'Không',o.note||'',o.member==='member'?'JCI Member':'Non-member',date(row.reported_at),o.earlyImpactor?(o.earlyImpactorCount===undefined?'Có':`Có · ${orderEarlyCount(o)} người`):'Không',orderEarlyCredit(o)];
}
export function sheetRange(tab: string, cells: string) { return `'${tab.replace(/'/g,"''")}'!${cells}`; }
export function planSheetWrite(tab: string, header: unknown[], ids: unknown[][], registrations: AdminRegistration[]) {
 // Accept the original 21-column schema and append the new fields without moving existing data.
 if (header.length && (![21,sheetHeaders.length].includes(header.length) || header.some((value,i)=>value!==sheetHeaders[i]))) throw new Error('SHEET_HEADER_MISMATCH');
 const positions=new Map<string,number>();
 ids.forEach((row,i)=>{if(row[0]!==undefined && row[0]!=='') {
  const id=String(row[0]); if(positions.has(id)) throw new Error('SHEET_DUPLICATE_ID'); positions.set(id,i+2);
 }});
 let next=ids.length+2;
 const data=[{range:sheetRange(tab,`A1:${sheetLastColumn}1`),values:[sheetHeaders as (string|number)[]]}];
 for(const row of registrations) {
  const position=positions.get(row.id)??next++;
  positions.set(row.id,position);
  data.push({range:sheetRange(tab,`A${position}:${sheetLastColumn}${position}`),values:[registrationSheetRow(row)]});
 }
 return {data,requiredRows:Math.max(1,...[...positions.values()])};
}
