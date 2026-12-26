import { ArrowRight,Clock3,FileText,Palette,Users } from 'lucide-react';
import type { CultureSettings } from '@/lib/culture-night';

export default function CultureNightGuide({en,settings}:{en:boolean;settings?:CultureSettings}) {
  const steps=en?[
    ['Choose & register','Select 1–3 distinct SDGs that fit your chapter’s message, then enter your representative and performer details.'],
    ['Create your performance','Tell your story through costume. Celebrate local identity, SDG colours and eco-friendly materials.'],
    ['Add your narration','Save your private management code to submit or update Vietnamese and English narration after registration.'],
  ]:[
    ['Chọn SDGs & đăng ký','Tự chọn 1–3 SDGs khác nhau phù hợp với thông điệp của Chi hội, rồi điền thông tin người phụ trách và thành viên trình diễn.'],
    ['Sáng tạo tiết mục','Kể câu chuyện qua trang phục. Khuyến khích bản sắc địa phương, màu sắc đặc trưng của SDGs và vật liệu thân thiện môi trường.'],
    ['Bổ sung thuyết minh','Lưu mã quản lý riêng để gửi hoặc cập nhật bản thuyết minh tiếng Việt và tiếng Anh sau khi đăng ký.'],
  ];
  const rubric=en?['Idea & creativity','SDG meaning & message','Costume design & aesthetics','Performance & narration']:['Ý tưởng & sáng tạo','Ý nghĩa & thông điệp SDGs','Thiết kế & thẩm mỹ trang phục','Trình diễn & thuyết minh'];
  return <section className="culture-rules culture-guide" aria-labelledby="culture-guide-title">
    <div className="culture-guide-heading"><div><p className="culture-section-kicker">{en?'BEFORE YOU REGISTER':'TRƯỚC KHI ĐĂNG KÝ'}</p><h2 id="culture-guide-title">{en?'Participation guide & rules':'Thể lệ & hướng dẫn tham gia'}</h2><p>{en?'A costume performance for the 17 JCI Vietnam chapters. Choose the goals that inspire you and bring your chapter’s identity to the runway.':'Sân chơi trình diễn trang phục dành cho 17 Chi hội JCI Vietnam. Chọn những mục tiêu truyền cảm hứng và mang bản sắc Chi hội lên sân khấu Culture Night.'}</p></div><a className="culture-guide-cta" href="#culture-register">{en?'Go to registration':'Đến form đăng ký'}<ArrowRight size={18} aria-hidden="true"/></a></div>
    <dl className="culture-guide-facts">
      <div><Users size={21} aria-hidden="true"/><dt>{en?'Per chapter':'Mỗi Chi hội'}</dt><dd>01 <small>{en?'performance':'tiết mục'}</small></dd></div>
      <div><Palette size={21} aria-hidden="true"/><dt>{en?'Choose your goals':'Tự chọn mục tiêu'}</dt><dd>1–3 <small>SDGs</small></dd></div>
      <div><Users size={21} aria-hidden="true"/><dt>{en?'On stage':'Lên sân khấu'}</dt><dd>≤ 3 <small>{en?'performers':'thành viên'}</small></dd></div>
      <div><Clock3 size={21} aria-hidden="true"/><dt>{en?'Performance + narration':'Trình diễn + thuyết minh'}</dt><dd>90 <small>{en?'seconds maximum':'giây tối đa'}</small></dd></div>
    </dl>
    <div className="culture-guide-sharing"><Palette size={22} aria-hidden="true"/><div><strong>{en?'Shared goals, different stories':'Chung mục tiêu, riêng bản sắc'}</strong><p>{en?'Different chapters may choose the same SDGs. All 17 goals remain selectable, including those already chosen by another chapter.':'Các Chi hội có thể chọn trùng SDGs. Bạn vẫn được chọn trong đủ 17 mục tiêu, kể cả mục tiêu đã có Chi hội đăng ký.'}</p></div></div>
    <h3>{en?'Three steps to take part':'3 bước tham gia'}</h3>
    <ol className="culture-guide-steps">{steps.map(([title,description],index)=><li key={title}><span className="culture-step-number" aria-hidden="true">0{index+1}</span><h4>{title}</h4><p>{description}</p></li>)}</ol>
    <div className="culture-guide-note"><FileText size={21} aria-hidden="true"/><p>{en?'No costume concept, video, music or photos are required to register. The COC provides visuals and background music.':'Khi đăng ký, chưa cần nộp ý tưởng, video, nhạc hay ảnh trang phục. BTC phụ trách video trình chiếu và nhạc nền.'}</p></div>
    <div className="culture-guide-bottom">
      <section className="culture-guide-score"><div className="culture-guide-subheading"><h3>{en?'Scoring':'Tiêu chí chấm điểm'}</h3><span>100 {en?'points':'điểm'}</span></div>{!settings?.scoring_confirmed&&<p className="culture-badge">{en?'Proposed · Awaiting COC confirmation':'Đề xuất · Chờ BTC xác nhận'}</p>}<dl>{rubric.map((label,index)=><div key={label}><dt>{label}</dt><dd>{[30,30,25,15][index]}</dd></div>)}</dl><p>{en?'No extra points for choosing more SDGs. Entries with 1, 2 or 3 goals are assessed equally.':'Không cộng điểm theo số lượng SDGs. Chọn 1, 2 hay 3 mục tiêu đều được đánh giá công bằng.'}</p></section>
      <section className="culture-guide-awards"><p className="culture-section-kicker">{en?'TOTAL PRIZE VALUE':'TỔNG GIÁ TRỊ GIẢI THƯỞNG'}</p><h3>6.000.000 <small>VNĐ</small></h3><ol>{[3,2,1].map((amount,index)=><li key={amount}><span>{en?['First prize','Second prize','Third prize'][index]:['Giải Nhất','Giải Nhì','Giải Ba'][index]}</span><strong>{amount}.000.000 <small>VNĐ</small></strong></li>)}</ol></section>
    </div>
    <footer className="culture-guide-footer"><p><Clock3 size={17} aria-hidden="true"/>{settings?.rehearsal_at?(en?'Confirmed rehearsal: ':'Tổng duyệt đã xác nhận: ')+new Date(settings.rehearsal_at).toLocaleString(en?'en-GB':'vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):(en?'Rehearsal time will be confirmed by the COC.':'Thời gian tổng duyệt sẽ được BTC xác nhận.')}</p><p>{en?'Need to change SDGs after registering? Contact the COC: ':'Cần đổi SDGs sau đăng ký? Liên hệ BTC: '}<a href="tel:0941752949">0941 752 949</a></p></footer>
  </section>;
}
