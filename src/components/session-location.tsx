'use client';

import type { Session } from '@/lib/agenda';
import { useLocale } from './locale-provider';
import { MapPin } from './icon';

export default function SessionLocation({ session }: { session: Session }) {
  const { locale } = useLocale();
  const en = locale === 'en';
  if (session.venue === 'unannounced') return <p className="session-location">{en ? 'Location to be announced' : 'Địa điểm sẽ được công bố'}</p>;
  const name = session.venue === 'golf' ? 'Tràng An Golf & Resort'
    : session.venue === 'tour' ? 'Bái Đính – Tràng An'
    : session.venue === 'cuc-phuong' ? (en ? 'Cuc Phuong National Park' : 'Vườn quốc gia Cúc Phương')
    : 'Wyndham Grand Vedana Ninh Bình';
  const query = session.venue === 'tour' ? 'Bai Dinh Trang An Ninh Binh Vietnam' : name;
  return <details className="session-location">
    <summary><MapPin size={16} /><span>{name}</span><small>{en ? 'Map & transport' : 'Bản đồ & di chuyển'}</small></summary>
    <div className="session-location-content">
      <p>{session.venue
        ? (en ? 'Transport outside the resort is arranged by the organising committee.' : 'Ngoài khu nghỉ dưỡng: di chuyển bằng xe do BTC sắp xếp.')
        : (en ? 'Within Wyndham: travel by electric buggy.' : 'Trong nội khu Wyndham: di chuyển bằng xe điện.')}</p>
      {(session.venue === 'tour'||session.venue==='cuc-phuong') && <p>{en ? 'The meeting point will be announced by the organising committee.' : 'Điểm tập trung sẽ được BTC thông báo.'}</p>}
      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">{en ? 'Open Google Maps ↗' : 'Mở Google Maps ↗'}</a>
    </div>
  </details>;
}
