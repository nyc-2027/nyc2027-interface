import { cultureSubmitted, sdgs, type CultureEntry } from './culture-night';
import { sheetRange } from './sheets-data';

export type CultureSheetItem={registration_id:string;version:number;chapter_name:string;entry_data:CultureEntry};
export const cultureSheetHeaders=['Mã đăng ký','Ngày đăng ký (giờ VN)','Chi hội','Người phụ trách','Điện thoại','Số thành viên','SDGs','Mục tiêu SDGs','Thứ tự trình diễn','Thuyết minh tiếng Việt','English narration','Tình trạng thuyết minh','Trạng thái đăng ký','Cập nhật lúc (giờ VN)'];
export function cultureSheetRow(item:CultureSheetItem):(string|number)[] {
 const e=item.entry_data;
 const time=(value:string)=>new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
 return [e.id,time(e.created_at),item.chapter_name,e.contact_name,e.phone,e.participants,e.sdgs.join(', '),e.sdgs.map(id=>sdgs.find(s=>s.id===id)?.vi||String(id)).join('; '),e.performance_order,e.script_vi,e.script_en,cultureSubmitted(e)?'Đã nộp đủ':'Chưa nộp đủ',e.cancelled_at?'Đã hủy':'Đang đăng ký',time(e.updated_at)];
}
export function planCultureSheetWrite(tab:string,header:unknown[],ids:unknown[][],items:CultureSheetItem[]) {
 if(header.length&&(header.length!==cultureSheetHeaders.length||header.some((value,i)=>value!==cultureSheetHeaders[i])))throw new Error('SHEET_HEADER_MISMATCH');
 const positions=new Map<string,number>();
 ids.forEach((row,index)=>{if(row[0]!==undefined&&row[0]!==''){const id=String(row[0]);if(positions.has(id))throw new Error('SHEET_DUPLICATE_ID');positions.set(id,index+2);}});
 let next=ids.length+2;
 const data=[{range:sheetRange(tab,'A1:N1'),values:[cultureSheetHeaders as (string|number)[]]}];
 for(const item of items){const row=positions.get(item.registration_id)??next++;positions.set(item.registration_id,row);data.push({range:sheetRange(tab,`A${row}:N${row}`),values:[cultureSheetRow(item)]});}
 return {data,requiredRows:Math.max(1,...positions.values())};
}
