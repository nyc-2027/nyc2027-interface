'use client';
import { LocalizedLink as Link } from './locale-provider';
import { useLocale } from './locale-provider';
import TourResources from './tour-resources';
import HeritageMarquee from './heritage-marquee';
import ResortExplorer from './resort-explorer';
import { CalendarDays, MapPin } from './icon';

type Photo = { image: string; title: string; description: string };

function PhotoCard({ image, title, description }: Photo) {
  const { t } = useLocale();
  return (
    <figure className="experience-photo">
      <img src={`/images/${image}`} alt={t(title)} loading="lazy" />
      <figcaption>
        <h3>{title}</h3>
        <p>{t(description)}</p>
      </figcaption>
    </figure>
  );
}

export default function EventExperiences() {
  const { t, locale } = useLocale();
  return <>
    <section className="section experience-section" id="golf">
      <div className="container">
        <div className="experience-heading">
          <p className="eyebrow mint">GOLF TOURNAMENT</p>
          <h2>{t("Giữa đồi xanh Tràng An,")}<br /><em>{t("kết nối qua từng cú đánh.")}</em></h2>
          <p>{t("Gặp gỡ những người bạn đồng hành trên sân golf, giữa hồ nước và những dải đồi xanh của Ninh Bình.")}</p>
          <div className="experience-meta">
            <span><CalendarDays size={17} />12:00 · 15/01/2027</span>
            <span><MapPin size={17} />{t("Tràng An Golf & Resort")}</span>
          </div>
        </div>
        <div className="experience-grid two-columns">
          <PhotoCard image="golf-champion.jpg" title={t("Sân Champion")} description={t("Không gian giao hữu giữa thiên nhiên Tràng An.")} />
          <PhotoCard image="golf-panorama.jpg" title={t("Toàn cảnh Tràng An Golf")} description={t("Hồ nước, đồi xanh và những đường fairway.")} />
        </div>
        <div className="experience-action"><Link href="/dang-ky" className="button gold">{t("Đăng ký Golf Tournament")}</Link></div>
      </div>
    </section>

    <section className="section pickleball-section">
      <div className="container pickleball-layout">
        <img src="/images/giai_pickleball.jpg" alt="Impactor Pickleball Cup · NYC 2027" loading="lazy" />
        <div>
          <p className="eyebrow mint">IMPACTOR PICKLEBALL CUP</p>
          <h2>{t("Mỗi cú đánh,")}<br /><em>{t("một kết nối mới.")}</em></h2>
          <p>{t("Khép lại hành trình NYC 2027 bằng những trận đấu giao hữu và tinh thần gắn kết của cộng đồng JCI.")}</p>
          <dl className="experience-details">
            <div><dt>{t("Thời gian")}</dt><dd>{locale === 'en' ? '08:00 · Sunday, 17 January 2027' : '08:00 · Chủ Nhật, 17/01/2027'}</dd></div>
            <div><dt>{t("Địa điểm")}</dt><dd>{t('Khu Wyndham Grand Vedana')}</dd></div>
            <div><dt>{t("Thông tin tham gia")}</dt><dd>{t("Thể thức và hướng dẫn đăng ký sẽ được BTC cập nhật.")}</dd></div>
          </dl>
          <a href="#lich-trinh" className="button glass">{t("Xem lịch trình hoạt động")}</a>
        </div>
      </div>
    </section>

    <ResortExplorer />

    <section className="section heritage-section" id="diem-den">
      <div className="container">
        <div className="section-heading"><div><p className="eyebrow blue">{t("ĐỊA ĐIỂM THAM QUAN")}</p><h2>{t("Ninh Bình,")}<br /><em>{t("chạm miền di sản.")}</em></h2></div><p className="heading-description">{t("Gợi ý khám phá trong chuyến đi.")}<br />{t("Tuyến tour cụ thể sẽ được BTC thông báo.")}</p></div>
        <TourResources en={locale === 'en'} />
        <HeritageMarquee>
          {[
            { image: 'trang-an.jpg', title: t("Tràng An"), description: t("Lên thuyền giữa núi đá vôi và dòng nước xanh.") },
            { image: 'tam-coc.jpg', title: t("Tam Cốc"), description: t("Sông nước, ruộng lúa và những dãy núi đá.") },
            { image: 'bai-dinh.jpg', title: t("Bái Đính"), description: t("Khám phá không gian kiến trúc và văn hóa tâm linh.") },
            { image: 'hang-mua.jpg', title: t("Hang Múa"), description: t("Ngắm cảnh núi non Ninh Bình từ trên cao.") },
            { image: 'hoa-lu.jpg', title: t("Cố đô Hoa Lư"), description: t("Tìm về những dấu tích thời Đinh – Tiền Lê.") },
            { image: 'cuc-phuong.jpg', title: t("Cúc Phương"), description: t("Đi giữa màu xanh của rừng quốc gia.") },
          ].map(photo => <PhotoCard key={photo.title} {...photo} />)}
        </HeritageMarquee>
      </div>
    </section>
  </>;
}
