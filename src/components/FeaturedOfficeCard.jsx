import { Link, useNavigate } from 'react-router-dom';
import OfficeAvatar from './OfficeAvatar';
import { formatPricePerM2 } from '../api/offices';

// A featured (paid placement) office on the Home page.
// Same layout as the "top rated" cards, with an amber accent so it is clear why the office is shown here.
// office: one item of GET /offices/featured
export default function FeaturedOfficeCard({ office: c }) {
  const navigate = useNavigate();

  return (
    <div
      className="home-card"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderRadius: '16px',
        border: '1px solid var(--warning-border)',
        padding: '24px',
        boxShadow: '0 4px 14px rgba(217, 119, 6, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}
    >
      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <OfficeAvatar office={c} size={46} />
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: '0 0 3px' }}>
              <Link to={`/company/${c.id}`} style={{ color: 'var(--text-main)' }}>{c.name}</Link>
            </h3>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {c.city}، الأردن
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', flexShrink: 0 }}>
          <span style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '12px' }}>
            مميّزة
          </span>
          <span style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '12px' }}>
            موثّقة
          </span>
        </div>
      </div>

      {/* Rating */}
      <div style={{ fontSize: '13px', fontWeight: '700', color: c.ratingCount > 0 ? 'var(--warning-text)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
        {c.ratingCount > 0 ? (
          <>
            <span>★</span>
            <span>{Number(c.ratingAvg).toFixed(1)} ({c.ratingCount} تقييم)</span>
          </>
        ) : (
          <span>جديد · لا تقييمات بعد</span>
        )}
      </div>

      {/* Stats */}
      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
        {c.engineerCount} مهندس • {c.dailyCapacity} فحوصات يومياً
      </div>

      {/* Price and CTA */}
      <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
        <div style={{ fontSize: '14px', color: 'var(--text-main)', marginBottom: '10px' }}>
          ابتداءً من <span style={{ fontWeight: '800', color: 'var(--primary-text)', fontSize: '18px' }}>{formatPricePerM2(c.startingPricePerM2)}</span>
        </div>

        <button
          type="button"
          className="home-btn home-btn--solid home-btn--wide"
          onClick={() => navigate(`/book-inspection?company=${c.id}`)}
          style={{
            width: '100%',
            backgroundColor: '#0d6e75',
            color: '#ffffff',
            padding: '10px',
            borderRadius: '8px',
            fontWeight: '700',
            fontSize: '14px',
            cursor: 'pointer'
          }}
        >
          احجز فحص
        </button>
      </div>
    </div>
  );
}