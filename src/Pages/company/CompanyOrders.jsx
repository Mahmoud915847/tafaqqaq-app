import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { propertyTypeLabel, formatPrice } from '../../api/offices';
import LocationView from '../../components/LocationView';
import {
  formatAppointment, bookingNumber, formatUtcDate, formatUtcDateTime, historyLabel, ROLE_LABELS, historyNote,
  paymentStatusLabel,
} from '../../api/bookings';
import {
  OFFICE_TABS, listOrders, getOrder, getAvailableEngineers, acceptOrder, rejectOrder, getRejectionReasons, officeStatusBadge,
  getCancelReasons, cancelOrder,
  ordersLoadErrorMessage, orderActionErrorMessage, remainingText,
} from '../../api/officeOrders';

// GET /office/orders, GET /office/orders/{id}, GET …/available-engineers, POST …/accept, POST …/reject, POST …/cancel

const PAGE_SIZE = 10;

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' };
const inputStyle = { width: '100%', padding: '11px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', color: 'var(--text-main)', outline: 'none', boxSizing: 'border-box' };
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '6px' };

const pagerButton = (disabled) => ({
  padding: '6px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)',
  color: disabled ? 'var(--text-faint)' : 'var(--primary-text)', fontSize: '12px', fontWeight: '700',
  cursor: disabled ? 'not-allowed' : 'pointer'
});

function Badge({ order }) {
  const badge = officeStatusBadge(order);
  return (
    <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '11px', fontWeight: '700', padding: '2px 8px', borderRadius: '10px', whiteSpace: 'nowrap' }}>
      {badge.text}
    </span>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '13px' }}>
      <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{label}</span>
      <span style={{ fontWeight: '600', color: 'var(--text-main)', textAlign: 'left' }}>{value}</span>
    </div>
  );
}

const yesNo = (v) => (v ? 'نعم' : 'لا');

