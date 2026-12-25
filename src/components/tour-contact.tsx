import { upcomingTours } from '@/lib/event-updates';

export default function TourContact({ tourId, en = false }: { tourId: string; en?: boolean }) {
  const tour = upcomingTours.find(tour => tour.id === tourId);
  if (!tour) return null;
  return <small className="tour-contact">
    <a href={tour.infoUrl} target="_blank" rel="noopener noreferrer">{en ? 'View tour information ↗' : 'Xem thông tin tour ↗'}</a>
    <span>{en ? 'Contact' : 'Liên hệ'}: {tour.contact.name} · <a href={`tel:${tour.contact.phone}`}>{tour.contact.phone}</a></span>
  </small>;
}
