import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, CalendarDays, MapPin, Trophy } from 'lucide-react';
import Brand from '@/components/brand';
import './village.css';

export const metadata: Metadata = {
  title: 'Vietnam Culture Village · NYC 2027',
  description: 'Local Roots, Shared Impact. Thể lệ, hình thức tham gia L.E.A.D. và giải thưởng Vietnam Culture Village, chiều tối 15/01/2027 tại Wyndham Grand Vedana, Ninh Bình.',
  alternates: { canonical: '/culture-village' },
  openGraph: { title: 'Vietnam Culture Village · NYC 2027', description: 'Mang bản sắc địa phương đến Culture Night. Một Chi hội, một gian hàng, cùng tạo tác động.', url: '/culture-village' },
};

const formats = [
  { letter: 'L', title: 'Local Flavours', subtitle: 'Hương vị địa phương', description: 'Đặc sản, món ăn, thức uống địa phương.' },
  { letter: 'E', title: 'Engaging Experiences', subtitle: 'Trải nghiệm cùng nhau', description: 'Trò chơi, thử thách, trải nghiệm văn hóa tương tác.' },
  { letter: 'A', title: 'Authentic Stories', subtitle: 'Câu chuyện bản sắc', description: 'Bản sắc, con người, sản phẩm, làng nghề và câu chuyện địa phương.' },
  { letter: 'D', title: 'Drive Impact', subtitle: 'Lan tỏa tác động', description: 'Sáng kiến cộng đồng, sản phẩm ý nghĩa hoặc hoạt động tạo giá trị và kết nối.' },
];
const rules = [
  ['Đối tượng', 'Khuyến khích tất cả các Chi hội JCI Vietnam tham gia trên tinh thần tự nguyện.'],
  ['Gian hàng', 'Mỗi Chi hội được bố trí 01 gian hàng và 01 standee thể hiện chủ đề, tinh thần của gian hàng.'],
  ['Hình thức tham gia', 'Tự do chọn một hoặc kết hợp nhiều hình thức trong bốn nhóm L.E.A.D.'],
  ['Khuyến khích', 'Giao lưu với đại biểu trong nước và quốc tế.'],
  ['Tinh thần gian hàng', 'Không cần đầu tư cầu kỳ. Điều quan trọng là trải nghiệm và giá trị kết nối.'],
  ['Thời gian', 'Chiều tối ngày 15/01/2027, trong khuôn khổ Culture Night – NYC 2027.'],
  ['Địa điểm', 'Wyndham Grand Vedana, Ninh Bình.'],
];

