import { jciChapters } from './chapters';

export const cultureChapters = jciChapters.slice(0, 17);
export const cultureRulesVersion = '2026-12-25';
export const sdgs = [
  ['Xóa nghèo', 'No Poverty', '#E5243B'], ['Xóa đói', 'Zero Hunger', '#DDA63A'],
  ['Sức khỏe và hạnh phúc', 'Good Health and Well-being', '#4C9F38'], ['Giáo dục có chất lượng', 'Quality Education', '#C5192D'],
  ['Bình đẳng giới', 'Gender Equality', '#FF3A21'], ['Nước sạch và vệ sinh', 'Clean Water and Sanitation', '#26BDE2'],
  ['Năng lượng sạch với giá thành hợp lý', 'Affordable and Clean Energy', '#FCC30B'], ['Việc làm tốt và tăng trưởng kinh tế', 'Decent Work and Economic Growth', '#A21942'],
  ['Công nghiệp, đổi mới và cơ sở hạ tầng', 'Industry, Innovation and Infrastructure', '#FD6925'], ['Giảm bất bình đẳng', 'Reduced Inequalities', '#DD1367'],
  ['Đô thị và cộng đồng bền vững', 'Sustainable Cities and Communities', '#FD9D24'], ['Tiêu dùng và sản xuất có trách nhiệm', 'Responsible Consumption and Production', '#BF8B2E'],
  ['Hành động vì khí hậu', 'Climate Action', '#3F7E44'], ['Tài nguyên và hệ sinh thái biển', 'Life Below Water', '#0A97D9'],
  ['Hệ sinh thái trên cạn', 'Life on Land', '#56C02B'], ['Hòa bình, công lý và thể chế vững mạnh', 'Peace, Justice and Strong Institutions', '#00689D'],
  ['Quan hệ đối tác vì các mục tiêu', 'Partnerships for the Goals', '#19486A'],
].map(([vi,en,color],index) => ({ id:index+1, vi,en,color, icon:`/images/sdgs/${String(index+1).padStart(2,'0')}.jpg` }));

export type CultureSettings = { enabled:boolean; opens_at:string|null; closes_at:string|null; rehearsal_at:string|null; scoring_confirmed:boolean; version:number };
export type CultureChapter = { id:number; name:string; logo_url:string|null };
export type CultureAllocation = { sdg_id:number; chapter_id:number };
export type CulturePublic = { settings:CultureSettings; chapters:CultureChapter[]; allocations:CultureAllocation[]; server_time:string };
export type CultureEntry = { id:string; chapter_id:number; contact_name:string; phone:string; participants:number; sdgs:number[]; script_vi:string; script_en:string; performance_order:number; created_at:string; updated_at:string; cancelled_at:string|null; rules_version:string };
export type CultureAdminState = CulturePublic & { entries:CultureEntry[] };
export type CultureAccess = { id:string; token:string };
export function cultureOpen(settings:CultureSettings, date = new Date()) {
  return settings.enabled && (!settings.opens_at || date.getTime() >= Date.parse(settings.opens_at)) && (!settings.closes_at || date.getTime() < Date.parse(settings.closes_at));
}
export function cultureSubmitted(entry:Pick<CultureEntry,'script_vi'|'script_en'>) { return !!entry.script_vi.trim() && !!entry.script_en.trim(); }
export function validateCultureContact(input:Record<string,unknown>) {
  const { chapter_id,contact_name,phone,participants,consent } = input;
  if (!Number.isInteger(chapter_id) || Number(chapter_id)<1 || Number(chapter_id)>17 || typeof contact_name!=='string' || !contact_name.trim() || contact_name.trim().length>120 || typeof phone!=='string' || !/^[+0-9 ()-]{8,30}$/.test(phone.trim()) || phone.replace(/\D/g,'').length<8 || !Number.isInteger(participants) || Number(participants)<1 || Number(participants)>3 || consent!==true) throw new Error('INVALID');
  return { chapter_id:Number(chapter_id),contact_name:contact_name.trim(),phone:phone.trim(),participants:Number(participants),consent:true,rules_version:cultureRulesVersion };
}
export function validateCultureRegistration(input:Record<string,unknown>) {
  const contact=validateCultureContact(input);
  if(!Number.isInteger(input.sdg_count)||Number(input.sdg_count)<1||Number(input.sdg_count)>3||Object.hasOwn(input,'sdgs'))throw new Error('INVALID');
  return {...contact,sdg_count:Number(input.sdg_count)};
}
export function validateCultureGoals(goals:unknown):number[] {
  if(!Array.isArray(goals)||goals.length<1||goals.length>3||goals.some(id=>!Number.isInteger(id)||id<1||id>17)||new Set(goals).size!==goals.length)throw new Error('INVALID');
  return [...goals].sort((a,b)=>a-b);
}
export function validateCultureScripts(input:Record<string,unknown>) {
  if (typeof input.script_vi!=='string' || typeof input.script_en!=='string' || input.script_vi.length>20000 || input.script_en.length>20000) throw new Error('INVALID');
  return { script_vi:input.script_vi.trim(),script_en:input.script_en.trim() };
}
export const cultureErrors:Record<string,{vi:string;en:string}> = {
  INVALID:{vi:'Vui lòng kiểm tra các trường bắt buộc, số thành viên từ 1 đến 3 và chọn từ 1 đến 3 SDGs.',en:'Check the required fields, enter 1–3 performers and select 1–3 SDGs.'},
  // Compatibility with an older database during deployment; V15 never emits these.
  SDG_TAKEN:{vi:'Chưa hoàn tất bốc thăm. Vui lòng thử lại hoặc liên hệ BTC.',en:'The draw could not be completed. Retry or contact the COC.'},
  SDG_UNAVAILABLE:{vi:'Chưa hoàn tất bốc thăm. Vui lòng thử lại hoặc liên hệ BTC.',en:'The draw could not be completed. Retry or contact the COC.'},
  CHAPTER_REGISTERED:{vi:'Chi hội đã đăng ký. Dùng đường dẫn quản lý đã lưu hoặc liên hệ BTC.',en:'This chapter is already registered. Use your saved management link or contact the COC.'},
  CLOSED:{vi:'Đăng ký hiện chưa mở hoặc đã đóng.',en:'Registration is not currently open.'},
  UNAUTHORIZED:{vi:'Đường dẫn quản lý không hợp lệ hoặc đăng ký đã hủy. Vui lòng liên hệ BTC.',en:'Invalid management link or cancelled registration. Contact the COC.'},
  RATE_LIMIT:{vi:'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',en:'Too many requests. Please try again later.'},
  UNAVAILABLE:{vi:'Chưa kết nối được dịch vụ đăng ký. Vui lòng thử lại sau.',en:'Registration is temporarily unavailable. Please retry.'},
};
