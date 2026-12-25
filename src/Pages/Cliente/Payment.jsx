import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { propertyTypeLabel, formatPrice } from '../../api/offices';
import {
  getMyBooking, payBooking, bookingNumber, formatAppointment, bookingLoadErrorMessage, paymentErrorMessage,
} from '../../api/bookings';

// GET /client/bookings/{id} (summary and canPay), POST /client/bookings/{id}/pay { method }
// The payment gateway is simulated: no card data is collected here or sent to our API.

const METHODS = [
  { key: 'card', title: 'بطاقة', hint: 'فيزا / ماستركارد' },
  { key: 'cliq', title: 'CliQ', hint: 'تحويل فوري عبر كليك' },
];

const panel = { backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' };

// why the client cannot pay, in Arabic (the API flag canPay decides; this only explains it)
function notPayableText(b) {
  if (b.isExpired) return 'انتهى موعد هذا الطلب ولم يعد بالإمكان دفعه.';
  if (b.payment?.status === 'Paid') return 'هذا الحجز مدفوع مسبقاً.';
  if (b.status === 'PriceProposed') return 'وافق على السعر أولاً من صفحة الحجز، ثم ادفع.';
  if (b.status === 'Requested' || b.status === 'Accepted') return 'هذا الطلب ما زال بانتظار رد الشركة.';
  return 'هذا الحجز ليس بانتظار الدفع الآن.';
}

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [lastData, setLastData] = useState(null);

  const [method, setMethod] = useState('card');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [paid, setPaid] = useState(false);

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

  const pay = async (chosenMethod) => {
    if (paying) return;
    setPaying(true);
    setPayError('');
    try {
      await payBooking(id, chosenMethod);
      setPaid(true);
      setTimeout(() => navigate(`/booking/${id}`), 1800);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true, state: { from: location.pathname } });
        return;
      }
      setPayError(paymentErrorMessage(err));
      // the booking changed under us (paid, expired, changed by someone else): show its real state
      if (err.status === 409) setReloadKey((k) => k + 1);
      setPaying(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    pay(method);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--bg-page)',
      direction: 'rtl',
      fontFamily: 'var(--font-family)'
    }}>
      <Navbar />

      <main style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px 80px', width: '100%', flex: 1 }}>
        {/* Breadcrumb matching 12 Payment.png */}
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '28px' }}>
          <Link to={`/booking/${id}`} style={{ color: 'var(--primary-text)', fontWeight: '600' }}>
            حجز رقم #{bookingNumber(id)}
          </Link>
          <span style={{ margin: '0 8px' }}>/</span>
          <span style={{ color: 'var(--text-main)', fontWeight: '600' }}>الدفع</span>
        </div>

        {error && (
          <div role="alert" style={{ ...panel, border: '1px solid var(--danger-border)', padding: '24px', color: 'var(--danger-text)', fontSize: '14px' }}>
            <p style={{ margin: '0 0 12px' }}>{bookingLoadErrorMessage(error)}</p>
            {error.status === 404 ? (
              <Link to="/bookings" style={{ color: 'var(--primary-text)', fontWeight: '700' }}>العودة إلى حجوزاتي</Link>
            ) : (
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                style={{ color: 'var(--primary-text)', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
              >
                إعادة المحاولة
              </button>
            )}
          </div>
        )}

        {!error && !b && (
          <div style={{ ...panel, padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            جارٍ تحميل بيانات الدفع…
          </div>
        )}

        {!error && b && paid && (
          <div style={{ ...panel, padding: '48px', textAlign: 'center', maxWidth: '480px', margin: '40px auto' }}>
            <div style={{
              width: '64px',
              height: '64px',
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-text)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '32px',
              fontWeight: 'bold',
              margin: '0 auto 16px'
            }}>
              ✓
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '8px' }}>
              تم الدفع بنجاح!
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 12px' }}>
              تم تأكيد حجزك، وسنعيدك إلى صفحة الحجز.
            </p>
            <Link to={`/booking/${id}`} style={{ color: 'var(--primary-text)', fontWeight: '700', fontSize: '13px' }}>
              الذهاب إلى الحجز الآن
            </Link>
          </div>
        )}

        {!error && b && !paid && !b.canPay && (
          <div style={{ ...panel, padding: '32px', textAlign: 'center', maxWidth: '520px', margin: '40px auto' }}>
            <p style={{ fontSize: '15px', color: 'var(--text-main)', fontWeight: '700', margin: '0 0 8px' }}>
              {notPayableText(b)}
            </p>
            {payError && (
              <p role="alert" style={{ fontSize: '13px', color: 'var(--danger-text)', margin: '0 0 8px' }}>{payError}</p>
            )}
            <Link to={`/booking/${id}`} style={{ color: 'var(--primary-text)', fontWeight: '700', fontSize: '14px' }}>
              العودة إلى تفاصيل الحجز
            </Link>
          </div>
        )}

        {!error && b && !paid && b.canPay && (
          <div className="tq-r-stack" style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '28px', alignItems: 'start' }}>
            {/* Form Column on Right (Child 1 in RTL) matching 12 Payment.png */}
            <div style={{ ...panel, padding: '32px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '8px', textAlign: 'right' }}>
                الدفع الإلكتروني
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 20px' }}>
                اختر طريقة الدفع. لا نطلب بيانات بطاقتك في هذه الصفحة.
              </p>

              <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div role="radiogroup" aria-label="طريقة الدفع" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {METHODS.map((m) => {
                    const selected = method === m.key;
                    return (
                      <label
                        key={m.key}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', borderRadius: '10px',
                          border: selected ? '2px solid #0d6e75' : '1px solid var(--border-strong)',
                          backgroundColor: selected ? 'var(--primary-light)' : 'var(--bg-card)',
                          cursor: paying ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <input
                          type="radio"
                          name="method"
                          value={m.key}
                          checked={selected}
                          disabled={paying}
                          onChange={() => setMethod(m.key)}
                        />
                        <span>
                          <span style={{ display: 'block', fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>{m.title}</span>
                          <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)' }}>{m.hint}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div style={{ backgroundColor: 'var(--warning-bg)', border: '1px solid var(--warning-border)', color: 'var(--warning-text)', borderRadius: '10px', padding: '12px 14px', fontSize: '12px', lineHeight: 1.7 }}>
                  هذه عملية دفع تجريبية: لا يتم خصم أي مبلغ حقيقي.
                </div>

                {payError && (
                  <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '12px 14px', fontSize: '13px' }}>
                    {payError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={paying}
                  style={{
                    width: '100%',
                    backgroundColor: paying ? '#7fb3b7' : '#0d6e75',
                    color: '#ffffff',
                    padding: '13px',
                    borderRadius: '8px',
                    fontSize: '15px',
                    fontWeight: '700',
                    marginTop: '4px',
                    cursor: paying ? 'not-allowed' : 'pointer'
                  }}
                >
                  {paying ? 'جارٍ الدفع…' : `ادفع ${formatPrice(b.finalPrice)}`}
                </button>

                {/* development only: makes the simulated gateway refuse the payment */}
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    disabled={paying}
                    onClick={() => pay('test-decline')}
                    style={{ width: '100%', border: '1.5px dashed #b91c1c', color: 'var(--danger-text)', backgroundColor: 'var(--bg-card)', padding: '10px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: paying ? 'not-allowed' : 'pointer' }}
                  >
                    تجربة رفض الدفع (للتطوير فقط)
                  </button>
                )}
              </form>
            </div>

            {/* Left Summary Card (Child 2 in RTL) matching 12 Payment.png */}
            <div style={{ ...panel, padding: '24px 28px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '20px' }}>
                ملخص الحجز
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{b.office.name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>الشركة</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{propertyTypeLabel(b.property.type)} • {b.property.areaM2} م²</span>
                  <span style={{ color: 'var(--text-muted)' }}>العقار</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{formatAppointment(b)}</span>
                  <span style={{ color: 'var(--text-muted)' }}>الموعد</span>
                </div>
                {b.engineer && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{b.engineer.fullName}</span>
                    <span style={{ color: 'var(--text-muted)' }}>المهندس</span>
                  </div>
                )}
              </div>

              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '24px', fontWeight: '900', color: 'var(--primary-text)' }}>
                  {formatPrice(b.finalPrice)}
                </span>
                <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>
                  الإجمالي
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
