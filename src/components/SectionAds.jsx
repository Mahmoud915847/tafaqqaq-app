import React, { useState } from 'react';
import { adImageSrc, countAdClick } from '../api/ads';

// Ads of maintenance companies under a report section that needs work (GET /ads).
// `ads` = the ads of ONE section (up to 3): the client switches between them by hand.
// The text is plain text (React escapes it) and the links open in a new tab.

const linkButton = { display: 'inline-block', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', textDecoration: 'none' };

export default function SectionAds({ ads }) {
  const [index, setIndex] = useState(0);
  if (!ads || ads.length === 0) return null;
  const ad = ads[Math.min(index, ads.length - 1)];

  return (
    <div style={{ marginTop: '14px', border: '1px solid var(--border-color)', borderRadius: '12px', backgroundColor: 'var(--bg-muted)', padding: '14px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
        <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', padding: '2px 10px', borderRadius: '10px' }}>
          إعلان · شركة صيانة
        </span>
        {ads.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <button type="button" aria-label="الإعلان السابق" onClick={() => setIndex((i) => (i - 1 + ads.length) % ads.length)}
              style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid var(--border-strong)', color: 'var(--text-main)', cursor: 'pointer' }}>›</button>
            <span>{Math.min(index, ads.length - 1) + 1} / {ads.length}</span>
            <button type="button" aria-label="الإعلان التالي" onClick={() => setIndex((i) => (i + 1) % ads.length)}
              style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid var(--border-strong)', color: 'var(--text-main)', cursor: 'pointer' }}>‹</button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <img src={adImageSrc(ad.imageUrl)} alt={`إعلان ${ad.companyName}`} loading="lazy"
          style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '8px', flexShrink: 0, backgroundColor: 'var(--bg-card)' }} />
        <div style={{ flex: 1, minWidth: '180px' }}>
          <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>{ad.companyName}</div>
          <p style={{ fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.7, margin: '0 0 10px', overflowWrap: 'anywhere' }}>{ad.description}</p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {ad.phone && (
              <a href={`tel:${ad.phone}`} onClick={() => countAdClick(ad.adId)}
                style={{ ...linkButton, backgroundColor: '#0d6e75', color: '#ffffff' }}>اتصل الآن</a>
            )}
            {ad.websiteUrl && (
              <a href={ad.websiteUrl} target="_blank" rel="noopener noreferrer sponsored" onClick={() => countAdClick(ad.adId)}
                style={{ ...linkButton, border: '1.5px solid #0d6e75', color: 'var(--primary-text)', backgroundColor: 'var(--bg-card)' }}>زيارة الموقع</a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
