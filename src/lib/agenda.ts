import { upcomingTours } from './event-updates';
export type LocalizedText = { vi: string; en: string };
export type Session = { id: string; time: string; name: LocalizedText; description: LocalizedText; module?: boolean; venue?: 'golf' | 'tour' | 'cuc-phuong' | 'unannounced' };
type ProgramDay = { date: string; weekday: LocalizedText; theme: LocalizedText; sessions: Session[] };

// Program supplied in Agenda.md. Times remain provisional until confirmed by COC.
export const program: ProgramDay[] = [
  {
    date: '15', weekday: { vi: 'THỨ SÁU', en: 'FRIDAY' },
    theme: { vi: 'Hội tụ', en: 'Convergence' },
    sessions: [
      { id: 'golf', time: '12:00', module: true, venue: 'golf', name: { vi: 'Giải Golf Quốc tế NYC 2027', en: 'NYC 2027 International Golf Championship' }, description: {
        vi: 'Giải golf tại Tràng An Golf & Resort, kết nối đại biểu và doanh nhân trong nước, quốc tế. Đăng ký riêng.',
        en: 'Golf at Trang An Golf & Resort, connecting delegates and entrepreneurs from Vietnam and abroad. Separate registration required.',
      } },
      { id: 'tour15', time: '13:00–17:00', module: true, venue: 'tour', name: { vi: 'Tour Bái Đính – Tràng An', en: 'Bai Dinh – Trang An Tour' }, description: {
        vi: '700.000đ/người. Bao gồm phương tiện di chuyển, vé tham quan & trải nghiệm, bữa trưa đặc sản Ninh Bình.',
        en: 'VND 700,000 per person. Includes transport, admission and experience tickets, and a lunch featuring Ninh Binh specialities.',
      } },
      { id: 'ga01', time: '14:00', name: { vi: 'Đại hội thường niên JCI Vietnam 2027 (GA 01/2027)', en: 'JCI Vietnam General Assembly 01/2027' }, description: {
        vi: 'Kỳ họp đầu tiên của nhiệm kỳ mới. Ban Điều hành Quốc gia (NBOD) và đại diện các chapter trên cả nước cùng ngồi lại để thống nhất định hướng, kế hoạch và các quyết sách cho năm 2027.',
        en: 'The first assembly of the new term. The National Board and chapter delegates from across Vietnam come together to set the direction, plans and key decisions for 2027.',
      } },
      { id: 'culture', time: '18:00', name: { vi: 'Culture Night: 17 Sắc màu · 17 Mục tiêu', en: 'Culture Night: 17 Colours · 17 Goals' }, description: {
        vi: 'Mỗi chapter mang một Mục tiêu Phát triển Bền vững (SDG) của Liên Hợp Quốc lên sân khấu bằng trang phục và màn trình diễn của mình. 17 chapter thể hiện 17 mục tiêu, cùng kể chung một câu chuyện về tác động tích cực, nơi bản sắc địa phương gặp tầm nhìn toàn cầu.',
        en: 'Each chapter brings one UN Sustainable Development Goal to life through costume and performance. 17 chapters, 17 goals, one shared story of impact where local identity meets global vision.',
      } },
    ],
  },
  {
    date: '16', weekday: { vi: 'THỨ BẢY', en: 'SATURDAY' },
    theme: { vi: 'Kế thừa & Vinh danh', en: 'Heritage & Honour' },
    sessions: [
      { id: 'tour16', time: '08:30', module: true, venue: 'cuc-phuong', name: { vi: 'Tour Vườn quốc gia Cúc Phương', en: 'Cuc Phuong National Forest Tour' }, description: {
        vi: '450.000đ/người. Bao gồm phương tiện di chuyển, vé tham quan & trải nghiệm, bữa trưa đặc sản Ninh Bình.',
        en: 'VND 450,000 per person. Includes transport, admission and experience tickets, and a lunch featuring Ninh Binh specialities.',
      } },
      { id: 'thanglong', time: '08:30', name: { vi: 'Lễ Nhậm chức JCI Thăng Long 2027', en: 'JCI Thang Long Inauguration Ceremony 2027' }, description: {
        vi: 'Ban Điều hành mới của JCI Thăng Long nhận nhiệm vụ ngay trên vùng đất Cố đô, tiếp nối truyền thống và mở ra một chặng đường mới.',
        en: "JCI Thang Long's new leadership takes office in the ancient capital, carrying the legacy forward into a new chapter.",
      } },
      { id: 'awards', time: '13:00', name: { vi: 'JCI Vietnam Awards 2027', en: 'JCI Vietnam Awards 2027' }, description: {
        vi: 'Vinh danh những cá nhân, dự án và chapter đã tạo nên tác động nổi bật trong năm qua. Họ là những người đang viết tiếp di sản của JCI Vietnam.',
        en: "Celebrating the individuals, projects and chapters behind the year's most outstanding impact: those writing the next chapter of JCI Vietnam's heritage.",
      } },
      { id: 'inauguration', time: '16:30', name: { vi: 'Lễ Nhậm chức JCI Vietnam 2027', en: 'JCI Vietnam Inauguration Ceremony 2027' }, description: {
        vi: 'Đêm trang trọng nhất của NYC 2027. Ban Điều hành Quốc gia nhiệm kỳ mới chính thức nhận nhiệm vụ, khởi đầu một năm hành động vì tác động bền vững.',
        en: 'The defining night of NYC 2027. The new National Board officially takes office, opening a year of action for lasting impact.',
      } },
      { id: 'gala', time: '18:30', name: { vi: 'Gala Night', en: 'Gala Night' }, description: {
        vi: 'Đêm tiệc tối, giao lưu và kết nối các đại biểu tham dự NYC 2027.',
        en: 'An evening of dining and connection for NYC 2027 delegates.',
      } },
    ],
  },
  {
    date: '17', weekday: { vi: 'CHỦ NHẬT', en: 'SUNDAY' },
    theme: { vi: 'Lan tỏa', en: 'Momentum' },
    sessions: [
      { id: 'pickleball', time: '08:00', name: { vi: 'Giải Pickleball Giao hữu NYC 2027', en: 'NYC 2027 Pickleball Friendly' }, description: {
        vi: 'Buổi sáng sôi động để các chapter cùng giao lưu, rèn sức và lan tỏa tinh thần đồng đội trước khi lên đường.',
        en: 'An energetic morning of friendly matches across chapters before the journey home.',
      } },
      { id: 'jib', time: '08:00–12:00', name: { vi: 'Launching JIB & Global Citizens Awards', en: 'Launching JIB & Global Citizens Awards' }, description: {
        vi: 'Sự kiện tại Wyndham Grand Vedana Ninh Bình. Tham dự miễn phí, đăng ký theo nhu cầu.',
        en: 'An event at Wyndham Grand Vedana Ninh Binh. Free admission; optional registration.',
      } },
      ...upcomingTours.map(tour => ({ id: tour.id, time: 'TBC', venue: 'unannounced' as const, name: tour.name, description: tour.description })),
    ],
  },
];
export function programSession(id:string):Session {
  const session=program.flatMap(day=>day.sessions).find(item=>item.id===id);
  if(!session)throw new Error(`Unknown agenda session: ${id}`);
  return session;
}
