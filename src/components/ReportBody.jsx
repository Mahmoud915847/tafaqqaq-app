import React from 'react';
import AuthImage from './AuthImage';
import { propertyTypeLabel } from '../api/offices';
import { formatBookingDate } from '../api/bookings';
import { ratingBadge, urgencyBadge, reportCard, formatRepairRange } from '../api/reportView';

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
        <circle cx="42" cy="42" r="36" fill="none" stroke="var(--border-color)" strokeWidth="6" />
        {score != null && (
          <circle
            cx="42" cy="42" r="36" fill="none" stroke={scoreColor(value)} strokeWidth="6"
            strokeDasharray={circumference} strokeDashoffset={circumference * (1 - value / 100)}
            strokeLinecap="round" transform="rotate(-90 42 42)"
          />
        )}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-main)', lineHeight: 1 }}>{score ?? '—'}</span>
        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>من 100</span>
      </div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div>
      <span style={{ color: 'var(--text-muted)' }}>{label}: </span>
      <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{value}</span>
    </div>
  );
}

const aiLabel = { fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' };

// The AI's plain-words explanation of what the engineer wrote (the engineer's own note stays above it)
function SectionExplanation({ explanation }) {
  const badge = urgencyBadge(explanation.urgency);
  return (
    <div style={{ backgroundColor: 'var(--bg-page)', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '14px 16px', margin: '0 0 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--primary-text)' }}>الشرح المفصّل</span>
        <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '11px', fontWeight: '700', padding: '2px 10px', borderRadius: '10px' }}>
          {badge.label}
        </span>
      </div>
      {explanation.explanation && <p style={{ fontSize: '13px', color: 'var(--text-main)', margin: '0 0 8px' }}>{explanation.explanation}</p>}
      {explanation.meaning && (
        <p style={{ fontSize: '13px', color: 'var(--text-sub)', margin: '0 0 8px' }}>
          <strong style={{ color: 'var(--text-main)' }}>ماذا يعني لك: </strong>{explanation.meaning}
        </p>
      )}
      {explanation.action && (
        <p style={{ fontSize: '13px', color: 'var(--text-sub)', margin: 0 }}>
          <strong style={{ color: 'var(--text-main)' }}>الإجراء المقترح: </strong>{explanation.action}
        </p>
      )}
    </div>
  );
}