// The selected order: accept / reject form when the office has to decide, otherwise its details.
// It is keyed by order id + reload, so the form starts fresh for every order.
function OrderPanel({ order, engineers, onDone, onReload }) {
  const firstFree = engineers?.items.find((e) => e.isAvailable);
  const [engineerId, setEngineerId] = useState(firstFree?.id ?? '');
  const [finalPrice, setFinalPrice] = useState(String(order.initialPrice));
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
    const [rejectCode, setRejectCode] = useState('');
  const [reasons, setReasons] = useState(null);   // the fixed reasons, loaded the first time the office opens the reject form
  const [cancelling, setCancelling] = useState(false);
  const [cancelCode, setCancelCode] = useState('');
  const [cancelReasons, setCancelReasons] = useState(null);   // loaded the first time the office opens the cancel form

  
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!rejecting || reasons) return;
    getRejectionReasons()
      .then(setReasons)
      .catch(() => setError('تعذّر تحميل أسباب الرفض. حاول مرة أخرى.'));
  }, [rejecting, reasons]);
  useEffect(() => {
    if (!cancelling || cancelReasons) return;
    getCancelReasons()
      .then(setCancelReasons)
      .catch(() => setError('تعذّر تحميل أسباب الإلغاء. حاول مرة أخرى.'));
  }, [cancelling, cancelReasons]);

  const priceNumber = Number(finalPrice);
  const priceChanged = finalPrice !== '' && priceNumber !== Number(order.initialPrice);

  // runs accept / reject / cancel; after a 409 the order is reloaded so the real state shows.
  // successText may be a function of the response.
  const run = async (call, successText) => {
    setBusy(true);
    setError('');
    try {
      const res = await call();
      onDone(typeof successText === 'function' ? successText(res) : successText);
    } catch (err) {
      if (err.status === 401) { onDone(null, true); return; }
      setError(orderActionErrorMessage(err));
      if (err.status === 409) onReload();
      setBusy(false);
    }
  };

  const sendPrice = () => {
    if (!engineerId) { setError('اختر المهندس الذي سيقوم بالفحص.'); return; }
    if (!Number.isFinite(priceNumber) || priceNumber < 1 || priceNumber > 10000) {
      setError('السعر النهائي يجب أن يكون بين 1 و10000 د.أ.');
      return;
    }
    if (priceChanged && !reason.trim()) { setError('اكتب سبب تعديل السعر، فالسعر النهائي يختلف عن المبدئي.'); return; }
    const body = { engineerId, finalPrice: priceNumber };
    if (reason.trim()) body.priceReason = reason.trim();
    run(() => acceptOrder(order.id, body), 'تم تعيين المهندس وإرسال السعر للعميل للموافقة عليه.');
  };

    const sendReject = () => {
    if (!rejectCode) { setError('اختر سبب الرفض.'); return; }
    run(() => rejectOrder(order.id, rejectCode), 'تم رفض الطلب وإبلاغ العميل بالسبب.');
  };

  const sendCancel = () => {
    if (!cancelCode) return;   // the confirm button stays disabled until a reason is chosen
    run(
      () => cancelOrder(order.id, cancelCode),
      (res) => (res?.refund
        ? `تم إلغاء الحجز واسترجاع ${formatPrice(res.refund.amount)} للعميل، ووصله إيميل بالسبب.`
        : 'تم إلغاء الحجز وإبلاغ العميل بالسبب.'),
    );
  };

  const heading = `${propertyTypeLabel(order.property.type)}، ${order.property.address} · ${formatAppointment(order)}`;

  return (
    <div style={{ ...card, padding: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>{heading}</h2>
        <Badge order={order} />
      </div>
      <div style={{ fontSize: '12px', color: 'var(--text-faint)', marginBottom: '16px' }}>
        طلب #{bookingNumber(order.id)} · وصل {formatUtcDateTime(order.createdAt)}
      </div>

      {/* what the office needs to know about the job */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px', padding: '14px 16px', backgroundColor: 'var(--bg-muted)', borderRadius: '10px' }}>
        <InfoRow label="العميل" value={`${order.client.fullName}${order.client.phone ? ` · ${order.client.phone}` : ''}`} />
        <InfoRow label="العقار" value={`${propertyTypeLabel(order.property.type)} · ${order.property.areaM2} م²`} />
        {order.property.floor != null && <InfoRow label="الطابق" value={order.property.floor} />}
        {order.property.bedrooms != null && <InfoRow label="الغرف / الحمامات" value={`${order.property.bedrooms} / ${order.property.bathrooms ?? 0}`} />}
        {order.property.buildingAge != null && <InfoRow label="عمر البناء" value={`${order.property.buildingAge} سنة`} />}
        <InfoRow label="مصعد / موقف" value={`${yesNo(order.property.hasElevator)} / ${yesNo(order.property.hasParking)}`} />
        <InfoRow label="العنوان" value={order.property.address} />
      </div>
      <div style={{ marginBottom: '20px' }}>
        <LocationView lat={order.property.lat} lng={order.property.lng} locationUrl={order.property.locationUrl} />
      </div>

      {order.needsDecision ? (
        <>
          <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '14px' }}>
            المهندسون المتاحون بهذا اليوم
          </div>

          {(engineers?.items.length ?? 0) === 0 ? (
            <div style={{ marginBottom: '24px', fontSize: '13px', color: 'var(--warning-text)', backgroundColor: 'var(--warning-bg)', border: '1px solid var(--warning-border)', borderRadius: '10px', padding: '12px 14px' }}>
              لا يوجد مهندسون فعّالون في مكتبك. <Link to="/company/engineers" style={{ color: 'var(--primary-text)', fontWeight: '700' }}>أضف مهندساً</Link> ثم عد إلى هنا.
            </div>
          ) : (
            <div role="radiogroup" aria-label="المهندس" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
              {engineers.items.map((eng) => {
                const isSelected = engineerId === eng.id;
                return (
                  <div
                    key={eng.id}
                    role="radio"
                    aria-checked={isSelected}
                    aria-disabled={!eng.isAvailable}
                    onClick={() => { if (eng.isAvailable && !busy) setEngineerId(eng.id); }}
                    style={{
                      border: isSelected ? '1.5px solid #0d6e75' : '1px solid var(--border-color)',
                      backgroundColor: isSelected ? 'var(--bg-muted)' : 'var(--bg-card)',
                      borderRadius: '10px',
                      padding: '12px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      cursor: eng.isAvailable ? 'pointer' : 'not-allowed',
                      opacity: eng.isAvailable ? 1 : 0.55,
                    }}
                  >
                    <div style={{ width: '18px', height: '18px', borderRadius: '50%', border: isSelected ? '5px solid #0d6e75' : '2px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', flexShrink: 0 }} />
                    <span style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '14px' }}>{eng.fullName}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                      · {eng.specialty} · {eng.yearsExperience} سنة خبرة
                    </span>
                    {eng.isAvailable ? (
                      eng.remaining != null && (
                        <span style={{ marginInlineStart: 'auto', fontSize: '11px', fontWeight: '700', color: 'var(--success-text)', backgroundColor: 'var(--success-bg)', padding: '2px 8px', borderRadius: '10px' }}>
                          {remainingText(eng.remaining)}
                        </span>
                      )
                    ) : (
                      <span style={{ marginInlineStart: 'auto', fontSize: '11px', fontWeight: '700', color: 'var(--warning-text)', backgroundColor: 'var(--warning-bg)', padding: '2px 8px', borderRadius: '10px' }}>
                        {eng.maxDailyInspections != null ? `وصل حده لهذا اليوم (${eng.assignedThatDay}/${eng.maxDailyInspections})` : 'مشغول في هذا اليوم'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Price Adjustment */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>السعر المبدئي</div>
              <div style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-main)' }}>{formatPrice(order.initialPrice)}</div>
            </div>
            <div style={{ width: '150px' }}>
              <label htmlFor="final-price" style={labelStyle}>السعر النهائي (د.أ)</label>
              <input
                id="final-price"
                type="number"
                min="1"
                max="10000"
                step="any"
                value={finalPrice}
                disabled={busy}
                onChange={(e) => setFinalPrice(e.target.value)}
                style={{ ...inputStyle, padding: '10px', fontSize: '16px', fontWeight: '700', textAlign: 'center' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="price-reason" style={labelStyle}>
              سبب التعديل (يظهر للعميل){priceChanged ? ' — مطلوب لأن السعر تغيّر' : ' — اختياري'}
            </label>
            <input
              id="price-reason"
              type="text"
              maxLength={500}
              value={reason}
              disabled={busy}
              onChange={(e) => setReason(e.target.value)}
              style={inputStyle}
            />
          </div>

          {error && (
            <div role="alert" style={{ marginBottom: '14px', backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px' }}>
              {error}
            </div>
          )}

          {rejecting && (
            <div style={{ marginBottom: '14px', border: '1px solid var(--danger-border)', borderRadius: '10px', padding: '14px', backgroundColor: 'var(--danger-bg)' }}>
                           <div style={labelStyle}>سبب الرفض (يظهر للعميل كما هو)</div>
              {!reasons && <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>جارٍ تحميل الأسباب…</div>}
              {reasons?.map((r) => (
                <label
                  key={r.code}
                  style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '8px 0', fontSize: '13px', color: 'var(--text-main)', cursor: busy ? 'not-allowed' : 'pointer' }}
                >
                  <input
                    type="radio"
                    name="reject-code"
                    value={r.code}
                    checked={rejectCode === r.code}
                    disabled={busy}
                    onChange={() => setRejectCode(r.code)}
                    style={{ marginTop: '3px' }}
                  />
                  <span>{r.textAr}</span>
                </label>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
                              <span />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => { setRejecting(false); setError(''); }}
                    style={{ border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-sub)', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer' }}
                  >
                    تراجع
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={sendReject}
                    style={{ border: 'none', backgroundColor: '#dc2626', color: '#ffffff', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer' }}
                  >
                    {busy ? 'جارٍ الإرسال…' : 'تأكيد الرفض'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
            <button
              type="button"
              disabled={busy || (engineers?.items.length ?? 0) === 0}
              onClick={sendPrice}
              style={{
                backgroundColor: busy ? '#7fb3b7' : '#0d6e75', color: '#ffffff', border: 'none', padding: '12px 24px',
                borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer'
              }}
            >
              {busy && !rejecting ? 'جارٍ الإرسال…' : 'أرسل السعر للعميل'}
            </button>
            {!rejecting && (
              <button
                type="button"
                disabled={busy}
                onClick={() => { setRejecting(true); setError(''); }}
                style={{
                  backgroundColor: 'var(--bg-card)', color: 'var(--danger-text)', border: '1px solid #ef4444', padding: '12px 20px',
                  borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer'
                }}
              >
                رفض الطلب
              </button>
            )}
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
            بعد الإرسال، يصل العميل إشعار للموافقة على السعر قبل الدفع.
          </p>
        </>
      ) : (
        <>
          {/* not waiting for the office: the situation and the history */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
            <InfoRow label="السعر المبدئي" value={formatPrice(order.initialPrice)} />
            {order.finalPrice != null && <InfoRow label="السعر النهائي" value={formatPrice(order.finalPrice)} />}
            {order.priceReason && <InfoRow label="سبب تعديل السعر" value={order.priceReason} />}
            {order.rejectionReason && <InfoRow label="سبب الرفض" value={order.rejectionReason} />}
            {order.status === 'Cancelled' && order.cancelledBy && (
              <InfoRow label="ألغاه" value={{ Office: 'المكتب', Client: 'العميل', System: 'النظام (انتهت المهلة)' }[order.cancelledBy] ?? order.cancelledBy} />
            )}
            {order.status === 'Cancelled' && order.cancellationReason && <InfoRow label="سبب الإلغاء" value={order.cancellationReason} />}
            {order.payment?.refundAmount != null && (
              <InfoRow
                label="المبلغ المسترد للعميل"
                value={`${formatPrice(order.payment.refundAmount)}${order.payment.refundedAt ? ` · ${formatUtcDate(order.payment.refundedAt)}` : ''}`}
              />
            )}
            {order.engineer && <InfoRow label="المهندس" value={`${order.engineer.fullName} · ${order.engineer.specialty}`} />}
            {order.payment && (
              <InfoRow
                label="الدفع"
                value={`${paymentStatusLabel(order.payment.status)} · ${formatPrice(order.payment.amount)}${order.payment.paidAt ? ` · ${formatUtcDate(order.payment.paidAt)}` : ''}`}
              />
            )}
            {order.payment?.commissionPercent > 0 && (
              <>
                <InfoRow label={`عمولة المنصة (${order.payment.commissionPercent}%)`} value={formatPrice(order.payment.commissionAmount)} />
                <InfoRow label="صافي المكتب" value={formatPrice(order.payment.netAmount)} />
              </>
            )}
            {order.report && (
              <InfoRow
                label="التقرير"
                value={`${order.report.reportNo} · ${order.report.status === 'Issued' ? 'صدر' : 'مسودة'}${order.report.overallScore != null ? ` · ${order.report.overallScore}/100` : ''}`}
              />
            )}
            {order.report && (
              <Link to={`/company/orders/${order.id}/report`} style={{ alignSelf: 'flex-start', color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', textDecoration: 'none' }}>
                عرض التقرير كاملاً ←
              </Link>
            )}
          </div>

          {order.isExpired && (
            <div style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-sub)', borderRadius: '10px', padding: '12px 14px', fontSize: '13px', marginBottom: '20px' }}>
              انتهى موعد هذا الطلب قبل إتمامه، ولا يمكن اتخاذ أي إجراء عليه.
            </div>
          )}

          {order.canCancel && (
            <div style={{ marginBottom: '20px' }}>
              {error && (
                <div role="alert" style={{ marginBottom: '12px', backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px' }}>
                  {error}
                </div>
              )}
              {cancelling ? (
                <div style={{ border: '1px solid var(--danger-border)', borderRadius: '10px', padding: '14px', backgroundColor: 'var(--danger-bg)' }}>
                  <div style={labelStyle}>سبب الإلغاء (يصل للعميل بالإيميل)</div>
                  {!cancelReasons && <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>جارٍ تحميل الأسباب…</div>}
                  {cancelReasons?.map((r) => (
                    <label
                      key={r.code}
                      style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', padding: '8px 0', fontSize: '13px', color: 'var(--text-main)', cursor: busy ? 'not-allowed' : 'pointer' }}
                    >
                      <input
                        type="radio"
                        name="cancel-code"
                        value={r.code}
                        checked={cancelCode === r.code}
                        disabled={busy}
                        onChange={() => setCancelCode(r.code)}
                        style={{ marginTop: '3px' }}
                      />
                      <span>{r.textAr}</span>
                    </label>
                  ))}
                  <div style={{ marginTop: '8px', backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', fontWeight: '700', lineHeight: 1.6 }}>
                    رح يرجع للعميل كامل المبلغ، وبيوصله إيميل بالسبب.
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '12px' }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => { setCancelling(false); setCancelCode(''); setError(''); }}
                      style={{ border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-sub)', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer' }}
                    >
                      تراجع
                    </button>
                    <button
                      type="button"
                      disabled={busy || !cancelCode}
                      onClick={sendCancel}
                      style={{ border: 'none', backgroundColor: '#dc2626', color: '#ffffff', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: busy || !cancelCode ? 'not-allowed' : 'pointer', opacity: busy || !cancelCode ? 0.6 : 1 }}
                    >
                      {busy ? 'جارٍ الإلغاء…' : 'تأكيد الإلغاء'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setCancelling(true); setError(''); }}
                  style={{
                    backgroundColor: 'var(--bg-card)', color: 'var(--danger-text)', border: '1px solid #ef4444', padding: '10px 20px',
                    borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: 'pointer'
                  }}
                >
                  إلغاء الحجز
                </button>
              )}
            </div>
          )}

          <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '10px' }}>سجل الطلب</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {order.history.map((h, i) => {
              const note = historyNote(h);
              return (
                <div key={`${h.toStatus}-${h.changedAt}-${i}`} style={{ fontSize: '12px', color: 'var(--text-sub)', borderInlineStart: '3px solid var(--border-strong)', paddingInlineStart: '10px' }}>
                  <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>
                    {historyLabel(h)} ({ROLE_LABELS[h.changedBy] ?? h.changedBy})
                  </div>
                  <div style={{ color: 'var(--text-faint)' }}>{formatUtcDateTime(h.changedAt)}</div>
                  {note && <div>{note}</div>}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function CompanyOrders() {
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState('new');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState('');

  const [listResult, setListResult] = useState({ key: null, data: null, error: null });
  const [lastList, setLastList] = useState(null);

  const listKey = JSON.stringify({ tab, date, page, reloadKey });
  const listLoading = listResult.key !== listKey;

  const goLogin = () => navigate('/login', { replace: true, state: { from: location.pathname } });

  useEffect(() => {
    let ignore = false;
    const { tab: t, date: d, page: p } = JSON.parse(listKey);
    listOrders({ tab: t, date: d, page: p, pageSize: PAGE_SIZE })
      .then((res) => {
        if (ignore) return;
        setListResult({ key: listKey, data: res, error: null });
        setLastList(res);
      })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true, state: { from: '/company/orders' } });
        else setListResult({ key: listKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [listKey, navigate]);

  const list = listLoading ? lastList : listResult.data;
  const listError = listLoading ? null : listResult.error;
  const items = list?.items ?? [];
  const totalPages = list ? Math.max(1, Math.ceil(list.total / list.pageSize)) : 1;

  // the selected order: the clicked one if it is on this page, otherwise the first
  const activeId = items.some((o) => o.id === selectedId) ? selectedId : (items[0]?.id ?? null);

  const [detailResult, setDetailResult] = useState({ key: null, data: null, error: null });
  const detailKey = activeId ? JSON.stringify({ activeId, reloadKey }) : null;
  const detailLoading = detailKey !== null && detailResult.key !== detailKey;

  useEffect(() => {
    if (!activeId) return undefined;
    let ignore = false;
    getOrder(activeId)
      .then((order) => (order.needsDecision
        ? getAvailableEngineers(activeId).then((engineers) => ({ order, engineers }))
        : { order, engineers: null }))
      .then((data) => {
        if (!ignore) setDetailResult({ key: detailKey, data, error: null });
      })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true, state: { from: '/company/orders' } });
        else setDetailResult({ key: detailKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [activeId, detailKey, navigate]);

  const detail = detailLoading ? null : detailResult.data;
  const detailError = detailLoading || !activeId ? null : detailResult.error;

  const chooseTab = (key) => {
    setTab(key);
    setPage(1);
    setSelectedId(null);
    setNotice('');
  };

  const changeDate = (value) => {
    setDate(value);
    setPage(1);
    setSelectedId(null);
  };

  const reload = () => setReloadKey((k) => k + 1);

  // after a successful accept / reject (or a 401 from them)
  const onDone = (text, expired) => {
    if (expired) { goLogin(); return; }
    setNotice(text);
    setSelectedId(null);
    reload();
  };

  return (
    <div style={{ maxWidth: '1040px' }}>
      {/* Header */}
      <div style={{ marginBottom: '20px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>
          الطلبات وتعيين المهندس
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          اقبل الطلب، عيّن مهندس، وحدد السعر النهائي ليوافق عليه العميل.
        </p>
      </div>

      {notice && (
        <div role="status" style={{ backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)', color: 'var(--success-text)', borderRadius: '10px', padding: '12px 16px', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>
          {notice}
        </div>
      )}

      {/* Filter Tabs / Pills (the numbers come from the API) + day filter */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
        {OFFICE_TABS.map((t) => {
          const isSelected = tab === t.key;
          const count = list?.counts?.[t.key];
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => chooseTab(t.key)}
              style={{
                padding: '6px 16px',
                borderRadius: '20px',
                border: 'none',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
                backgroundColor: isSelected ? 'var(--success-bg)' : 'var(--primary-light)',
                color: isSelected ? 'var(--success-text)' : 'var(--primary-text)',
                transition: 'all 0.2s'
              }}
            >
              {t.label}{count !== undefined ? ` (${count})` : ''}
            </button>
          );
        })}

        <div style={{ marginInlineStart: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label htmlFor="orders-date" style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>يوم الفحص</label>
          <input
            id="orders-date"
            type="date"
            value={date}
            onChange={(e) => changeDate(e.target.value)}
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', color: 'var(--text-main)' }}
          />
          {date && (
            <button
              type="button"
              onClick={() => changeDate('')}
              style={{ color: 'var(--primary-text)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', backgroundColor: 'transparent' }}
            >
              مسح
            </button>
          )}
        </div>
      </div>

      {listError && (
        <div role="alert" style={{ ...card, border: '1px solid var(--danger-border)', padding: '24px', color: 'var(--danger-text)', fontSize: '14px' }}>
          <p style={{ margin: '0 0 12px' }}>{ordersLoadErrorMessage(listError)}</p>
          <button
            type="button"
            onClick={reload}
            style={{ color: 'var(--primary-text)', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {!listError && !list && (
        <div style={{ ...card, padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
          جارٍ تحميل الطلبات…
        </div>
      )}

      {!listError && list && items.length === 0 && (
        <div style={{ ...card, padding: '40px 24px', textAlign: 'center', color: 'var(--text-sub)', fontSize: '15px', opacity: listLoading ? 0.6 : 1 }}>
          {date ? 'لا توجد طلبات في هذا التصنيف بهذا اليوم.' : 'لا توجد طلبات في هذا التصنيف.'}
        </div>
      )}

      {/* 2-Column Grid: In RTL, Item 1 is Right Column (Orders List), Item 2 is Left Column (Details) */}
      {!listError && items.length > 0 && (
        <div className="tq-r-stack" style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          {/* Right Column in RTL: Orders List Cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', opacity: listLoading ? 0.6 : 1, transition: 'opacity 0.15s' }}>
            {items.map((o) => {
              const isSelected = activeId === o.id;
              return (
                <div
                  key={o.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => { setSelectedId(o.id); setNotice(''); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { setSelectedId(o.id); setNotice(''); } }}
                  style={{
                    ...card,
                    border: isSelected ? '2px solid #0d6e75' : '1px solid var(--border-color)',
                    padding: '18px 20px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
                      {propertyTypeLabel(o.propertyType)}، {o.address}
                    </h3>
                    <Badge order={o} />
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    {o.clientName} · {formatAppointment(o)}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-faint)' }}>
                    {propertyTypeLabel(o.propertyType)} · {o.areaM2} م² · {formatPrice(o.finalPrice ?? o.initialPrice)}
                    {o.engineerName ? ` · ${o.engineerName}` : ''}
                  </div>
                </div>
              );
            })}

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                <button type="button" disabled={page <= 1 || listLoading} onClick={() => { setPage((p) => p - 1); setSelectedId(null); }} style={pagerButton(page <= 1 || listLoading)}>
                  السابق
                </button>
                <span style={{ fontSize: '12px', color: 'var(--text-sub)', fontWeight: '600' }}>{page} / {totalPages}</span>
                <button type="button" disabled={page >= totalPages || listLoading} onClick={() => { setPage((p) => p + 1); setSelectedId(null); }} style={pagerButton(page >= totalPages || listLoading)}>
                  التالي
                </button>
              </div>
            )}
          </div>

          {/* Left Column in RTL: Selected Order Assignment Details */}
          <div>
            {detailError && (
              <div role="alert" style={{ ...card, border: '1px solid var(--danger-border)', padding: '24px', color: 'var(--danger-text)', fontSize: '14px' }}>
                <p style={{ margin: '0 0 12px' }}>{ordersLoadErrorMessage(detailError)}</p>
                <button
                  type="button"
                  onClick={reload}
                  style={{ color: 'var(--primary-text)', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
                >
                  إعادة المحاولة
                </button>
              </div>
            )}
            {!detailError && !detail && (
              <div style={{ ...card, padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
                جارٍ تحميل تفاصيل الطلب…
              </div>
            )}
            {!detailError && detail && (
              <OrderPanel
                key={detailKey}
                order={detail.order}
                engineers={detail.engineers}
                onDone={onDone}
                onReload={reload}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
