'use client';
import RegistrationSuccess from './registration-success';
import { upcomingTours } from '@/lib/event-updates';
import TransferPicker from './transfer-picker';
import TourContact from './tour-contact';
import TourResources from './tour-resources';


import { useEffect, useState, type FormEvent } from 'react';
import { register, restoreBooking, type Booking } from '@/lib/registration-client';
import { internationalAddons, internationalGolfPriceUsd, internationalPackages, delegateBenefits, experienceBenefits, usd, type InternationalPackageId } from '@/lib/international';
import { currentTier, money, type Order } from '@/lib/event';
import ExtraServicesPicker, { ExtraServicesSummary } from './extra-services-picker';
import { extraTotal, type ExtraQuantities } from '@/lib/resort-services';
import { Check, ShieldCheck, Ticket } from './icon';


export default function InternationalRegistration() {
  const [packageId, setPackageId] = useState<InternationalPackageId>('delegate');
  const [step, setStep] = useState(0);
  const [booking, setBooking] = useState<Booking | null>(null); const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selectedPackage = internationalPackages.find(item => item.id === packageId)!;
  const [golf, setGolf] = useState(false);
  const [extras, setExtras] = useState<string[]>([]);
  const [extraServices, setExtraServices] = useState<ExtraQuantities>({});
  const extrasVnd = extraTotal(extraServices);
  const [transfers, setTransfers] = useState<string[]>([]);
  const extrasUsd = internationalAddons.filter(item => extras.includes(item.id)).reduce((sum, item) => sum + item.price, 0);
  const extrasLabel = internationalAddons.filter(item => extras.includes(item.id)).map(item => item.name).join(' + ');
  const golfPrice = internationalGolfPriceUsd;

  const displayTotal = selectedPackage.price + (golf ? golfPrice : 0) + extrasUsd;

  useEffect(() => { const saved = restoreBooking(true); if (saved) { setBooking(saved); setStep(2); } }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const registration: Order = {
      id: `NYC27-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      name: String(form.get('name') ?? '').trim(), email: String(form.get('email') ?? '').trim(),
      phone: String(form.get('phone') ?? '').trim(), chapter: String(form.get('chapter') ?? '').trim(),
      note: String(form.get('note') ?? '').trim(), country: String(form.get('country') ?? '').trim(),
      transfers,
      extraServices,
      tier: currentTier(), member: 'non-member', travelMode: 'group', addons: [...(golf ? ['golf'] : []), ...extras], currency: 'USD',
      handicap: golf ? String(form.get('handicap') ?? '') : undefined,
      internationalPackageId: packageId, total: displayTotal, status: 'pending', createdAt: new Date().toISOString(),
    };
    if (!registration.name || !registration.email || !registration.country || !registration.phone) {
      setError('Please complete all required fields.');
      return;
    }
    setBusy(true); try { const saved = await register(registration); setBooking(saved); setStep(2); setError(''); } catch { setError('Không lưu được đăng ký / Registration unavailable. Please try again.'); } finally { setBusy(false); }
  }



  return (
    <section className="registration-card international-registration" aria-labelledby="international-title">
      <div className="modal-header"><div><p className="eyebrow blue">INTERNATIONAL DELEGATES</p><h2 id="international-title">Your NYC 2027 journey</h2></div></div>
      <div className="registration-steps">{['Choose your package', 'Delegate details'].map((label, index) => <span key={label} className={step >= index ? 'active' : ''}><b>{step > index ? <Check size={13} /> : index + 1}</b>{label}</span>)}</div>
      <div className="demo-notice"><ShieldCheck size={19} /><span>Registration is saved securely. Payment is verified by the COC.</span></div>
      {step === 0 && <div className="registration-content">
        <fieldset className="international-package-options"><legend>Select your package</legend>
          {internationalPackages.map(item => <label key={item.id} className={`international-package ${item.id === packageId ? 'selected' : ''}`}>
            <input type="radio" name="international-package" value={item.id} checked={packageId === item.id} onChange={() => setPackageId(item.id)} />
            <span className="eyebrow">{item.id === 'delegate' ? 'THE ESSENTIAL JOURNEY' : 'EXPLORE A LITTLE FURTHER'}</span>
            <h3>{item.name}</h3><strong>{usd(item.price)} <small>USD / person</small></strong><p>Twin sharing</p>
            {item.id === 'experience' && <p className="package-inherits">All Delegate Package benefits, plus</p>}
            <ul>{(item.id === 'delegate' ? delegateBenefits : experienceBenefits).map(benefit => <li key={benefit}><Check size={15} />{benefit}</li>)}</ul>

          </label>)}
        </fieldset>
        <h3 className="cart-section-title">Optional experiences</h3>
        <TourResources en compact />
        {upcomingTours.map(tour => <div className="cart-addon upcoming-tour" key={tour.id}><span>{tour.name.en} · {tour.day} January<small>{tour.description.en}</small><TourContact tourId={tour.id} en /></span><strong className="addon-price">Price TBA</strong></div>)}
        {internationalAddons.map(item => <label className="cart-addon" key={item.id}><input type="checkbox" checked={extras.includes(item.id)} onChange={e => setExtras(previous => e.target.checked ? [...previous, item.id] : previous.filter(id => id !== item.id))} /><span>{item.name}<small>{item.detail}</small></span><strong className="addon-price">{item.price===0?'Free':`${usd(item.price)} USD`}<small>/ person</small></strong></label>)}
        <label className="cart-addon"><input type="checkbox" checked={golf} onChange={e => setGolf(e.target.checked)} /><span>Golf Tournament<small>12:00 · 15 January 2027 · Tràng An Golf & Resort</small></span><strong className="addon-price">{usd(golfPrice)} USD<small>/ person</small></strong></label>
        {(['15', '16'] as const).map(day => <details className="extra-services-picker" key={day}><summary>Room &amp; buffet supplements · {day} January</summary><ExtraServicesPicker en group={`stay${day}`} value={extraServices} onChange={setExtraServices} /></details>)}
        <details className="extra-services-picker"><summary>Accompanying children · Tour on 15 January</summary><ExtraServicesPicker en group="tour15" value={extraServices} onChange={setExtraServices} /></details>
        <ExtraServicesPicker en group="resort" value={extraServices} onChange={setExtraServices} />
        <p className="registration-help">Resort services and room supplements are priced in VND and included in this registration. Your confirmation converts them using the COC exchange rate.</p>
        <TransferPicker en value={transfers} onChange={setTransfers}/><div className="international-terms"><h3>Before you book</h3><ul><li>Airport transfers operate on the COC group schedule.</li><li>Flights, extra nights, single-room upgrades and private transfers outside the group schedule are not included.</li><li>No lunch on 17 January.</li></ul><p>USD converted at the current exchange rate</p></div>
        <div className="cart-total"><span>{selectedPackage.name}<small>01 delegate · Twin sharing{golf ? ' · Golf included' : ''}{extrasLabel ? ' · ' + extrasLabel : ''}</small></span><strong>{usd(displayTotal)} USD{extrasVnd > 0 && <small> + {money(extrasVnd)}</small>}</strong></div>

        <button className="button navy full" onClick={event => { const invalid = event.currentTarget.closest('.registration-content')?.querySelector<HTMLInputElement>('input:invalid'); if (invalid) { invalid.reportValidity(); return; } setStep(1); }}>Continue to delegate details</button>
      </div>}
      {step === 1 && <form className="registration-content" onSubmit={submit}>
        <div className="form-grid">
          <label className="field">Full name *<input name="name" autoComplete="name" required maxLength={120} /></label>
          <label className="field">Country / Territory *<input name="country" autoComplete="country-name" required maxLength={100} /></label>
          <label className="field">Email *<input name="email" type="email" autoComplete="email" required maxLength={180} /></label>
          <label className="field">Phone / WhatsApp *<input name="phone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} placeholder="Include country code" /></label>
          <label className="field full-field">JCI organisation / Chapter<input name="chapter" maxLength={120} /></label>
          {golf && <label className="field">Handicap *<input name="handicap" required type="number" min={-10} max={54} step="0.1" placeholder="e.g. 12.5" /><small>Enter your current handicap; decimal values are accepted.</small></label>}
          <label className="field full-field">Travel and dietary notes<textarea name="note" rows={3} maxLength={1000} placeholder="Flight details, dietary requirements, room sharing or other support…" /></label>
        </div>
        <label className="consent"><input type="checkbox" required />I consent to storing my registration details for event organisation and payment reconciliation.</label>
        <dl className="experience-details"><ExtraServicesSummary en value={extraServices} /></dl>
        <div className="order-mini-summary"><Ticket size={20} /><span>{selectedPackage.name}{golf ? ' + Golf' : ''}{extrasLabel ? ' + ' + extrasLabel : ''}</span><strong>{usd(displayTotal)} USD{extrasVnd > 0 && <small> + {money(extrasVnd)}</small>}</strong></div>
        <button className="button navy full" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Complete registration'}</button>
        <button className="back-link" type="button" onClick={() => setStep(0)}>Back to packages</button>
      </form>}
      {step === 2 && booking && <RegistrationSuccess booking={booking} english />}
      {error && <p className="form-error" role="alert">{error}</p>}
    </section>
  );
}
