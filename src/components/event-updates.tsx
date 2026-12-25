import { EVENT_ZALO_URL } from '@/lib/event-updates';
import { MessageCircle } from './icon';

export default function EventUpdates({ en = false }: { en?: boolean }) {
  return <aside className="event-updates" aria-label={en ? 'Event updates' : 'Cập nhật sự kiện'}>
    <MessageCircle size={25} aria-hidden="true" />
    <div><h3>{en ? 'Stay connected with NYC 2027' : 'Cập nhật thông tin NYC 2027'}</h3><p>{en ? 'Join the event Zalo group for program updates and announcements from the organising committee.' : 'Tham gia nhóm Zalo sự kiện để nhận cập nhật lịch trình và thông báo từ Ban tổ chức.'}</p></div>
    <a className="button navy" href={EVENT_ZALO_URL} target="_blank" rel="noopener noreferrer">{en ? 'Join the Zalo group ↗' : 'Tham gia nhóm Zalo ↗'}</a>
  </aside>;
}
