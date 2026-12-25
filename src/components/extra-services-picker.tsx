'use client';
import { money } from '@/lib/event';
import { extraServices, extraLines, type ExtraQuantities, type ExtraService } from '@/lib/resort-services';

export default function ExtraServicesPicker({ group, value, onChange, en = false }: { group: ExtraService['group']; value: ExtraQuantities; onChange: (value: ExtraQuantities) => void; en?: boolean }) {
  return <div className="extra-services-picker">
    {group.startsWith('stay') && <p className="registration-help">{en ? 'Extra guests in the same room/villa: ages 6–11: 400,000 VND/night; ages 12+: 600,000 VND/night. Enter only guests charged a supplement.' : 'Người ở thêm trong phòng/villa: 6–11 tuổi 400.000đ/trẻ/đêm; từ 12 tuổi 600.000đ/người/đêm. Chỉ nhập người tính phụ thu, chưa tính giá lưu trú tiêu chuẩn.'}</p>}
    {group.startsWith('tour') && <p className="registration-help">{en ? 'Enter accompanying children separately from the standard-price tour participants. All children aged 0–4 join tours free, regardless of the number of children in an individual or group registration.' : 'Nhập trẻ đi cùng riêng với số người đã tính giá tour tiêu chuẩn. Tất cả trẻ 0–4 tuổi đều miễn phí vé tour, không giới hạn số trẻ trong đơn cá nhân hoặc đoàn.'}</p>}
    {group === 'resort' && <><h3 className="cart-section-title">{en ? 'Resort services' : 'Dịch vụ tại resort'}</h3><p className="registration-help">{en ? 'Mineral baths 07:00–19:00. Infants are not permitted in the mineral pools. Bicycles 08:00–19:00: first 30 minutes free, then 50,000 VND per bicycle per 30 minutes. Enter quantities for the whole order.' : 'Tắm khoáng 07:00–19:00; trẻ sơ sinh không được xuống bể. Xe đạp 08:00–19:00: miễn phí 30 phút đầu, sau đó 50.000đ/30 phút/xe. Nhập số lượng cho cả đơn.'}</p></>}
    <div className="extra-service-grid">{extraServices.filter(item => item.group === group).map(item => <label className="field" key={item.id}>{en ? item.en : item.name}<small>{money(item.price)} / {en ? item.unitEn : item.unit}</small><input type="number" min={0} max={item.max ?? 1000} step={1} required inputMode="numeric" value={Number.isNaN(value[item.id]) ? '' : value[item.id] ?? 0} onChange={event => onChange({ ...value, [item.id]: event.target.value === '' ? NaN : Number(event.target.value) })} /><small>{money(item.price * (Number.isFinite(value[item.id]) ? value[item.id] : 0))}</small></label>)}</div>
  </div>;
}

export function ExtraServicesSummary({ value, en = false }: { value?: ExtraQuantities; en?: boolean }) {
  return <>{extraLines(value, en).map(line => <div key={line.id}><dt>{line.name}<small>{line.quantity} {line.unit} × {money(line.price)}</small></dt><dd>{money(line.total)}</dd></div>)}</>;
}
