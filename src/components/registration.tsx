'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import TravelModeSelector from './travel-mode-selector';
import Payment from './payment';
import GroupTicketPicker from './group-ticket-picker';
import { register, restoreBooking, type Booking } from '@/lib/registration-client';
import ChapterSelect from './chapter-select';
import TransferPicker from './transfer-picker';
import TourContact from './tour-contact';
import TourResources from './tour-resources';
import ExtraServicesPicker, { ExtraServicesSummary } from './extra-services-picker';
import { activeExtras, countedServices, type ExtraQuantities } from '@/lib/resort-services';
import { transferLabels } from '@/lib/transfers';
import { upcomingTours } from '@/lib/event-updates';
import { EARLY_IMPACTOR_CREDIT, addonsForMode, serviceQuantity, calculateTotal, programPrice, programPricing, GROUP_COMBO_PROMOTIONS, GROUP_COMBO_PROMOTION_CUTOFF, GROUP_SINGLE_NIGHT_PROMOTIONS, GROUP_REGISTRATION_CLOSE_AT, GROUP_REGISTRATION_CLOSED_MESSAGE, groupRegistrationOpen, emptyTicketCounts, ticketCountTotal, paidProgramTickets, programTicketSummary, type TicketCounts, type PaidProgramTicket, programTicketNames, tierNames, currentTier, servicesForMode, money, type ProgramTicket, type Addon, type MemberType, type Order, type Tier, type TravelMode } from '@/lib/event';
import { Check, ShieldCheck, ShoppingBag } from './icon';
type Guest = { name: string; phone: string; handicap: string };
const emptyGuest = (): Guest => ({ name: '', phone: '', handicap: '' });
const stepNames = ['Chọn dịch vụ', 'Hoạt động', 'Thông tin & tổng kết', 'Thanh toán'];
const stepTitles = ['Chọn vé và dịch vụ', 'Thêm hoạt động cho hành trình', 'Thông tin và tổng kết đơn', 'Hoàn tất đăng ký'];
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
  const [extraQuantities, setExtraQuantities] = useState<ExtraQuantities>({});
  const [serviceCounts, setServiceCounts] = useState<ExtraQuantities>({});
  const [transfers, setTransfers] = useState<string[]>([]);
  const selected = servicesForMode(travelMode, choices);
  const extraServices = activeExtras(extraQuantities, selected);
  const activeServiceCounts = Object.fromEntries(Object.entries(serviceCounts).filter(([id]) => selected.includes(id)).map(([id, count]) => [id, Math.min(count, quantity)]));
  const selectedQuantity = (id: string) => activeServiceCounts[id] ?? serviceQuantity(id, quantity);
  const [earlyImpactor, setEarlyImpactor] = useState(false);
  const [groupEarlyCount, setGroupEarlyCount] = useState(0);
  const [groupTickets,setGroupTickets]=useState<TicketCounts>({combo:8,culture:0,gala:0});
  const [groupEarlyTickets,setGroupEarlyTickets]=useState<TicketCounts>(emptyTicketCounts);
  const assignedTickets=ticketCountTotal(groupTickets);
  const mixedTickets=travelMode==='group'?groupTickets:undefined;
  const mixedEarlyTickets=travelMode==='group'&&assignedTickets>0?groupEarlyTickets:undefined;
  const earlyCount = travelMode === 'group' ? assignedTickets>0?ticketCountTotal(groupEarlyTickets):Math.min(quantity, Math.max(0, groupEarlyCount)) : Number(earlyImpactor);
  const individualEarly = travelMode === 'individual' && earlyImpactor;
  const [programTicket, setProgramTicket] = useState<ProgramTicket>('combo');
  const [pricingDate, setPricingDate] = useState<Date|null>(null);
  const groupClosed = pricingDate !== null && !groupRegistrationOpen(pricingDate);
  const tier:Tier = earlyCount > 0 && earlyCount === quantity ? 'early' : pricingDate ? currentTier(pricingDate,programTicket) : 'priority';
  const effectivePricingDate = pricingDate ?? new Date('2026-12-31T00:00:00+07:00');
  const ticketPricing = (ticket:ProgramTicket) => programPricing(tier, member, ticket, mixedTickets&&ticket!=='none'?mixedTickets[ticket]:quantity, travelMode, mixedEarlyTickets&&ticket!=='none'?mixedEarlyTickets[ticket]:earlyCount, effectivePricingDate,quantity);
  const ticketSummary=programTicketSummary({programTicket,ticketCounts:mixedTickets,quantity});
  const ticketCalculation = (ticket:ProgramTicket) => ticketPricing(ticket).parts.map(part => `${money(part.price)} × ${part.quantity} người${part.early ? ' Early Impactor' : ''}`).join(' + ');
  const [step, setStep] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [representative, setRepresentative] = useState({ ...emptyGuest(), email: '', chapter: '', note: '' });
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const availableAddons = addonsForMode(travelMode);
  const selectedAddons = availableAddons.filter(item => selected.includes(item.id));
  const total = calculateTotal(tier, member, selected, quantity, programTicket, earlyCount > 0, earlyCount, travelMode, extraServices, activeServiceCounts, effectivePricingDate,mixedTickets,mixedEarlyTickets);
  const golf = selected.includes('golf');
  useEffect(() => {
    let timer:ReturnType<typeof setTimeout>|undefined;
    const refresh=()=>{
      clearTimeout(timer);const now=new Date();setPricingDate(now);
      const boundaries=[GROUP_COMBO_PROMOTION_CUTOFF,GROUP_REGISTRATION_CLOSE_AT].map(Date.parse).filter(time=>time>now.getTime());
      const remaining=boundaries.length?Math.min(...boundaries)-now.getTime():0;
      if(remaining>0)timer=setTimeout(refresh,Math.min(remaining,2147483647));
    };
    refresh();window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
    return()=>{clearTimeout(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  }, []);
  useEffect(() => { const saved = restoreBooking(false); if (saved) { setBooking(saved); setStep(3); } }, []);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    stepHeading.current?.focus({ preventScroll: true });
    stepHeading.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [step]);
  function goToStep(value: number) { setError(''); setPricingDate(new Date()); setStep(value); }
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
  function changeGroupSize(value:number){
    if(groupTickets.combo===ticketCount&&groupTickets.culture===0&&groupTickets.gala===0){
      setGroupTickets({...groupTickets,combo:value});setGroupEarlyTickets(previous=>({...previous,combo:Math.min(previous.combo,value)}));
    }
    setTicketCount(value);
  }
  function changeTicketCount(ticket:PaidProgramTicket,value:number){
    setGroupTickets(previous=>({...previous,[ticket]:value}));
    setGroupEarlyTickets(previous=>({...previous,[ticket]:Math.min(previous[ticket],value)}));
  }
  function validateGroupTickets(){
    if(travelMode==='group'&&assignedTickets!==0&&assignedTickets!==quantity){setError('Tổng số người đi combo, Culture Night lẻ và Gala Night lẻ phải bằng tổng số người trong đoàn.');highlight(document.getElementById('ticket-combo-count')!);return false;}
    return true;
  }
  function checkGroupOpen(event:FormEvent<HTMLFormElement>){
    const now=new Date();setPricingDate(now);
    if(travelMode==='group'&&!groupRegistrationOpen(now)){event.preventDefault();setStep(0);setError(GROUP_REGISTRATION_CLOSED_MESSAGE);return false;}
    return true;
  }
  function next(event: FormEvent<HTMLFormElement>) {
    if(!checkGroupOpen(event))return;
    if (!validate(event) || !validateGroupTickets()) return;
    if (step === 0 && selected.some(id => id.startsWith('villa')) && quantity < 8) { setError('Villa yêu cầu đoàn tối thiểu 8 người.'); highlight(document.getElementById('ticket-count')!); return; }
    goToStep(step + 1);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    if(!checkGroupOpen(event))return;
    if (!validate(event) || !validateGroupTickets() || busy) return;
    const order: Order = { id: '', extraServices, serviceCounts: activeServiceCounts, ...(mixedTickets?{ticketCounts:mixedTickets}:{}), ...(mixedEarlyTickets?{earlyTicketCounts:mixedEarlyTickets}:{}), earlyImpactor: earlyCount > 0, earlyImpactorCount: earlyCount, programTicket, ...representative, chapter: member === 'member' ? memberChapter : representative.chapter, quantity, handicap: golf ? representative.handicap : undefined, travelMode, member, tier, addons: selected, total, status: 'pending', createdAt: '' };
    setBusy(true);
    order.transfers = selected.includes('bus') ? transfers : [];
    try { const saved = await register(order); setBooking(saved); goToStep(3); }
    catch(error) { if(error instanceof Error&&error.message==='GROUP_REGISTRATION_CLOSED'){setPricingDate(new Date());setStep(0);setError(GROUP_REGISTRATION_CLOSED_MESSAGE);}else setError('Chưa lưu được đăng ký. Vui lòng kiểm tra thông tin và thử lại.'); }
    finally { setBusy(false); }
  }
  const repField = (key: keyof typeof representative, value: string) => setRepresentative(previous => ({ ...previous, [key]: value }));
  function addonRow(item: Addon, night?: string) {
    const count = selectedQuantity(item.id);
    const tour = item.id === 'tour15' || item.id === 'tour16';
    const villa = item.id.startsWith('villa');
    return <div key={item.id}>
      <label className="cart-addon"><input type={night ? 'radio' : 'checkbox'} name={night ? `stay-${night}` : undefined} checked={selected.includes(item.id)} onChange={() => night ? chooseStay(night, item.id) : toggle(item.id)} /><span>{item.name}<small>{item.detail}{item.id.startsWith('villa') && quantity < 8 ? ' · Yêu cầu tối thiểu 8 người' : ''}</small></span><strong className="addon-price">{item.price > 0 && <small className="addon-calculation">{money(item.price)} × {count} {item.id.startsWith('villa') ? 'căn' : 'người'} =</small>}{item.price === 0 ? 'Miễn phí' : money(item.price * count)}</strong></label>
      {selected.includes(item.id) && (countedServices as readonly string[]).includes(item.id) && <label className="field service-count-field">{tour ? 'Số người tính giá tour tiêu chuẩn' : villa ? 'Số căn villa' : 'Số người tính giá lưu trú tiêu chuẩn'}<input type="number" min={tour ? 0 : 1} max={quantity} step={1} required value={Number.isFinite(count) ? count : ''} onChange={event => setServiceCounts(previous => ({ ...previous, [item.id]: event.target.value === '' ? NaN : Number(event.target.value) }))} /><small>{tour ? 'Chưa gồm trẻ nhập riêng bên dưới; tránh nhập trùng.' : 'Chưa gồm người ở thêm tính phụ thu bên dưới; tránh nhập trùng.'}</small></label>}
      {selected.includes(item.id) && tour && <ExtraServicesPicker group={item.id as 'tour15' | 'tour16'} value={extraQuantities} onChange={setExtraQuantities} />}
    </div>;
  }
  function chooseStay(night: string, id: string) { setChoices(previous => [...previous.filter(value => value !== `stay${night}` && value !== `villa${night}`), ...(id ? [id] : [])]); }
  function totalSummary() { return <div className="cart-total" aria-live="polite"><span>Tổng cộng <small>{quantity} người tham dự · {ticketSummary}</small></span><strong>{money(total)}</strong></div>; }
  return <section className="registration-card domestic-registration" aria-labelledby="registration-title">
    <div className="modal-header"><div><p className="eyebrow blue">{step < 3 ? `BƯỚC ${step + 1}/3 · ĐĂNG KÝ THAM DỰ` : 'HẸN GẶP BẠN TẠI NINH BÌNH'}</p><h2 id="registration-title" ref={stepHeading} tabIndex={-1}>{stepTitles[step]}</h2></div></div>
    <ol className="registration-steps domestic-steps" aria-label="Tiến trình đăng ký">{stepNames.map((label, index) => <li className={step >= index ? 'active' : ''} aria-current={step === index ? 'step' : undefined} key={label}><b>{step > index ? <Check size={13} /> : index + 1}</b>{label}</li>)}</ol>
    <div className="demo-notice"><ShieldCheck size={19} /><span>Đăng ký được lưu an toàn. BTC xác nhận thanh toán sau khi đối soát.</span></div>
    {step<3&&pricingDate&&<div className="registration-group-deadline" role={groupClosed&&travelMode==='group'?'alert':undefined}><p>{groupClosed?GROUP_REGISTRATION_CLOSED_MESSAGE:'Đăng ký đoàn đến hết 05/01/2027 (giờ Việt Nam).'}</p>{groupClosed&&travelMode==='group'&&<button type="button" className="back-link" disabled={busy} onClick={()=>{setTravelMode('individual');goToStep(0);}}>Chuyển sang đăng ký cá nhân</button>}</div>}
    {step === 0 && <form key="packages" className="registration-content" noValidate onSubmit={next}>
      {travelMode === 'individual' && <label className="cart-addon"><input type="checkbox" name="earlyImpactor" checked={earlyImpactor} disabled={busy} onChange={e => { setEarlyImpactor(e.target.checked); if (e.target.checked) setMember('member'); setPricingDate(new Date()); }} /><span>Tôi đã đăng ký Early Impactor<small>Giá ưu đãi hơn. Cọc đã thanh toán 699.000đ được trừ một lần cho cả đơn.</small></span><strong className="addon-price">−{money(EARLY_IMPACTOR_CREDIT)}</strong></label>}
      <TravelModeSelector groupClosed={groupClosed} value={travelMode} onChange={mode => { setTravelMode(mode); setError(''); }} />
      {travelMode === 'group' && <label className="field">Tổng số người trong đoàn *<input id="ticket-count" type="number" min={1} max={1000} step={1} required value={ticketCount || ''} onChange={e => changeGroupSize(Number(e.target.value))} /><small>Khách sạn tính theo người. Villa chỉ dành cho đoàn từ 8 người, tối đa 8 người/căn.</small></label>}
      {travelMode === 'group' && assignedTickets===0 && <label className="field">Số người đã đăng ký Early Impactor<input id="early-impactor-count" type="number" required min={0} max={quantity} step={1} value={groupEarlyCount} onChange={event => { setGroupEarlyCount(Number(event.target.value)); setPricingDate(new Date()); }} /><small>Trong tổng {quantity} người: {earlyCount} người Early Impactor. Khấu trừ {money(EARLY_IMPACTOR_CREDIT)} × {earlyCount} người = {money(EARLY_IMPACTOR_CREDIT * earlyCount)}. Vé Early giữ giá ưu đãi riêng.</small></label>}
      <label className="field">Đối tượng tham dự<select disabled={individualEarly} value={member} onChange={e => setMember(e.target.value as MemberType)}><option value="member">JCI Member</option>{!individualEarly && <option value="non-member">Non-member</option>}</select></label>
      {member === 'member' && <label className="field mt-4">Chapter JCI *<ChapterSelect id="jci-chapter" required value={memberChapter} onChange={setMemberChapter}/></label>}
      <p className="registration-help">Giá {tierNames[tier]}{tier === 'early' ? ' · dành cho người đã đăng ký Early Impactor' : tier === 'priority' ? ' · đến hết 25/12/2026' : ' · từ 26/12/2026'}. Tự chọn vé, xe và lưu trú theo nhu cầu.</p>
      {travelMode === 'group' && <div className="registration-help"><strong>Ưu đãi vé theo tổng số người trong đoàn</strong>{GROUP_COMBO_PROMOTIONS.map(promotion=><p key={promotion.label}>{promotion.label}: {promotion.offers.map(offer=>`từ ${offer.minimum} người: ${money(offer.price)}/người`).join(' · ')}.</p>)}{GROUP_SINGLE_NIGHT_PROMOTIONS.map(promotion=><p key={promotion.label}>Vé lẻ {promotion.label.toLowerCase()}: {promotion.offers.map(offer=>`đoàn từ ${offer.minimum}: Culture Night ${money(offer.culture)}, Gala Night ${money(offer.gala)}/người`).join(' · ')}.</p>)}<p>Áp dụng cùng mức giá cho JCI Member và Non-member, theo giờ Việt Nam. Vé Early Impactor giữ giá {money(programPrice('early', member, 'combo'))}/người và khấu trừ cọc riêng.</p></div>}
      <div className="custom-package-options">
        {travelMode==='group'?<GroupTicketPicker quantity={quantity} counts={groupTickets} earlyCounts={groupEarlyTickets} onChange={changeTicketCount} onEarlyChange={setGroupEarlyTickets} pricing={ticketPricing} disabled={busy}/>:<fieldset className="program-ticket-options"><legend>Vé tham dự chương trình</legend>{(['none', 'combo', 'culture', 'gala'] as ProgramTicket[]).map(ticket => <label className={`cart-addon ${programTicket === ticket ? 'ticket-selected' : ''}`} key={ticket}><input type="radio" name="program-ticket" value={ticket} checked={programTicket === ticket} onChange={() => { setPricingDate(new Date()); setProgramTicket(ticket); }} /><span>{programTicketNames[ticket]}<small>{ticket === 'none' ? 'Chỉ đăng ký các dịch vụ và hoạt động theo nhu cầu' : ticket === 'combo' ? 'Hai đêm chương trình + tiệc tối mỗi đêm + quà tặng' : 'Chương trình và tiệc tối của đêm tương ứng'}</small></span><strong className="addon-price">{quantity > 1 && <small className="addon-calculation">{ticketCalculation(ticket)} =</small>}{money(ticketPricing(ticket).total)}</strong></label>)}<p className="showcase-note">Vé chương trình không bao gồm ăn sáng, ăn trưa, phòng/villa, di chuyển, tour, golf và dịch vụ mua thêm.</p></fieldset>}
        <fieldset className="service-day-group"><legend>Di chuyển</legend>{availableAddons.filter(item => item.category === 'transport').map(item => addonRow(item))}<p className="registration-help">Xe khứ hồi Hà Nội – Ninh Bình. Bỏ chọn nếu bạn tự di chuyển.</p>{selected.includes('bus') && <TransferPicker value={transfers} onChange={setTransfers}/>}</fieldset>
        {(['15', '16'] as const).map(day => <fieldset className="accommodation-night" key={day}><legend>Lưu trú đêm {day}/01</legend><p>Chọn một loại lưu trú cho đêm này.</p><label className="stay-none"><input type="radio" name={`stay-${day}`} checked={!selected.includes(`stay${day}`) && !selected.includes(`villa${day}`)} onChange={() => chooseStay(day, '')} /> Không đăng ký lưu trú</label>{availableAddons.filter(item => item.day === day && item.category === 'stay').map(item => addonRow(item, day))}{(selected.includes(`stay${day}`) || selected.includes(`villa${day}`)) && <ExtraServicesPicker group={`stay${day}`} value={extraQuantities} onChange={setExtraQuantities} />}</fieldset>)}
      </div>
      <p className="registration-next-note">Golf, tour, pickleball, tắm khoáng và các sự kiện miễn phí được chọn ở bước tiếp theo.</p>
      {totalSummary()}
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button navy full" type="submit" disabled={travelMode==='group'&&groupClosed}>Tiếp tục · Chọn hoạt động</button>
    </form>}
    {step === 1 && <form key="activities" className="registration-content" noValidate onSubmit={next}>
      <div className="registration-selection"><strong>Vé và dịch vụ đã chọn</strong><span>{quantity} người · {ticketSummary}</span><button className="back-link" type="button" onClick={() => goToStep(0)}>Đổi vé hoặc dịch vụ</button></div>
      <p className="registration-help">Các hoạt động đều không bắt buộc. Bạn có thể bỏ qua bước này.{travelMode === 'group' ? ` Dịch vụ mặc định áp dụng cho ${quantity} người; tour, phụ thu và dịch vụ resort có số lượng riêng.` : ''}</p>
      <TourResources compact />
      {(['15', '16', '17'] as const).map(day => <fieldset className="service-day-group" key={day}><legend>Ngày {day}/01/2027</legend><div className="cart-addon-list">{availableAddons.filter(item => item.day === day && item.category === 'experience').map(item => addonRow(item))}{upcomingTours.filter(tour => tour.day === day).map(tour => <div className="cart-addon upcoming-tour" key={tour.id}><span>{tour.name.vi}<small>{tour.description.vi}</small><TourContact tourId={tour.id} /></span><strong className="addon-price">Giá sẽ công bố</strong></div>)}</div></fieldset>)}
      <fieldset className="service-day-group"><legend>Hoạt động không gắn ngày</legend>{availableAddons.filter(item => !item.day && item.category === 'experience' && item.id !== 'mineral').map(item => addonRow(item))}<ExtraServicesPicker group="resort" value={extraQuantities} onChange={setExtraQuantities} /></fieldset>
      {totalSummary()}
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button navy full" type="submit" disabled={travelMode==='group'&&groupClosed}>Tiếp tục · Thông tin & tổng kết</button>
      <button className="back-link" type="button" onClick={() => goToStep(0)}>Quay lại chọn dịch vụ</button>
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
      <section className="registration-order-summary" aria-labelledby="order-summary-title"><div className="registration-summary-heading"><h3 id="order-summary-title"><ShoppingBag size={20} /> Tổng kết đơn đăng ký</h3><button className="registration-edit" type="button" disabled={busy} onClick={() => goToStep(0)}>Chỉnh sửa dịch vụ</button></div><p className="registration-help">Tự chọn dịch vụ · {quantity} người tham dự</p><dl>
        {travelMode==='group'&&assignedTickets>0?paidProgramTickets.filter(ticket=>groupTickets[ticket]>0).map(ticket=><div key={ticket}><dt>{programTicketNames[ticket]} · {groupTickets[ticket]} người<small>{ticketCalculation(ticket)}</small></dt><dd>{money(ticketPricing(ticket).total)}</dd></div>):<div><dt>{ticketSummary}<small>{travelMode==='group'?'0 vé chương trình':ticketCalculation(programTicket)}</small></dt><dd>{money(travelMode==='group'?0:ticketPricing(programTicket).total)}</dd></div>}
        {selectedAddons.map(item => <div key={item.id}><dt>{item.name}<small>{item.price === 0 ? 'Miễn phí' : `${money(item.price)} × ${selectedQuantity(item.id)} ${item.id.startsWith('villa') ? 'căn' : 'người'}`}</small></dt><dd>{item.price === 0 ? 'Miễn phí' : money(item.price * selectedQuantity(item.id))}</dd></div>)}
        <ExtraServicesSummary value={extraServices} />
        {selected.includes('bus') && transferLabels(transfers).map(label => <div key={label}><dt>Chuyến xe<small>{label}</small></dt><dd>Đã chọn</dd></div>)}
        {earlyCount > 0 && <div><dt>Đã đặt cọc Early Impactor<small>{money(EARLY_IMPACTOR_CREDIT)} × {earlyCount} người</small></dt><dd>−{money(EARLY_IMPACTOR_CREDIT * earlyCount)}</dd></div>}
      </dl>{totalSummary()}<button className="registration-edit" type="button" disabled={busy} onClick={() => goToStep(1)}>Chỉnh sửa hoạt động</button></section>
      <label className="consent"><input type="checkbox" required />Tôi đồng ý để BTC lưu thông tin đăng ký của tôi và các thành viên đã đồng ý ủy quyền nhằm tổ chức sự kiện và đối soát thanh toán.</label>
      {error && <p className="form-error" role="alert">{error}</p>}<button className="button navy full" type="submit" disabled={busy||(travelMode==='group'&&groupClosed)}>{busy ? 'Đang tạo đăng ký…' : 'Xác nhận đăng ký & thanh toán'}</button>
      <button className="back-link" type="button" disabled={busy} onClick={() => goToStep(1)}>Quay lại chọn hoạt động</button>
    </form>}
    {step === 3 && booking && <Payment booking={booking} />}
  </section>;
}