export default function CultureVillagePage() {
  return <div className="village-page">
    <a className="village-skip" href="#village-main">Đến nội dung chính</a>
    <header className="village-header village-shell"><Brand variant="lfi"/><nav aria-label="Điều hướng Culture Village"><a href="#the-le">Thể lệ</a><a href="#lead">L.E.A.D.</a><a href="#giai-thuong">Giải thưởng</a><Link href="/" className="village-back">Về sự kiện <ArrowUpRight size={16}/></Link></nav></header>
    <main id="village-main">
      <section className="village-hero village-shell" aria-labelledby="village-title">
        <div className="village-hero-copy"><p className="village-eyebrow">CULTURE NIGHT · NYC 2027</p><h1 id="village-title">Vietnam<br/><em>Culture Village</em></h1><p className="village-tagline">Local Roots, Shared Impact</p><p className="village-intro">Mang bản sắc địa phương đến một không gian chung. Cùng kể câu chuyện của Chi hội, chia sẻ trải nghiệm văn hóa và kết nối cộng đồng JCI.</p><div className="village-hero-actions"><Link className="button gold" href="/17SDGs-COSTUME-RUNWAY">Đăng ký cho Chi hội <ArrowUpRight size={17}/></Link><a className="village-text-link" href="#the-le">Khám phá cách tham gia <ArrowDown size={17}/></a></div></div>
        <div className="village-hero-art" aria-label="L.E.A.D. — Bring your culture to life"><span className="village-orbit" aria-hidden="true"/><p>BRING YOUR CULTURE TO LIFE</p><div className="village-monogram" aria-hidden="true"><span>L</span><span>E</span><span>A</span><span>D</span></div><span className="village-art-caption">BẢN SẮC RIÊNG. TÁC ĐỘNG CHUNG.</span></div>
        <div className="village-event-strip"><span><CalendarDays size={20}/><span><small>CULTURE NIGHT</small>Chiều tối · 15.01.2027</span></span><span><MapPin size={20}/><span><small>ĐỊA ĐIỂM</small>Wyndham Grand Vedana, Ninh Bình</span></span><span><Trophy size={20}/><span><small>TỔNG GIÁ TRỊ GIẢI THƯỞNG</small>2.000.000 VNĐ</span></span></div>
      </section>

      <section className="village-section village-shell" id="the-le" aria-labelledby="village-rules-title"><div className="village-section-heading"><div><p className="village-eyebrow">01 / THỂ LỆ THAM GIA</p><h2 id="village-rules-title">Một gian hàng.<br/><em>Muôn câu chuyện.</em></h2></div><p>Không cần đầu tư cầu kỳ.<br/>Điều quan trọng là trải nghiệm và giá trị kết nối.</p></div>
        <div className="village-rules-layout"><aside className="village-booth"><span>DÀNH CHO MỖI CHI HỘI</span><strong>01</strong><h3>Gian hàng</h3><p>+ 01 standee<br/>thể hiện chủ đề gian hàng</p><div>Tham gia tự nguyện<br/>Chia sẻ bản sắc địa phương</div></aside><ol className="village-rules">{rules.map(([title, description], index)=><li key={title}><span className="village-rule-number">0{index+1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol></div>
      </section>

      <section className="village-lead-section" id="lead" aria-labelledby="village-lead-title"><div className="village-shell village-section"><div className="village-section-heading"><div><p className="village-eyebrow">02 / HÌNH THỨC THAM GIA</p><h2 id="village-lead-title">L.E.A.D.</h2></div><p>Bring your culture to life.<br/>Chọn một hoặc kết hợp nhiều hình thức.</p></div><div className="village-formats">{formats.map(format=><article key={format.letter} className="village-format"><span className="village-format-letter" aria-hidden="true">{format.letter}</span><div><p>{format.subtitle}</p><h3>{format.title}</h3><p>{format.description}</p></div></article>)}</div><p className="village-lead-note">Từ một hương vị quen thuộc đến một câu chuyện truyền cảm hứng — mỗi gian hàng là một cách để cùng nhau kết nối.</p></div></section>

      <section className="village-section village-shell" id="giai-thuong" aria-labelledby="village-awards-title"><div className="village-section-heading"><div><p className="village-eyebrow">03 / GIẢI THƯỞNG</p><h2 id="village-awards-title">Tôn vinh bản sắc.<br/><em>Lan tỏa kết nối.</em></h2></div><p>Tổng giá trị giải thưởng<br/><strong className="village-prize-total">2.000.000 VNĐ</strong></p></div><div className="village-awards"><article><Trophy size={28} aria-hidden="true"/><p>BAN GIÁM KHẢO BÌNH CHỌN</p><h3>Culture Impact Award</h3><strong>1.000.000 VNĐ</strong><p>Ấn tượng nhất về ý tưởng, cách thể hiện và khả năng kết nối. Do Ban Giám khảo chấm.</p></article><article><Trophy size={28} aria-hidden="true"/><p>ĐẠI BIỂU BÌNH CHỌN</p><h3>Impactors’ Choice Award</h3><strong>1.000.000 VNĐ</strong><p>Gian hàng được đại biểu yêu thích nhất. Mỗi đại biểu một lượt bình chọn hợp lệ.</p></article></div>
        <div className="village-scoring"><h3>Tiêu chí chấm điểm <span>(đề xuất) · 100 điểm</span></h3><dl>{[['40','Ý tưởng và thông điệp'],['30','Tính sáng tạo trong cách thể hiện'],['30','Khả năng tương tác và kết nối đại biểu']].map(([score,label])=><div key={label}><dt>{label}</dt><dd>{score}<small>điểm</small></dd></div>)}</dl></div>
      </section>
      <section className="village-closing village-shell"><p className="village-eyebrow">VIETNAM CULTURE VILLAGE</p><h2>Local Roots,<br/><em>Shared Impact.</em></h2><p>Hẹn gặp tại Culture Night, chiều tối ngày 15/01/2027.<br/>Wyndham Grand Vedana, Ninh Bình.</p><div><Link className="button gold" href="/17SDGs-COSTUME-RUNWAY">Đăng ký cho Chi hội <ArrowUpRight size={17}/></Link><a className="village-text-link" href="https://zalo.me/g/n8pywouh0nfzcylfoe0r" target="_blank" rel="noopener noreferrer">Cập nhật thông tin sự kiện <ArrowUpRight size={17}/></a><Link className="village-text-link" href="/dang-ky">Đăng ký tham dự NYC 2027 <ArrowUpRight size={16}/></Link></div></section>
    </main>
    <footer className="village-footer village-shell"><span>© 2027 JCI Vietnam New Year Convention</span><Link href="/">Về trang sự kiện NYC 2027 <ArrowUpRight size={15}/></Link></footer>
  </div>;
}
