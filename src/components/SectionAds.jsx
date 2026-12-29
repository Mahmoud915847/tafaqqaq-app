import React from 'react';
import { adImageSrc, countAdClick } from '../api/ads';

// «شركات قد تحتاجها»: the ads of maintenance companies, at the end of the client's report (GET /ads).
// Only the sections that are not fine (needs maintenance or bad) ask for ads, so only those are shown.
//   ads      : [{ sectionTypeId, adId, companyName, description, phone, websiteUrl, imageUrl }]
//   sections : the report sections in display order [{ sectionTypeId, nameAr }]
// The text is plain text (React escapes it) and the links open in a new tab.

const linkButton = { display: 'inline-block', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', textDecoration: 'none' };

function AdCard({ ad }) {
  return (
    <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '14px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <img src={adImageSrc(ad.imageUrl)} alt={`إعلان ${ad.companyName}`} loading="lazy"
        style={{ width: '100%', height: '140px', objectFit: 'cover', backgroundColor: 'var(--bg-muted)', display: 'block' }} />
      <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
        <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)' }}>{ad.companyName}</div>
        <p style={{ fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.7, margin: 0, overflowWrap: 'anywhere' }}>{ad.description}</p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '8px' }}>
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
  );
}

export default function SectionAds({ ads, sections }) {
  const groups = sections
    .map((s) => ({ section: s, items: (ads ?? []).filter((a) => a.sectionTypeId === s.sectionTypeId) }))
    .filter((g) => g.items.length > 0);
  if (groups.length === 0) return null;

  return (
    <section aria-label="شركات قد تحتاجها" style={{ margin: 0 }}>
      <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 4px' }}>شركات قد تحتاجها</h2>
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 16px' }}>إعلانات شركات صيانة للبنود التي تحتاج معالجة في تقريرك.</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {groups.map(({ section, items }) => (
          <div key={section.sectionTypeId}>
            <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-sub)', margin: '0 0 10px' }}>لبند: {section.nameAr}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '14px' }}>
              {items.map((ad) => <AdCard key={ad.adId} ad={ad} />)}
            </div>
          </div>
        ))}
      </div>
      <p style={{ fontSize: '11px', color: 'var(--text-faint)', margin: '12px 0 0' }}>هذه إعلانات مدفوعة، وليست توصية من تفقّد.</p>
    </section>
  );
}
