import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { listMyProperties, propertiesErrorMessage } from '../../api/properties';
import { propertyTypeLabel } from '../../api/offices';
import { clientStatusBadge, formatBookingDate, bookingNumber } from '../../api/bookings';

// GET /client/properties: each property with its bookings and issued reports; «احجز فحص لنفس العقار» books it again.

const PAGE_SIZE = 10;
const card = { backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '22px 26px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' };
const primaryButton = { backgroundColor: '#0d6e75', color: '#ffffff', padding: '10px 22px', borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', border: 'none' };
const outlineButton = { ...primaryButton, backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', border: '1.5px solid #0d6e75' };

function details(p) {
  const rows = [`${p.areaM2} م²`];
  if (p.floor !== null && p.floor !== undefined) rows.push(`طابق ${p.floor}`);
  if (p.bedrooms !== null && p.bedrooms !== undefined) rows.push(`${p.bedrooms} غرف نوم`);
  if (p.bathrooms !== null && p.bathrooms !== undefined) rows.push(`${p.bathrooms} حمامات`);
  if (p.buildingAge !== null && p.buildingAge !== undefined) rows.push(`عمر البناء ${p.buildingAge} سنة`);
  if (p.hasElevator) rows.push('مصعد');
  if (p.hasParking) rows.push('موقف');
  return rows.join(' • ');
}

function PropertyCard({ item, onBookAgain }) {
  const { property: p, bookings } = item;
  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px', flexWrap: 'wrap', marginBottom: '14px' }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>{propertyTypeLabel(p.type)}</div>
          <div style={{ fontSize: '13px', color: 'var(--text-sub)', marginBottom: '4px' }}>{p.address}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{details(p)}</div>
        </div>
        <button type="button" onClick={() => onBookAgain(item.id)} style={primaryButton}>احجز فحص لنفس العقار</button>
      </div>

      <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>
        الفحوصات ({bookings.length})
      </div>
      {bookings.length === 0 ? (
        <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>لا يوجد فحوصات لهذا العقار بعد.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {bookings.map((b) => {
            const badge = clientStatusBadge(b);
            return (
              <div key={b.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', padding: '10px 0', borderTop: '1px solid var(--border-light)' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>{b.officeName}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {formatBookingDate(b.scheduledDate)} • طلب #{bookingNumber(b.id)}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '10px' }}>{badge.text}</span>
                  {b.report && (
                    <Link to={`/report/${b.id}`} style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary-text)' }}>
                      التقرير{b.report.overallScore !== null && b.report.overallScore !== undefined ? ` (${b.report.overallScore}/100)` : ''}
                    </Link>
                  )}
                  <Link to={`/booking/${b.id}`} style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary-text)' }}>التفاصيل</Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MyProperties() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const requestKey = `${page}|${reloadKey}`;
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    listMyProperties({ page, pageSize: PAGE_SIZE })
      .then((data) => { if (!ignore) setResult({ key: requestKey, data, error: null }); })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true, state: { from: '/my-properties' } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [requestKey, page, navigate]);

  const data = loading ? null : result.data;
  const error = loading ? null : result.error;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  // book the same property again: pick an office first, then the booking page uses the saved details
  const bookAgain = (propertyId) => navigate(`/companies?property=${encodeURIComponent(propertyId)}`);

  let content;
  if (loading) {
    content = <div style={{ ...card, textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>جارٍ تحميل عقاراتك…</div>;
  } else if (error) {
    content = (
      <div role="alert" style={{ ...card, textAlign: 'center' }}>
        <p style={{ margin: '0 0 14px', color: 'var(--danger-text)', fontSize: '14px' }}>{propertiesErrorMessage(error)}</p>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)} style={outlineButton}>إعادة المحاولة</button>
      </div>
    );
  } else if (data.items.length === 0) {
    content = (
      <div style={{ ...card, textAlign: 'center', padding: '44px 24px' }}>
        <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>لا يوجد لديك عقارات بعد</div>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 18px', lineHeight: 1.7 }}>
          عقاراتك بتظهر هون تلقائياً بعد أول حجز فحص.
        </p>
        <button type="button" onClick={() => navigate('/companies')} style={primaryButton}>تصفّح الشركات</button>
      </div>
    );
  } else {
    content = (
      <>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {data.items.map((item) => <PropertyCard key={item.id} item={item} onBookAgain={bookAgain} />)}
        </div>
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '20px' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ ...outlineButton, opacity: page <= 1 ? 0.5 : 1 }}>السابق</button>
            <span style={{ fontSize: '13px', color: 'var(--text-sub)', fontWeight: '600' }}>صفحة {page} من {totalPages}</span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ ...outlineButton, opacity: page >= totalPages ? 0.5 : 1 }}>التالي</button>
          </div>
        )}
      </>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />
      <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '36px 24px 80px', width: '100%', flex: 1 }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>عقاراتي</h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>عقاراتك وتاريخ فحوصاتها وتقاريرها.</p>
        </div>
        {content}
      </main>
      <Footer />
    </div>
  );
}
