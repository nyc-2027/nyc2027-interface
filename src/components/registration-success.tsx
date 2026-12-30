'use client';
import { useEffect, useRef } from 'react';
import type { Booking } from '@/lib/registration-client';
import { money, orderMoney,programTicketSummary } from '@/lib/event';
import { transferLabels } from '@/lib/transfers';
import { extraDescriptions } from '@/lib/resort-services';
import { Check } from './icon';
import EventUpdates from './event-updates';

export default function RegistrationSuccess({ booking, english = false }: { booking: Booking; english?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { order, payment } = booking;
  useEffect(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: 'start', behavior: 'auto' }); }, []);
  return <div className="registration-content registration-success">
    <div className="registration-success-icon" aria-hidden="true"><Check size={32} /></div>
    <h3 ref={heading} tabIndex={-1}>{english ? 'Registration successful!' : 'Đăng ký thành công!'}</h3>
    <p>{english ? `Thank you, ${order.name}. Your registration has been received.` : `Cảm ơn ${order.name}. Thông tin đăng ký của bạn đã được ghi nhận.`}</p>
    <p className="registration-success-status">{order.status === 'confirmed'
      ? (english ? 'The COC has confirmed your payment.' : 'BTC đã xác nhận thanh toán của bạn.')
      : payment.amount === 0
        ? (english ? 'No additional transfer is required. The COC will review your registration.' : 'Bạn không cần chuyển khoản thêm. BTC sẽ đối soát thông tin đăng ký của bạn.')
        : order.status === 'reported'
          ? (english ? 'Your payment report has been received. Please wait for COC verification; do not transfer again.' : 'Đã nhận thông báo chuyển khoản. Vui lòng chờ BTC đối soát và xác nhận thanh toán; không chuyển khoản lại.')
          : (english ? 'Payment has not been confirmed. Please contact the COC at +84 941 752 949 for payment arrangements.' : 'Thanh toán chưa được xác nhận. Vui lòng liên hệ BTC 0941752949 để được hỗ trợ.')}</p>
    <dl className="experience-details">
      <div><dt>{english ? 'Registration ID' : 'Mã đăng ký'}</dt><dd>{order.id}</dd></div>
      <div><dt>Email</dt><dd>{order.email}</dd></div>
      <div><dt>{english ? 'Tickets' : 'Số vé'}</dt><dd>{order.quantity ?? 1}</dd></div>
      {order.ticketCounts&&<div><dt>{english?'Program tickets':'Vé chương trình'}</dt><dd>{programTicketSummary(order)}</dd></div>}
      <div><dt>{english ? 'Registration total' : 'Tổng giá trị đăng ký'}</dt><dd>{orderMoney(order)}</dd></div>
      {order.currency === 'USD' && <div><dt>{english ? 'Amount in VND' : 'Giá trị bằng VND'}</dt><dd>{money(payment.amount)}</dd></div>}
      {transferLabels(order.transfers,english).map(label => <div key={label}><dt>{english ? 'Transfer' : 'Chuyến xe'}</dt><dd>{label}</dd></div>)}
    </dl>
    <ul className="payment-extra-services">{extraDescriptions(order.extraServices,english).map(line => <li key={line}>{line}</li>)}</ul>
    <EventUpdates en={english} />
    <a href={english ? '/en' : '/'} className="button navy full">{english ? 'Back to the event' : 'Về trang sự kiện'}</a>
  </div>;
}
