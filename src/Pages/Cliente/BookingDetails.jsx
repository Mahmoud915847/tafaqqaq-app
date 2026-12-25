import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import OfficeAvatar from '../../components/OfficeAvatar';
import ReviewCard from '../../components/ReviewCard';
import SectionAds from '../../components/SectionAds';
import { getAds } from '../../api/ads';
import { getClientReport } from '../../api/reportView';
import LocationView from '../../components/LocationView';
import { propertyTypeLabel, formatPrice } from '../../api/offices';
import {
  getMyBooking, approvePrice, cancelBooking, clientStatusBadge, bookingNumber, formatAppointment,
  formatUtcDate, formatUtcDateTime, historyLabel, isTimedOut, ROLE_LABELS, historyNote, paymentStatusLabel,
  bookingLoadErrorMessage, bookingActionErrorMessage, refundPreviewText, CANCELLED_BY_LABELS,
} from '../../api/bookings';

// GET /client/bookings/{id}, POST …/approve-price, POST …/cancel

// The stepper summarises the history: a step is done when the history has a change to one of its statuses
const STEPS = [
  { key: 'sent', label: 'أُرسل الطلب', to: ['Requested'], waiting: '' },
  { key: 'office', label: 'ردّ الشركة', to: ['Accepted', 'PriceProposed', 'Rejected'], waiting: 'بانتظار الشركة' },
  { key: 'approved', label: 'موافقة السعر', to: ['PriceApproved'], waiting: 'بانتظارك' },
  { key: 'paid', label: 'الدفع', to: ['Paid'], waiting: 'بانتظارك' },
  { key: 'inspection', label: 'الفحص', to: ['InProgress'], waiting: 'بانتظار الفحص' },
  { key: 'report', label: 'التقرير', to: ['Completed'], waiting: 'قيد الإعداد' },
];

const circle = { width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', fontSize: '13px', fontWeight: 'bold' };
const card = { backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '20px 24px' };

function Step({ index, step, entry, active, rejected }) {
  const done = Boolean(entry);
  let bubble = { ...circle, border: '1.5px solid var(--border-strong)', color: 'var(--text-faint)' };
  let content = index + 1;
  if (done) {
    bubble = { ...circle, backgroundColor: rejected ? '#ef4444' : '#10b981', color: '#ffffff', fontSize: '14px' };
    content = rejected ? '✕' : '✓';
  } else if (active) {
    bubble = { ...circle, backgroundColor: '#0d6e75', color: '#ffffff' };
  }
  return (
    <div style={{ ...card, padding: '16px 10px', textAlign: 'center', borderRadius: '12px', border: active ? '2px solid #0d6e75' : '1px solid var(--border-color)' }}>
      <div style={bubble}>{content}</div>
      <div style={{ fontSize: '13px', fontWeight: '700', color: active ? 'var(--primary-text)' : done ? 'var(--text-main)' : 'var(--text-muted)', marginBottom: '3px' }}>
        {rejected ? (entry.changedBy === 'System' ? 'لم تردّ الشركة' : 'رفضت الشركة') : step.label}
      </div>
      <div style={{ fontSize: '11px', color: active ? 'var(--warning-text)' : 'var(--text-muted)', fontWeight: active ? '700' : '400' }}>
        {done ? formatUtcDate(entry.changedAt) : active ? step.waiting : '—'}
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
      <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: '600', color: 'var(--text-main)', textAlign: 'left' }}>{value}</span>
    </div>
  );
}

const yesNo = (v) => (v ? 'نعم' : 'لا');

