'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import TravelModeSelector from './travel-mode-selector';
import Payment from './payment';
import { register, restoreBooking, type Booking } from '@/lib/registration-client';
import { jciChapters } from '@/lib/chapters';
import { addonsForMode, serviceQuantity, calculateTotal, programPrice, programTicketNames, currentTier, servicesForMode, money, type ProgramTicket, type Addon, type MemberType, type Order, type Tier, type TravelMode } from '@/lib/event';
import { Check, ShieldCheck, ShoppingBag } from './icon';
type Guest = { name: string; phone: string; handicap: string };
const emptyGuest = (): Guest => ({ name: '', phone: '', handicap: '' });
const packages = [
  { id: 'combo1', name: 'Combo 1 · Vé + xe', description: 'Culture + Gala Night · xe khứ hồi Hà Nội', addons: ['bus'] },
  { id: 'combo2', name: 'Combo 2 · Trọn gói', description: 'Culture + Gala Night · xe khứ hồi Hà Nội · 2 đêm Wyndham (phòng ghép 2, ăn sáng)', addons: ['bus', 'stay15', 'stay16'] },
] as const;
type PackageChoice = typeof packages[number]['id'] | 'custom';
const stepNames = ['Chọn gói', 'Hoạt động', 'Thông tin & tổng kết', 'Thanh toán'];
const stepTitles = ['Chọn gói tham dự', 'Thêm hoạt động cho hành trình', 'Thông tin và tổng kết đơn', 'Hoàn tất đăng ký'];
function highlight(field: HTMLElement) {
  field.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  field.focus({ preventScroll: true }); field.classList.remove('field-attention');
  void field.offsetWidth; field.classList.add('field-attention');
  field.setAttribute('aria-invalid', 'true');
  field.addEventListener('input', () => { field.classList.remove('field-attention'); field.removeAttribute('aria-invalid'); }, { once: true });
}
export default function Registration() {
  const [memberChapter, setMemberChapter] = useState('');
  const [member, setMember] = useState<MemberType>('member');
  const [travelMode, setTravelMode] = useState<TravelMode>('individual');
  const [ticketCount, setTicketCount] = useState(8);
  const quantity = travelMode === 'group' ? ticketCount : 1;
  const [choices, setChoices] = useState<string[]>([]);
  const [packageChoice, setPackageChoice] = useState<PackageChoice | null>(null);
  const selected = servicesForMode(travelMode, choices);
  const [programTicket, setProgramTicket] = useState<ProgramTicket>('combo');
  const [tier, setTier] = useState<Tier>('priority');
  const [step, setStep] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [representative, setRepresentative] = useState({ ...emptyGuest(), email: '', chapter: '', note: '' });
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const availableAddons = addonsForMode(travelMode);
  const selectedAddons = availableAddons.filter(item => selected.includes(item.id));
  const baseServices = selectedAddons.filter(item => item.category !== 'experience');
  const matchingPackage = packageChoice === 'custom' && programTicket === 'combo'
    ? packages.find(pack => pack.addons.length === baseServices.length && pack.addons.every(id => selected.includes(id)))
    : undefined;
  const packageName = packages.find(pack => pack.id === packageChoice)?.name || 'Tự chọn từng mục';
  const total = calculateTotal(tier, member, selected, quantity, programTicket);
  const golf = selected.includes('golf');
  useEffect(() => { setTier(currentTier()); const saved = restoreBooking(false); if (saved) { setBooking(saved); setStep(3); } }, []);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepHeading.current?.focus({ preventScroll: true });
    stepHeading.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [step]);
  function goToStep(value: number) { setError(''); setTier(currentTier()); setStep(value); }
  function choosePackage(value: PackageChoice) {
    setPackageChoice(value); setError('');
    const pack = packages.find(item => item.id === value);
    if (!pack) return;
    setProgramTicket('combo');
    setChoices(previous => [...previous.filter(id => availableAddons.some(item => item.id === id && item.category === 'experience')), ...pack.addons]);
  }
  function toggle(id: string) {
    setChoices(previous => {
      if (previous.includes(id)) return previous.filter(value => value !== id);
      return [...previous, id];
    });
  }
  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    const field = event.currentTarget.querySelector<HTMLElement>('input:invalid, select:invalid, textarea:invalid');
    if (field) { setError('Vui lòng kiểm tra các trường bắt buộc được đánh dấu đỏ.'); highlight(field); return false; }
    return true;
  }
  function next(event: FormEvent<HTMLFormElement>) {
    if (!validate(event)) return;
    if (step === 0 && selected.some(id => id.startsWith('villa')) && quantity < 8) { setError('Villa yêu cầu đoàn tối thiểu 8 người.'); highlight(document.getElementById('ticket-count')!); return; }
    goToStep(step + 1);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    if (!validate(event) || busy) return;
    const order: Order = { id: '', programTicket, ...representative, chapter: member === 'member' ? memberChapter : representative.chapter, quantity, handicap: golf ? representative.handicap : undefined, travelMode, member, tier, addons: selected, total, status: 'pending', createdAt: '' };
    setBusy(true);
    try { const saved = await register(order); setBooking(saved); goToStep(3); }
    catch { setError('Chưa lưu được đăng ký. Vui lòng kiểm tra thông tin và thử lại.'); }
    finally { setBusy(false); }
  }
  const repField = (key: keyof typeof representative, value: string) => setRepresentative(previous => ({ ...previous, [key]: value }));
  function addonRow(item: Addon, night?: string) { return <label className="cart-addon" key={item.id}><input type={night ? "radio" : "checkbox"} name={night ? `stay-${night}` : undefined} checked={selected.includes(item.id)} onChange={() => night ? chooseStay(night, item.id) : toggle(item.id)} /><span>{item.name}<small>{item.detail}{item.id.startsWith('villa') && quantity < 8 ? ' · Yêu cầu tối thiểu 8 người' : ''}</small></span><strong className="addon-price">{travelMode === 'group' && item.price > 0 && <small className="addon-calculation">{money(item.price)} × {serviceQuantity(item.id, quantity)} {item.id.startsWith('villa') ? 'căn' : 'người'} =</small>}{item.price === 0 ? 'Miễn phí' : money(item.price * serviceQuantity(item.id, quantity))}</strong></label>; }
  function chooseStay(night: string, id: string) { setChoices(previous => [...previous.filter(value => value !== `stay${night}` && value !== `villa${night}`), ...(id ? [id] : [])]); }
  function totalSummary() { return <div className="cart-total" aria-live="polite"><span>Tổng cộng <small>{quantity} người tham dự · {packageChoice ? packageName : 'Chưa chọn gói'}</small></span><strong>{packageChoice ? money(total) : '—'}</strong></div>; }
  return <section className="registration-card domestic-registration" aria-labelledby="registration-title">
    <div className="modal-header"><div><p className="eyebrow blue">{step < 3 ? `BƯỚC ${step + 1}/3 · ĐĂNG KÝ THAM DỰ` : 'HẸN GẶP BẠN TẠI NINH BÌNH'}</p><h2 id="registration-title" ref={stepHeading} tabIndex={-1}>{stepTitles[step]}</h2></div></div>
    <ol className="registration-steps domestic-steps" aria-label="Tiến trình đăng ký">{stepNames.map((label, index) => <li className={step >= index ? 'active' : ''} aria-current={step === index ? 'step' : undefined} key={label}><b>{step > index ? <Check size={13} /> : index + 1}</b>{label}</li>)}</ol>
    <div className="demo-notice"><ShieldCheck size={19} /><span>Đăng ký được lưu an toàn. BTC xác nhận thanh toán sau khi đối soát.</span></div>
    {step === 0 && <form key="packages" className="registration-content" noValidate onSubmit={next}>
      <TravelModeSelector value={travelMode} onChange={mode => { setTravelMode(mode); setError(''); }} />
      {travelMode === 'group' && <label className="field">Số vé cho cả đoàn *<input id="ticket-count" type="number" min={1} max={1000} step={1} required value={ticketCount || ''} onChange={e => setTicketCount(Number(e.target.value))} /><small>Khách sạn tính theo người. Villa chỉ dành cho đoàn từ 8 người, tối đa 8 người/căn.</small></label>}
      <label className="field">Đối tượng tham dự<select value={member} onChange={e => setMember(e.target.value as MemberType)}><option value="member">JCI Member</option><option value="non-member">Non-member</option></select></label>
      {member === 'member' && <label className="field mt-4">Chapter JCI *<select id="jci-chapter" required value={memberChapter} onChange={e => setMemberChapter(e.target.value)}><option value="">Chọn Chapter JCI của bạn</option>{jciChapters.map(chapter => <option key={chapter}>{chapter}</option>)}</select></label>}
      <fieldset className="registration-packages"><legend>Chọn gói tham dự</legend><p className="registration-help">Chọn nhanh một combo hoặc tự chọn vé, xe và lưu trú theo nhu cầu.</p>
        {packages.map(pack => <label className={`registration-package ${packageChoice === pack.id ? 'selected' : ''}`} key={pack.id}>
          <input type="radio" name="attendance-package" required value={pack.id} checked={packageChoice === pack.id} onChange={() => choosePackage(pack.id)} />
          <span><strong>{pack.name}</strong><span>{pack.description}</span><span className="registration-package-price">{money(calculateTotal(tier, member, [...pack.addons]))}<small>/ người</small></span></span>
        </label>)}
        <label className={`registration-package ${packageChoice === 'custom' ? 'selected' : ''}`}><input type="radio" name="attendance-package" required value="custom" checked={packageChoice === 'custom'} onChange={() => choosePackage('custom')} /><span><strong>Tự chọn từng mục</strong><span>Vé từng đêm, tự di chuyển, ở villa hoặc chỉ lưu trú một đêm.</span><span className="registration-package-price">Từ {money(Math.min(programPrice(tier, member, 'culture'), programPrice(tier, member, 'gala')))}<small>/ người</small></span></span></label>
      </fieldset>
      <p className="registration-help">Giá {tier === 'priority' ? 'Priority Impactor · đến hết 20/12/2026' : 'Impactor · từ 21/12/2026'}. Giá combo là tổng vé và các dịch vụ đi kèm.</p>
      {packageChoice === 'custom' && <div className="custom-package-options">
        <fieldset className="program-ticket-options"><legend>Vé tham dự chương trình</legend>{(['combo', 'culture', 'gala'] as ProgramTicket[]).map(ticket => <label className={`cart-addon ${programTicket === ticket ? 'ticket-selected' : ''}`} key={ticket}><input type="radio" name="program-ticket" value={ticket} checked={programTicket === ticket} onChange={() => setProgramTicket(ticket)} /><span>{programTicketNames[ticket]}<small>{ticket === 'combo' ? 'Hai đêm chương trình + tiệc tối mỗi đêm + quà tặng' : 'Chương trình và tiệc tối của đêm tương ứng'}</small></span><strong className="addon-price">{quantity > 1 && <small className="addon-calculation">{money(programPrice(tier, member, ticket))} × {quantity} người =</small>}{money(programPrice(tier, member, ticket) * quantity)}</strong></label>)}<p className="showcase-note">Vé chương trình không bao gồm ăn sáng, ăn trưa, phòng/villa, di chuyển, tour, golf và dịch vụ mua thêm.</p></fieldset>
        <fieldset className="service-day-group"><legend>Di chuyển</legend>{availableAddons.filter(item => item.category === 'transport').map(item => addonRow(item))}<p className="registration-help">Xe khứ hồi Hà Nội – Ninh Bình. Bỏ chọn nếu bạn tự di chuyển.</p></fieldset>
        {(['15', '16'] as const).map(day => <fieldset className="accommodation-night" key={day}><legend>Lưu trú đêm {day}/01</legend><p>Chọn một loại lưu trú cho đêm này.</p><label className="stay-none"><input type="radio" name={`stay-${day}`} checked={!selected.includes(`stay${day}`) && !selected.includes(`villa${day}`)} onChange={() => chooseStay(day, '')} /> Không đăng ký lưu trú</label>{availableAddons.filter(item => item.day === day && item.category === 'stay').map(item => addonRow(item, day))}</fieldset>)}
        {matchingPackage && <div className="package-match-notice" role="status"><strong>Lựa chọn của bạn giống {matchingPackage.name}.</strong><p>Vé, xe và lưu trú đang chọn tương đương combo này. Bạn có thể chuyển sang combo để xem gọn hơn.</p><button className="button navy" type="button" onClick={() => choosePackage(matchingPackage.id)}>Chuyển sang {matchingPackage.id === 'combo1' ? 'Combo 1' : 'Combo 2'}</button></div>}
      </div>}
      <p className="registration-next-note">Golf, tour, pickleball, tắm khoáng và các sự kiện miễn phí được chọn ở bước tiếp theo, áp dụng cho cả 3 lựa chọn.</p>
      {totalSummary()}
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button navy full" type="submit">Tiếp tục · Chọn hoạt động</button>
    </form>}
    {step === 1 && <form key="activities" className="registration-content" noValidate onSubmit={next}>
      <div className="registration-selection"><strong>{packageName}</strong><span>{quantity} người · {programTicketNames[programTicket]}</span><button className="back-link" type="button" onClick={() => goToStep(0)}>Đổi gói hoặc dịch vụ</button></div>
      <p className="registration-help">Các hoạt động đều không bắt buộc. Bạn có thể bỏ qua bước này.{travelMode === 'group' ? ` Dịch vụ được chọn áp dụng cho toàn bộ ${quantity} người trong đoàn.` : ''}</p>
      {(['15', '16', '17'] as const).map(day => <fieldset className="service-day-group" key={day}><legend>Ngày {day}/01/2027</legend><div className="cart-addon-list">{availableAddons.filter(item => item.day === day && item.category === 'experience').map(item => addonRow(item))}</div>{day === '15' && golf && selected.includes('ga01') && <p className="schedule-warning" role="status">Golf và JCI Vietnam General Assembly 01 cùng diễn ra chiều 15/01. Vui lòng cân nhắc lịch tham dự; bạn vẫn có thể giữ cả hai lựa chọn cho đoàn.</p>}</fieldset>)}
      <fieldset className="service-day-group"><legend>Hoạt động không gắn ngày</legend>{availableAddons.filter(item => !item.day && item.category === 'experience').map(item => addonRow(item))}</fieldset>
      {totalSummary()}
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button navy full" type="submit">Tiếp tục · Thông tin & tổng kết</button>
      <button className="back-link" type="button" onClick={() => goToStep(0)}>Quay lại chọn gói</button>
    </form>}
    {step === 2 && <form key="details" className="registration-content" noValidate onSubmit={submit}>
      <p className="registration-help">{member === 'member' ? `JCI Member · ${memberChapter}` : 'Non-member'} · {quantity} vé <button className="registration-edit" type="button" disabled={busy} onClick={() => goToStep(0)}>Chỉnh sửa</button></p>
      <h3 className="cart-section-title">{travelMode === 'group' ? 'Thông tin người đại diện đoàn' : 'Thông tin người tham dự'}</h3>
      <div className="form-grid">
        <label className="field">Họ và tên *<input required pattern=".*\S.*" name="name" maxLength={120} autoComplete="name" value={representative.name} onChange={e => repField('name', e.target.value)} /></label>
        <label className="field">Số điện thoại *<input required type="tel" name="phone" pattern="[+0-9 \(\)\-]{8,30}" maxLength={30} autoComplete="tel" value={representative.phone} onChange={e => repField('phone', e.target.value)} /></label>
        <label className="field full-field">Email nhận xác nhận *<input required type="email" maxLength={180} autoComplete="email" value={representative.email} onChange={e => repField('email', e.target.value)} /></label>
        {golf && <label className="field">Handicap *<input type="number" required min={-10} max={54} step="0.1" value={representative.handicap} onChange={e => repField('handicap', e.target.value)} placeholder="Ví dụ: 12.5" /><small>Nhập Handicap hiện tại; có thể nhập số lẻ (ví dụ 12.5).</small></label>}
        {member !== 'member' && <label className="field">Đơn vị<input maxLength={120} value={representative.chapter} onChange={e => repField('chapter', e.target.value)} /></label>}
        <label className="field full-field">Ghi chú cho Ban tổ chức<textarea rows={3} maxLength={1000} value={representative.note} onChange={e => repField('note', e.target.value)} /></label>
      </div>
      <section className="registration-order-summary" aria-labelledby="order-summary-title"><div className="registration-summary-heading"><h3 id="order-summary-title"><ShoppingBag size={20} /> Tổng kết đơn đăng ký</h3><button className="registration-edit" type="button" disabled={busy} onClick={() => goToStep(0)}>Chỉnh sửa gói</button></div><p className="registration-help">{packageName} · {quantity} người tham dự</p><dl>
        <div><dt>{programTicketNames[programTicket]}<small>{money(programPrice(tier, member, programTicket))} × {quantity} người</small></dt><dd>{money(programPrice(tier, member, programTicket) * quantity)}</dd></div>
        {selectedAddons.map(item => <div key={item.id}><dt>{item.name}<small>{item.price === 0 ? 'Miễn phí' : `${money(item.price)} × ${serviceQuantity(item.id, quantity)} ${item.id.startsWith('villa') ? 'căn' : 'người'}`}</small></dt><dd>{item.price === 0 ? 'Miễn phí' : money(item.price * serviceQuantity(item.id, quantity))}</dd></div>)}
      </dl>{totalSummary()}<button className="registration-edit" type="button" disabled={busy} onClick={() => goToStep(1)}>Chỉnh sửa hoạt động</button></section>
      <label className="consent"><input type="checkbox" required />Tôi đồng ý để BTC lưu thông tin đăng ký của tôi và các thành viên đã đồng ý ủy quyền nhằm tổ chức sự kiện và đối soát thanh toán.</label>
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button navy full" type="submit" disabled={busy}>{busy ? 'Đang tạo đăng ký…' : 'Xác nhận đăng ký & thanh toán'}</button>
      <button className="back-link" type="button" disabled={busy} onClick={() => goToStep(1)}>Quay lại chọn hoạt động</button>
    </form>}
    {step === 3 && booking && <Payment booking={booking} />}
  </section>;
}