// Overview and the sections that need action (most urgent first, in the order the API sends them)
function AiOverview({ ai, sections }) {
  return (
    <div style={{ ...reportCard, marginBottom: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>نظرة عامة مبسّطة</h3>
        <span style={aiLabel}>بمساعدة الذكاء الاصطناعي</span>
      </div>
      <p style={{ fontSize: '14px', color: 'var(--text-main)', margin: 0, whiteSpace: 'pre-wrap' }}>{ai.overview}</p>

      {ai.priorities.length > 0 && (
        <div style={{ marginTop: '18px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 10px' }}>الأولويات والتوصيات</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {ai.priorities.map((p) => {
              const badge = urgencyBadge(p.urgency);
              const name = sections.find((s) => s.sectionTypeId === p.sectionTypeId)?.nameAr;
              return (
                <div key={p.sectionTypeId} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '13px' }}>
                  <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '11px', fontWeight: '700', padding: '2px 10px', borderRadius: '10px', flexShrink: 0 }}>
                    {badge.label}
                  </span>
                  <span style={{ color: 'var(--text-sub)' }}>
                    {name && <strong style={{ color: 'var(--text-main)' }}>{name}: </strong>}{p.reason}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function RatingPill({ rating }) {
  const badge = ratingBadge(rating);
  return (
    <span style={{ backgroundColor: badge.bg, color: badge.color, fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '10px', flexShrink: 0 }}>
      {badge.label}
    </span>
  );
}

function PhotoGrid({ photos, alt, style }) {
  if (photos.length === 0) return null;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '12px', ...style }}>
      {photos.map((p) => (
        <AuthImage
          key={p.id}
          src={p.url}
          alt={p.caption || alt}
          style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '8px' }}
        />
      ))}
    </div>
  );
}

// A checklist item or an extra problem the engineer added, with its own note and photos
function ItemLine({ item }) {
  return (
    <div style={{ borderTop: '1px solid var(--border-light)', padding: '10px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>
          {item.nameAr}
          {item.isCustom && (
            <span style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', fontSize: '11px', padding: '1px 8px', borderRadius: '10px' }}>
              مشكلة إضافية
            </span>
          )}
        </span>
        <RatingPill rating={item.rating} />
      </div>
      {item.notes && <p style={{ fontSize: '13px', color: 'var(--text-sub)', margin: '6px 0 0', whiteSpace: 'pre-wrap' }}>{item.notes}</p>}
      <PhotoGrid photos={item.photos} alt={`صورة ${item.nameAr}`} style={{ marginTop: '8px' }} />
    </div>
  );
}

function SectionCard({ section, explanation }) {
  // a report written before the checklist has no items: only the section's note and photos
  const items = section.items ?? [];
  const itemPhotoIds = new Set(items.flatMap((i) => i.photos.map((p) => p.id)));
  const sectionPhotos = section.photos.filter((p) => !itemPhotoIds.has(p.id));
  return (
    <div style={reportCard}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>{section.nameAr}</h3>
        <RatingPill rating={section.rating} />
      </div>
      {(section.notes || items.length === 0) && (
        <p style={{ fontSize: '13px', color: section.notes ? 'var(--text-sub)' : 'var(--text-faint)', margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>
          {section.notes || 'لا توجد ملاحظات على هذا البند.'}
        </p>
      )}
      {section.repairCostMin != null && section.repairCostMax != null && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', margin: '0 0 16px' }}>
          <span style={{ fontWeight: '700' }}>تكلفة الإصلاح التقريبية</span>
          <span style={{ fontWeight: '800' }}>{formatRepairRange(section.repairCostMin, section.repairCostMax)}</span>
        </div>
      )}
      <PhotoGrid photos={sectionPhotos} alt={`صورة من بند ${section.nameAr}`} style={{ marginBottom: '16px' }} />
      {items.length > 0 && (
        <div style={{ marginBottom: explanation ? '12px' : 0 }}>
          {items.map((item) => <ItemLine key={item.id} item={item} />)}
        </div>
      )}
      {explanation && <SectionExplanation explanation={explanation} />}
    </div>
  );
}

export default function ReportBody({ report }) {
  const p = report.property;
  const sections = [...report.sections].sort((a, b) => a.sortOrder - b.sortOrder);
  const ai = report.aiStatus === 'Ready' ? report.aiExplanation : null;   // only when the API has it ready
  return (
    <>
      <div style={{ ...reportCard, padding: '28px 36px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
        <ScoreRing score={report.overallScore} />

        <div style={{ flex: 1, minWidth: '220px', textAlign: 'center' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>الملخص العام</div>
          <div style={{ fontSize: '14px', color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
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

      {report.aiStatus === 'Pending' && (
        <div style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>
          جارٍ إعداد الشرح المفصّل لنتائج الفحص، وسيظهر هنا خلال دقائق. حدّث الصفحة بعد قليل.
        </div>
      )}

      {ai && <AiOverview ai={ai} sections={sections} />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        {sections.map((s) => (
          <SectionCard
            key={s.sectionTypeId}
            section={s}
            explanation={ai?.sections.find((x) => x.sectionTypeId === s.sectionTypeId)}
          />
        ))}
      </div>

      {report.repairCost && (
        <div style={{ ...reportCard, marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>التكلفة التقريبية للإصلاحات</h3>
            <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--primary-text)' }}>
              {formatRepairRange(report.repairCost.min, report.repairCost.max)}
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-sub)', margin: '10px 0 0' }}>{report.repairCost.notice}</p>
        </div>
      )}

      {ai && (
        <p style={{ ...aiLabel, textAlign: 'center', margin: '0 0 12px' }}>
          الشرح المفصّل أُعدّ بمساعدة الذكاء الاصطناعي اعتماداً على تقييم المهندس وملاحظاته فقط، ولا يحلّ محلّ تقييمه الفني.
        </p>
      )}
    </>
  );
}