export default function BookingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [lastData, setLastData] = useState(null);   // kept while the booking reloads after an action

  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const requestKey = JSON.stringify({ id, reloadKey });
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    getMyBooking(id)
      .then((data) => {
        if (ignore) return;
        setResult({ key: requestKey, data, error: null });
        setLastData(data);
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [requestKey, id, navigate, location.pathname]);

  const b = loading ? (lastData?.id === id ? lastData : null) : result.data;
  const error = loading ? null : result.error;

  // «شركات قد تحتاجها»: once the report is issued, ads for the report sections that are not fine (GET /ads is public).
  // Any failure just means no ads.
  const reportIssued = Boolean(b?.report);
  const bookingId = b?.id;
  const [adsResult, setAdsResult] = useState({ key: null, ads: [], sections: [] });
  useEffect(() => {
    if (!reportIssued || !bookingId) return undefined;
    let ignore = false;
    getClientReport(bookingId)
      .then((report) => {
        const sections = [...report.sections].sort((a, b2) => a.sortOrder - b2.sortOrder);
        const needWork = sections.filter((s) => s.rating === 'NeedsMaintenance' || s.rating === 'Bad');
        if (needWork.length === 0) return null;
        return getAds(needWork.map((s) => s.sectionTypeId)).then((ads) => ({ ads, sections: needWork }));
      })
      .then((found) => { if (!ignore && found) setAdsResult({ key: bookingId, ...found }); })
      .catch(() => {});
    return () => { ignore = true; };
  }, [reportIssued, bookingId]);
  const adsShown = adsResult.key === bookingId ? adsResult : { ads: [], sections: [] };
  const hasAds = adsShown.ads.length > 0;

  // approve / cancel, then reload the booking; successText may be a function of the response
  const run = async (call, successText) => {
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      const res = await call();
      setNotice(typeof successText === 'function' ? successText(res) : successText);
      setCancelOpen(false);
      setReason('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true, state: { from: location.pathname } });
        return;
      }
      setActionError(bookingActionErrorMessage(err));
      // someone changed or removed the booking: show its real state
      if (err.status === 409 || err.status === 404) {
        setCancelOpen(false);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const disabled = busy || loading;

  const shell = (children) => (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--bg-page)',
      direction: 'rtl',
      fontFamily: 'var(--font-family)'
    }}>
      <Navbar />
      <main className="tq-main-visible" style={{ maxWidth: '1080px', margin: '0 auto', padding: '32px 24px 80px', width: '100%', flex: 1, position: 'relative' }}>
        {children}
      </main>
      <Footer />
    </div>
  );

  if (!b) {
    return shell(
      <div style={{ ...card, textAlign: 'center', padding: '40px 24px' }}>
        {error ? (
          <>
            <p role="alert" style={{ color: 'var(--danger-text)', fontSize: '14px', margin: '0 0 16px' }}>{bookingLoadErrorMessage(error)}</p>
            {error.status !== 404 && (
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                style={{ color: 'var(--primary-text)', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer', marginInlineEnd: '12px' }}
              >
                إعادة المحاولة
              </button>
            )}
            <Link to="/bookings" style={{ color: 'var(--primary-text)', fontWeight: '700', fontSize: '14px' }}>العودة إلى حجوزاتي</Link>
          </>
        ) : (
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>جارٍ تحميل الحجز…</p>
        )}
      </div>
    );
  }

  const badge = clientStatusBadge(b);
  const rejected = b.status === 'Rejected';
  const closed = rejected || b.status === 'Cancelled' || b.status === 'Completed' || b.isExpired;
  const entryOf = (step) => b.history.find((h) => step.to.includes(h.toStatus));
  const activeKey = closed ? null : STEPS.find((s) => !entryOf(s))?.key;
  const pill = b.canApprovePrice ? { text: 'بانتظار قرارك', bg: 'var(--warning-bg)', color: 'var(--warning-text)' } : badge;
  const showTwoPrices = b.finalPrice != null;
  const waitingForOffice = !b.isExpired && (b.status === 'Requested' || b.status === 'Accepted');

  const historyCard = (
  <div style={{ ...card, padding: '24px 28px' }}>
    <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 16px' }}>سجل الحجز</h2>
    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
      {b.history.map((h, index) => {
        const note = historyNote(h);
        return (
          <li
            key={`${h.changedAt}-${index}`}
            style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', padding: '12px 0', borderTop: index > 0 ? '1px solid var(--border-light)' : 'none' }}
          >
            <div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>
                {historyLabel(h)}
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginInlineStart: '10px' }}>
                  ({ROLE_LABELS[h.changedBy] ?? h.changedBy})
                </span>
              </div>
              {note && <div style={{ fontSize: '12px', color: 'var(--text-sub)', marginTop: '3px' }}>{note}</div>}
            </div>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatUtcDateTime(h.changedAt)}</span>
          </li>
        );
      })}
    </ul>
  </div>
  );

  return shell(
    <>
      {/* Breadcrumb */}
      <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
        <Link to="/bookings" style={{ color: 'var(--primary-text)', fontWeight: '600' }}>
          حجوزاتي
        </Link>
        <span style={{ margin: '0 8px' }}>/</span>
        <span style={{ color: 'var(--text-main)', fontWeight: '600' }}>حجز رقم #{bookingNumber(b.id)}</span>
      </div>

      {/* Title & Badge matching 11 Booking Details.png */}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '28px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
          {propertyTypeLabel(b.property.type)} • {b.property.areaM2} م²
        </h1>
        <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '12px', fontWeight: '700', padding: '4px 12px', borderRadius: '12px' }}>
          {badge.text}
        </span>
      </div>

      {notice && (
        <div role="status" style={{ backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)', color: 'var(--success-text)', borderRadius: '10px', padding: '12px 18px', fontSize: '14px', fontWeight: '600', marginBottom: '20px' }}>
          {notice}
        </div>
      )}

      {/* 6 Step Cards Stepper matching 11 Booking Details.png */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', marginBottom: '28px' }}>
        {STEPS.map((step, index) => (
          <Step
            key={step.key}
            index={index}
            step={step}
            entry={entryOf(step)}
            active={activeKey === step.key}
            rejected={rejected && step.key === 'office'}
          />
        ))}
      </div>

      {/* 2-Column Layout matching 11 Booking Details.png */}
      {/* «شركات قد تحتاجها»: on a wide screen it sits in the empty space right of the page and follows the scroll;
          on a narrower one it is the first thing under the steps. No ads = nothing is drawn. */}
      {hasAds && (
        <aside className="tq-ads-gutter">
          <div className="tq-ads-gutter__inner">
            <SectionAds ads={adsShown.ads} sections={adsShown.sections} />
          </div>
        </aside>
      )}

      <div className="tq-r-stack tq-eqcols" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: '16px',
            border: '1px solid var(--border-color)',
            padding: '28px 32px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <span style={{ backgroundColor: pill.bg, color: pill.color, fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '12px' }}>
                {pill.text}
              </span>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
                {showTwoPrices ? 'السعر النهائي من الشركة' : 'السعر'}
              </h2>
            </div>
  
            {/* Price Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '20px' }}>
              {showTwoPrices ? (
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>السعر المبدئي</div>
                  <div style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-muted)' }}>{formatPrice(b.initialPrice)}</div>
                </div>
              ) : <span />}
  
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>{showTwoPrices ? 'السعر النهائي' : 'السعر المبدئي'}</div>
                <div style={{ fontSize: '36px', fontWeight: '900', color: 'var(--primary-text)', lineHeight: 1 }}>
                  {formatPrice(showTwoPrices ? b.finalPrice : b.initialPrice)}
                </div>
              </div>
            </div>
  
            {b.priceReason && (
              <div style={{ backgroundColor: 'var(--warning-bg)', borderRadius: '10px', padding: '14px 18px', marginBottom: '24px', fontSize: '13px', color: 'var(--warning-text)', lineHeight: 1.6 }}>
                سبب تعديل السعر من الشركة: {b.priceReason}
              </div>
            )}
                      {b.rejectionReason && (
              <div style={{ backgroundColor: 'var(--danger-bg)', borderRadius: '10px', padding: '14px 18px', marginBottom: '24px', fontSize: '13px', color: 'var(--danger-text)', lineHeight: 1.6 }}>
                {isTimedOut(b) ? 'انتهت المهلة' : 'سبب رفض الشركة للطلب'}: {b.rejectionReason}
                {b.canRebook && (
                  <div style={{ marginTop: '12px' }}>
                    <button
                      type="button"
                      onClick={() => navigate(`/book-inspection?company=${b.office.id}`)}
                      style={{ border: 'none', backgroundColor: '#0d6e75', color: '#ffffff', padding: '9px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      اختر موعداً آخر لدى نفس المكتب
                    </button>
                  </div>
                )}
              </div>
            )}
            {b.isExpired && (
              <div style={{ backgroundColor: 'var(--bg-muted)', borderRadius: '10px', padding: '14px 18px', marginBottom: '8px', fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.6 }}>
                مرّ موعد الفحص قبل إتمام هذا الطلب، لذلك أُغلق ولا يمكن اتخاذ أي إجراء عليه.
              </div>
            )}
            {b.status === 'Cancelled' && b.cancelledBy && (
              <div style={{ backgroundColor: 'var(--bg-muted)', borderRadius: '10px', padding: '14px 18px', marginBottom: '8px', fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.6 }}>
                {b.cancelledBy === 'Office' ? (
                  <div style={{ fontWeight: '700', color: 'var(--text-sub)' }}>
                    ألغى المكتب الموعد{b.cancellationReason ? `: ${b.cancellationReason}` : ''}
                  </div>
                ) : b.cancelledBy === 'System' ? (
                  <>
                    <div style={{ fontWeight: '700', color: 'var(--text-sub)' }}>انتهت المهلة، فأُلغي الحجز تلقائياً.</div>
                    {b.cancellationReason && <div>{b.cancellationReason} لم يُخصم أي مبلغ.</div>}
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: '700', color: 'var(--text-sub)' }}>ألغى الحجز: {CANCELLED_BY_LABELS[b.cancelledBy] ?? b.cancelledBy}</div>
                    {b.cancellationReason && <div>السبب: {b.cancellationReason}</div>}
                  </>
                )}
                {b.payment?.refundAmount != null && <div>المبلغ المسترد: {formatPrice(b.payment.refundAmount)}</div>}
              </div>
            )}
            {waitingForOffice && (
              <div style={{ backgroundColor: 'var(--info-bg)', borderRadius: '10px', padding: '14px 18px', marginBottom: '16px', fontSize: '13px', color: 'var(--info-text)', lineHeight: 1.6 }}>
                الطلب بانتظار الشركة: ستحدد السعر النهائي وتعيّن المهندس.
              </div>
            )}
  
            {actionError && (
              <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '12px 16px', fontSize: '13px', fontWeight: '600', marginBottom: '16px' }}>
                {actionError}
              </div>
            )}
  
            {/* Action Buttons: only what the backend allows */}
            {(b.canApprovePrice || b.canPay || b.canCancel) && (
              <div style={{ display: 'flex', gap: '14px', marginBottom: '16px', flexWrap: 'wrap' }}>
                {b.canCancel && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => { setCancelOpen((o) => !o); setActionError(''); }}
                    style={{
                      flex: 1, minWidth: '150px', padding: '11px', borderRadius: '8px', border: '1.5px solid #ef4444',
                      backgroundColor: 'var(--bg-card)', color: 'var(--danger-text)', fontSize: '14px', fontWeight: '700',
                      cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1
                    }}
                  >
                    {b.canApprovePrice ? 'أرفض وألغي الحجز' : 'إلغاء الطلب'}
                  </button>
                )}
  
                {b.canApprovePrice && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => run(() => approvePrice(b.id), 'تمت الموافقة على السعر. يمكنك الآن إتمام الدفع.')}
                    style={{
                      flex: 1, minWidth: '150px', padding: '11px', borderRadius: '8px', backgroundColor: '#0d6e75',
                      color: '#ffffff', fontSize: '14px', fontWeight: '700',
                      cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1
                    }}
                  >
                    {busy && !cancelOpen ? 'جارٍ الإرسال…' : 'أوافق على السعر'}
                  </button>
                )}
  
                {b.canPay && (
                  <Link
                    to={`/payment/${b.id}`}
                    style={{
                      flex: 1, minWidth: '150px', padding: '11px', borderRadius: '8px', backgroundColor: '#0d6e75',
                      color: '#ffffff', fontSize: '14px', fontWeight: '700', textAlign: 'center'
                    }}
                  >
                    ادفع الآن
                  </Link>
                )}
              </div>
            )}
  
            {cancelOpen && b.canCancel && (
              <div style={{ border: '1px solid var(--danger-border)', backgroundColor: 'var(--danger-bg)', borderRadius: '10px', padding: '16px', marginBottom: '16px' }}>
                {b.refundPreview && (
                  <div
                    role="note"
                    style={{
                      marginBottom: '14px', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', lineHeight: 1.6,
                      ...(b.refundPreview.percent >= 100
                        ? { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', border: '1px solid var(--success-border)' }
                        : { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', border: '1px solid var(--warning-border)' })
                    }}
                  >
                    {refundPreviewText(b.refundPreview)}
                  </div>
                )}
                <label htmlFor="cancel-reason" style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', marginBottom: '8px' }}>
                  {b.canApprovePrice ? 'سبب رفض السعر (اختياري)' : 'سبب الإلغاء (اختياري)'}
                </label>
                <textarea
                  id="cancel-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  maxLength={500}
                  rows={3}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', resize: 'vertical' }}
                />
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 12px' }}>{reason.length} / 500</div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => run(
                      () => cancelBooking(b.id, reason),
                      (res) => (res?.refund ? `تم إلغاء الحجز واسترجاع ${formatPrice(res.refund.amount)}` : 'تم إلغاء الحجز.'),
                    )}
                    style={{ padding: '9px 20px', borderRadius: '8px', backgroundColor: '#dc2626', color: '#ffffff', fontSize: '13px', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1 }}
                  >
                    {busy ? 'جارٍ الإلغاء…' : 'تأكيد الإلغاء'}
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setCancelOpen(false)}
                    style={{ padding: '9px 20px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-sub)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                  >
                    تراجع
                  </button>
                </div>
              </div>
            )}
  
            {b.canApprovePrice && (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
                لن يتم الدفع إلا بعد موافقتك على السعر.
              </div>
            )}
          </div>


          {/* Card 1: المهندس المعيّن */}
          <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {b.engineer ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '40px', height: '40px', backgroundColor: '#0d6e75', color: '#ffffff', borderRadius: '10px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: '800'
                }}>
                  {b.engineer.fullName.replace(/^م\.\s*/, '').charAt(0)}
                </div>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)' }}>{b.engineer.fullName}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {b.engineer.specialty} • {b.engineer.yearsExperience} سنوات خبرة
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>لم يُعيَّن مهندس بعد</div>
            )}
            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>المهندس المعيّن</div>
          </div>

          {/* Card 2: الشركة */}
          <div style={{ ...card, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <OfficeAvatar office={b.office} size={40} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)' }}>
                  <Link to={`/company/${b.office.id}`} style={{ color: 'var(--text-main)' }}>{b.office.name}</Link>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {b.office.city}
                  {b.office.phone && <> • <span dir="ltr">{b.office.phone}</span></>}
                </div>
              </div>
            </div>
            <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>الشركة</div>
          </div>

          {!b.payment && historyCard}
          {/* Payment (after paying) */}
          {b.payment && (
            <div style={card}>
              <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '14px', textAlign: 'right' }}>الدفع</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                <InfoRow label="الحالة" value={paymentStatusLabel(b.payment.status)} />
                <InfoRow label="المبلغ" value={formatPrice(b.payment.amount)} />
                {b.payment.paidAt && <InfoRow label="تاريخ الدفع" value={formatUtcDateTime(b.payment.paidAt)} />}
                {b.payment.refundAmount != null && <InfoRow label="المبلغ المسترد" value={formatPrice(b.payment.refundAmount)} />}
                {b.payment.refundedAt && <InfoRow label="تاريخ الاسترجاع" value={formatUtcDateTime(b.payment.refundedAt)} />}
              </div>
            </div>
          )}

          {/* Report (once issued) */}
          {b.report && (
            <div style={card}>
              <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '14px', textAlign: 'right' }}>تقرير الفحص</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                <InfoRow label="رقم التقرير" value={b.report.reportNo} />
                {b.report.overallScore != null && <InfoRow label="التقييم العام" value={<span dir="ltr">{b.report.overallScore} / 100</span>} />}
                {b.report.issuedAt && <InfoRow label="تاريخ الإصدار" value={formatUtcDateTime(b.report.issuedAt)} />}
              </div>
              <Link
                to={`/report/${b.id}`}
                style={{ display: 'block', marginTop: '16px', textAlign: 'center', padding: '10px', borderRadius: '8px', backgroundColor: '#0d6e75', color: '#ffffff', fontSize: '13px', fontWeight: '700' }}
              >
                عرض التقرير
              </Link>
            </div>
          )}

          {/* Rating of the office (after completion) */}
          <ReviewCard bookingId={b.id} canReview={b.canReview} review={b.review} onSaved={() => setReloadKey((k) => k + 1)} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Card 3: بيانات العقار والموعد */}
          <div style={card}>
            <h3 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '14px', textAlign: 'right' }}>
              بيانات العقار والموعد
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
              <InfoRow label="العقار" value={`${propertyTypeLabel(b.property.type)} • ${b.property.areaM2} م²${b.property.floor != null ? ` • الطابق ${b.property.floor}` : ''}`} />
              <InfoRow label="العنوان" value={b.property.address} />
              {b.property.buildingAge != null && <InfoRow label="عمر البناء" value={`${b.property.buildingAge} سنة`} />}
              {b.property.bedrooms != null && <InfoRow label="غرف النوم" value={b.property.bedrooms} />}
              {b.property.bathrooms != null && <InfoRow label="الحمامات" value={b.property.bathrooms} />}
              <InfoRow label="موقف سيارات" value={yesNo(b.property.hasParking)} />
              <InfoRow label="مصعد" value={yesNo(b.property.hasElevator)} />
              <InfoRow label="الموعد" value={formatAppointment(b)} />
              <InfoRow label="تاريخ الطلب" value={formatUtcDateTime(b.createdAt)} />
              <LocationView lat={b.property.lat} lng={b.property.lng} locationUrl={b.property.locationUrl} />
            </div>
          </div>
          {b.payment && historyCard}
        </div>
      </div>
    </>
  );
}
