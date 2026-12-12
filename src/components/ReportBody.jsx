import React from 'react';
import AuthImage from './AuthImage';
import { propertyTypeLabel } from '../api/offices';
import { formatBookingDate } from '../api/bookings';
import { ratingBadge, reportCard } from '../api/reportView';

// The read-only body of a report (score, summary, details, sections with photos).
// Used by the client's report page and the office's report page. `report` is the API's report view.

function scoreColor(score) {
  if (score >= 75) return '#10b981';
  if (score >= 50) return '#f59e0b';
  return '#ef4444';
}

function ScoreRing({ score }) {
  const circumference = 226;   // 2 * pi * 36
  const value = Math.max(0, Math.min(100, score ?? 0));
  return (
    <div style={{ position: 'relative', width: '84px', height: '84px', flexShrink: 0 }}>
      <svg width="84" height="84" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r="36" fill="none" stroke="#e2e8f0" strokeWidth="6" />
        {score != null && (
          <circle
            cx="42" cy="42" r="36" fill="none" stroke={scoreColor(value)} strokeWidth="6"
            strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value / 100)}
            strokeLinecap="round" transform="rotate(-90 42 42)"
          />
        )}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '24px', fontWeight: '800', color: '#0c232f', lineHeight: 1 }}>{score ?? '—'}</span>
        <span style={{ fontSize: '10px', color: '#64748b' }}>من 100</span>
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <span style={{ color: '#64748b' }}>{label}: </span>
      <span style={{ fontWeight: '700', color: '#0c232f' }}>{value}</span>
    </div>
  );
}

function SectionCard({ section }) {
  const badge = ratingBadge(section.rating);
  return (
    <div style={reportCard}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0c232f', margin: 0 }}>{section.nameAr}</h3>
        <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '10px' }}>
          {badge.label}
        </span>
      </div>
      <p style={{ fontSize: '13px', color: section.notes ? '#475569' : '#94a3b8', margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>
        {section.notes || 'لا توجد ملاحظات على هذا البند.'}
      </p>
      {section.photos.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px' }}>
          {section.photos.map((p) => (
            <AuthImage
              key={p.id}
              src={p.url}
              alt={p.caption || `صورة من بند ${section.nameAr}`}
              style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '8px' }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ReportBody({ report }) {
  const p = report.property;
  const sections = [...report.sections].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <>
      <div style={{ ...reportCard, padding: '28px 36px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
        <ScoreRing score={report.overallScore} />

        <div style={{ flex: 1, minWidth: '220px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px' }}>الملخص العام</div>
          <div style={{ fontSize: '14px', color: '#0c232f', whiteSpace: 'pre-wrap' }}>
            {report.summary || 'لا يوجد ملخص.'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
          <Detail label="الشركة" value={report.officeName} />
          <Detail label="المهندس" value={`${report.engineerName} (${report.engineerSpecialty})`} />
          <Detail label="تاريخ الفحص" value={formatBookingDate(report.inspectionDate)} />
          <Detail label="العقار" value={`${propertyTypeLabel(p.type)} • ${p.areaM2} م²${p.floor != null ? ` • الطابق ${p.floor}` : ''}`} />
          {p.buildingAge != null && <Detail label="عمر البناء" value={`${p.buildingAge} سنة`} />}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        {sections.map((s) => <SectionCard key={s.sectionTypeId} section={s} />)}
      </div>
    </>
  );
}
