import ExcelJS from 'exceljs';
import { cultureSubmitted,type CultureAdminState } from './culture-night';
export function cultureWorkbook(state:CultureAdminState){
  const workbook=new ExcelJS.Workbook();workbook.creator='NYC 2027';
  const sheet=workbook.addWorksheet('Costume Challenge',{views:[{state:'frozen',ySplit:1}]});
  sheet.columns=[['order','Thứ tự',12],['chapter','Chi hội',30],['name','Người phụ trách',28],['phone','Điện thoại',20],['participants','Thành viên',15],['sdgs','SDGs',20],['submitted','Thuyết minh',24],['vi','Thuyết minh tiếng Việt',70],['en','English narration',70],['status','Đăng ký',20],['created','Ngày đăng ký (VN)',28],['id','Mã đăng ký',40]].map(([key,header,width])=>({key:String(key),header:String(header),width:Number(width)}));
  state.entries.forEach(entry=>sheet.addRow({order:entry.performance_order,chapter:state.chapters.find(c=>c.id===entry.chapter_id)?.name||entry.chapter_id,name:entry.contact_name,phone:entry.phone,participants:entry.participants,sdgs:entry.sdgs.join(', '),submitted:cultureSubmitted(entry)?'Đã nộp đủ':'Chưa nộp đủ',vi:entry.script_vi,en:entry.script_en,status:entry.cancelled_at?'Đã hủy':'Đang đăng ký',created:new Date(entry.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),id:entry.id}));
  sheet.getRow(1).font={bold:true};sheet.autoFilter='A1:L1';sheet.getColumn('phone').numFmt='@';
  // Guest text remains literal strings, never formulas or hyperlinks.
  const allocation=workbook.addWorksheet('17 SDGs');allocation.columns=[{header:'SDG',key:'sdg',width:12},{header:'Chi hội',key:'chapter',width:35}];
  for(let id=1;id<=17;id++){const owners=new Set(state.allocations.filter(a=>a.sdg_id===id).map(a=>a.chapter_id));allocation.addRow({sdg:id,chapter:state.chapters.filter(c=>owners.has(c.id)).map(c=>c.name).join('; ')||'Chưa đăng ký'});}
  return workbook;
}
