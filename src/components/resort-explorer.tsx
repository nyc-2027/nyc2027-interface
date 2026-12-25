'use client';

import { useEffect, useRef, useState } from 'react';
import { resortGroups } from '@/lib/resort';
import { LocalizedLink as Link, useLocale } from './locale-provider';
import { X, ChevronDown } from './icon';
import './resort-explorer.css';
import ResortPolicy from './resort-policy';

export default function ResortExplorer() {
  const { locale } = useLocale();
  const en = locale === 'en';
  const [groupIndex, setGroup] = useState(0);
  const [placeIndex, setPlace] = useState(0);
  const [photoIndex, setPhoto] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const group = resortGroups[groupIndex];
  const place = group.places[placeIndex];
  const photo = place.photos[photoIndex];

  useEffect(() => {
    const followAnchor = () => {
      if (window.location.hash === '#khong-gian') { setGroup(2); setPlace(0); setPhoto(0); }
    };
    followAnchor();
    window.addEventListener('hashchange', followAnchor);
    return () => window.removeEventListener('hashchange', followAnchor);
  }, []);

  const movePhoto = (offset: number) => setPhoto(current => (current + offset + place.photos.length) % place.photos.length);

  return <section className="section resort-explorer" id="luu-tru" aria-labelledby="resort-title">
    <div className="container">
      <header className="resort-intro">
        <img src="/images/resort-overview.jpg" alt={en ? 'Wyndham Grand Vedana beside the lake and mountains' : 'Wyndham Grand Vedana bên hồ và núi xanh'} loading="lazy" width={1600} height={900} />
        <div className="resort-intro-copy">
          <p>Wyndham Grand Vedana Ninh Bình</p>
          <h2 id="resort-title">{en ? 'Stay for the gathering.' : 'Ở lại giữa thiên nhiên.'}<br />{en ? 'Discover a little more.' : 'Khám phá nhiều hơn.'}</h2>
          <p>{en ? 'A room to rest, a table to gather around, a lake to explore. Discover the spaces that surround your NYC 2027 journey.' : 'Một căn phòng để nghỉ, một bàn tiệc để hội ngộ, một mặt hồ để khám phá. Những không gian làm nên hành trình NYC 2027 của bạn.'}</p>
        </div>
      </header>

      <div id="khong-gian" className="resort-browser">
        <nav className="resort-categories" aria-label={en ? 'Explore the resort' : 'Khám phá các tiện ích resort'}>
          {resortGroups.map((item, index) => <button key={item.id} type="button" aria-pressed={index === groupIndex} onClick={() => { setGroup(index); setPlace(0); setPhoto(0); }}>{item.name[locale]}</button>)}
        </nav>
        <div className="resort-places" aria-label={en ? 'Choose a space' : 'Chọn không gian'}>
          {group.places.map((item, index) => <button key={item.name.en} type="button" aria-pressed={index === placeIndex} onClick={() => { setPlace(index); setPhoto(0); }}>{item.name[locale]}</button>)}
        </div>

        <div className="resort-feature" key={place.name.en}>
          <div className="resort-gallery">
            <figure className="resort-main-photo">
              <button type="button" onClick={() => dialog.current?.showModal()} aria-label={`${en ? 'Enlarge photo' : 'Phóng to ảnh'}: ${photo.caption[locale]}`}>
                <img src={`/images/${photo.file}`} alt={photo.caption[locale]} loading="lazy" width={1600} height={1100} style={photo.file === 'resort-lounge.jpg' ? { objectFit: 'contain' } : undefined} />
                <span className="resort-enlarge">{en ? 'View photo' : 'Xem ảnh lớn'} ⤢</span>
              </button>
              <figcaption><span>{photo.caption[locale]}</span><span>{photoIndex + 1} / {place.photos.length}</span></figcaption>
            </figure>
            {place.photos.length > 1 && <div className="resort-thumbnails">
              {place.photos.map((item, index) => <button type="button" key={item.file} aria-pressed={index === photoIndex} aria-label={item.caption[locale]} onClick={() => setPhoto(index)}>
                <img src={`/images/${item.file}`} alt="" loading="lazy" width={180} height={120} />
              </button>)}
            </div>}
          </div>
          <div className="resort-feature-copy" aria-live="polite" aria-atomic="true">
            <p className="resort-category-label">{group.name[locale]}</p>
            <h3>{place.name[locale]}</h3>
            <p className="resort-description">{place.description[locale]}</p>
            <ul>{place.facts.map(fact => <li key={fact.en}>{fact[locale]}</li>)}</ul>
            <div className="resort-benefit-note"><span>{en ? 'For your visit' : 'Thông tin tham dự'}</span><p>{place.note[locale]}</p></div>
            <Link href="/dang-ky" className="resort-book-link">{en ? 'View registration options' : 'Xem lựa chọn đăng ký'} <ChevronDown size={16} /></Link>
          </div>
        </div>
        <ResortPolicy en={en} />
        <p className="resort-photo-note">{en ? 'Photos provided by the resort. Room types and event arrangements are subject to confirmation by the COC.' : 'Hình ảnh do resort cung cấp. Hạng phòng và bố trí chương trình cụ thể được BTC xác nhận.'}</p>
      </div>
    </div>
    <dialog className="resort-lightbox" ref={dialog} aria-label={en ? 'Resort photo gallery' : 'Bộ ảnh resort'} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }} onKeyDown={event => { if (event.key === 'ArrowRight') { event.preventDefault(); movePhoto(1); } if (event.key === 'ArrowLeft') { event.preventDefault(); movePhoto(-1); } }}>
      <button type="button" className="resort-lightbox-close" onClick={() => dialog.current?.close()} aria-label={en ? 'Close gallery' : 'Đóng bộ ảnh'}><X size={24} /></button>
      <img src={`/images/${photo.file}`} alt={photo.caption[locale]} />
      <div className="resort-lightbox-controls"><button type="button" disabled={place.photos.length < 2} onClick={() => movePhoto(-1)} aria-label={en ? 'Previous photo' : 'Ảnh trước'}>←</button><p>{photo.caption[locale]}<small>{photoIndex + 1} / {place.photos.length}</small></p><button type="button" disabled={place.photos.length < 2} onClick={() => movePhoto(1)} aria-label={en ? 'Next photo' : 'Ảnh tiếp'}>→</button></div>
    </dialog>
  </section>;
}
