import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import OfficeAvatar from '../../components/OfficeAvatar';
import { propertyTypeLabel, formatPrice } from '../../api/offices';
import {
  listMyBookings, CLIENT_TABS, clientStatusBadge, formatAppointment, bookingNumber, myBookingsErrorMessage, formatUtcDateTime,
} from '../../api/bookings';

// GET /client/bookings?tab=&page=&pageSize=
const PAGE_SIZE = 10;

const pagerButton = (disabled) => ({
  padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)',
  color: disabled ? 'var(--text-faint)' : 'var(--primary-text)', fontSize: '13px', fontWeight: '700',
  cursor: disabled ? 'not-allowed' : 'pointer'
});

// the price the client should look at, with what kind of price it is
function priceText(b) {
  if (b.status === 'PriceProposed') return `السعر المقترح: ${formatPrice(b.finalPrice)}`;
  if (b.finalPrice != null) return `السعر النهائي: ${formatPrice(b.finalPrice)}`;
  return `السعر المبدئي: ${formatPrice(b.initialPrice)}`;
}

// every card opens the details; the button text says what the client can do there
function actionOf(b) {
  if (!b.isExpired && b.status === 'PriceProposed') return { text: 'راجع السعر', primary: true };
  if (!b.isExpired && b.status === 'PriceApproved') return { text: 'التفاصيل والدفع', primary: true };
  return { text: 'التفاصيل', primary: false };
}

export default function MyBookings() {
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null }); // last answer from the API
  const [lastData, setLastData] = useState(null);   // kept while the next request loads (no flicker)

  // One key per request: when it differs from the last answer's key, we are loading
  const requestKey = JSON.stringify({ tab, page, reloadKey });
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;                         // drop answers that arrive after a newer request
    const { tab: t, page: p } = JSON.parse(requestKey);
    listMyBookings({ tab: t, page: p, pageSize: PAGE_SIZE })
      .then((res) => {
        if (ignore) return;
        setResult({ key: requestKey, data: res, error: null });
        setLastData(res);
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [requestKey, navigate, location.pathname]);

  const data = loading ? lastData : result.data;
  const error = loading ? null : result.error;
  const items = data?.items ?? [];
  // the most recently made booking (only judged on the first page of «الكل», where it is certain)
  const latestId = tab === 'all' && page === 1 && items.length > 1
    ? items.reduce((a, b) => (new Date(b.createdAt) > new Date(a.createdAt) ? b : a)).id
    : null;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const chooseTab = (key) => {
    setTab(key);
    setPage(1);                                 // a new tab starts from the first page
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

      <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '36px 24px 80px', width: '100%', flex: 1 }}>
        {/* Header matching 10 My Bookings.png */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <button
            type="button"
            onClick={() => navigate('/companies')}
            style={{
              backgroundColor: '#0d6e75',
              color: '#ffffff',
              padding: '10px 22px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            حجز جديد
          </button>

          <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
            حجوزاتي
          </h1>
        </div>

        {/* Filter Pills matching 10 My Bookings.png (the numbers come from the API) */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          {CLIENT_TABS.map((pill) => {
            const isSel = tab === pill.key;
            const count = data?.counts?.[pill.key];
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => chooseTab(pill.key)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '16px',
                  border: '1px solid',
                  borderColor: isSel ? '#0d6e75' : 'var(--border-color)',
                  backgroundColor: isSel ? 'var(--primary-light)' : 'var(--bg-card)',
                  color: isSel ? 'var(--primary-text)' : 'var(--text-sub)',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {pill.label}{count !== undefined ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {error && (
          <div role="alert" style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--danger-border)', padding: '24px', color: 'var(--danger-text)', fontSize: '14px' }}>
            <p style={{ margin: '0 0 12px' }}>{myBookingsErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              style={{ color: 'var(--primary-text)', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {!error && loading && !data && (
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            جارٍ تحميل حجوزاتك…
          </div>
        )}

        {!error && data && items.length === 0 && (
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '40px 24px', textAlign: 'center', opacity: loading ? 0.6 : 1 }}>
            <p style={{ fontSize: '15px', color: 'var(--text-sub)', margin: '0 0 16px' }}>
              {tab === 'all' ? 'لا توجد لديك حجوزات بعد.' : 'لا توجد حجوزات في هذا التصنيف.'}
            </p>
            <Link to="/companies" style={{ fontSize: '14px', fontWeight: '700', color: 'var(--primary-text)' }}>
              تصفّح الشركات واحجز فحصاً
            </Link>
          </div>
        )}

        {/* Bookings List Cards matching 10 My Bookings.png */}
        {!error && items.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', opacity: loading ? 0.6 : 1, transition: 'opacity 0.15s' }}>
            {items.map((b) => {
              const isLatest = b.id === latestId;
              const badge = clientStatusBadge(b);
              const action = actionOf(b);
              return (
                <div
                  key={b.id}
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderRadius: '14px',
                    border: '1px solid var(--border-color)',
                    padding: '20px 28px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px'
                  }}
                >
                  {/* Action Button */}
                  <Link
                    to={`/booking/${b.id}`}
                    style={{
                      padding: '9px 24px',
                      borderRadius: '8px',
                      border: action.primary ? 'none' : '1.5px solid #0d6e75',
                      backgroundColor: action.primary ? '#0d6e75' : 'var(--bg-card)',
                      color: action.primary ? '#ffffff' : 'var(--primary-text)',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {action.text}
                  </Link>

                  {/* Status Badge & Price Center */}
                  <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <span style={{
                      backgroundColor: badge.bg,
                      color: badge.color,
                      fontSize: '11px',
                      fontWeight: '700',
                      padding: '3px 10px',
                      borderRadius: '12px'
                    }}>
                      {badge.text}
                    </span>
                    {b.reportIssued && (
                      <span style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '12px' }}>
                        التقرير جاهز
                      </span>
                    )}
                    <span style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: '600' }}>
                      {priceText(b)}
                    </span>
                  </div>

                  {/* Booking Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'right', minWidth: 0 }}>
                    <OfficeAvatar office={{ name: b.officeName, logoUrl: b.officeLogoUrl }} size={46} />
                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 4px' }}>
                        {propertyTypeLabel(b.propertyType)} • {b.areaM2} م²
                        <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-faint)', marginInlineStart: '10px' }}>
                          #{bookingNumber(b.id)}
                        </span>
                        {isLatest && (
                          <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-text)', backgroundColor: 'var(--primary-light)', border: '1px solid var(--primary)', borderRadius: '10px', padding: '2px 10px', marginInlineStart: '10px' }}>
                            الأحدث
                          </span>
                        )}
                      </h3>
                      <div style={{ fontSize: '13px', color: 'var(--text-sub)', marginBottom: '3px' }}>
                        {b.officeName}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '3px' }}>
                        {b.address}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        المهندس: {b.engineerName ?? 'لم يُعيَّن بعد'} • {formatAppointment(b)}
                      </div>
                      {b.createdAt && (
                        <div style={{ fontSize: '12px', color: 'var(--text-faint)', marginTop: '3px' }}>
                          أُرسل الطلب: {formatUtcDateTime(b.createdAt)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Paging */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} style={pagerButton(page <= 1 || loading)}>
                  السابق
                </button>
                <span style={{ fontSize: '13px', color: 'var(--text-sub)', fontWeight: '600' }}>
                  صفحة {page} من {totalPages}
                </span>
                <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} style={pagerButton(page >= totalPages || loading)}>
                  التالي
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
