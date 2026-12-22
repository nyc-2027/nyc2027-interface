// Founding order supplied by the COC; retain existing values for saved registrations.
export const jciChapters = ['JCI East Saigon', 'JCI South Saigon', 'JCI Central Saigon', 'JCI Hà Nội', 'JCI Khánh Hoà', 'JCI Đà Nẵng', 'JCI Đà Lạt', 'JCI Hải Phòng', 'JCI Thăng Long', 'JCI Huế', 'JCI Bình Thuận', 'JCI Wonder Woman', 'JCI Grace', 'JCI Cần Thơ', 'JCI Trevi', 'JCI Hội An', 'JCI Green', 'Junior', 'Senator'];
export function filterChapters(options:readonly string[],query:string) {
  const normalize=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]/g,'');
  const needle=normalize(query);return options.filter(chapter=>normalize(chapter).includes(needle));
}
