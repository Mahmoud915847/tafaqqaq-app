import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import AuthImage from '../../components/AuthImage';
import { propertyTypeLabel } from '../../api/offices';
import { bookingNumber } from '../../api/bookings';
import {
  RATINGS, MAX_PHOTO_BYTES, MAX_PHOTOS_PER_SECTION, MAX_NOTES, MAX_SUMMARY, getInspection, getReport, openReport,
  saveReport, uploadPhoto, deletePhoto, issueReport, missingLabel, reportErrorMessage,
} from '../../api/engineerReport';

// GET/POST /engineer/inspections/{id}/report, PUT (save), photos (upload, delete), POST …/issue.
// The score, the "missing" list and the completeness all come from the API: nothing is calculated here.

const card = { backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '24px 28px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' };
const fieldStyle = { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.6 };

const byOrder = (a, b) => a.sortOrder - b.sortOrder;

// the form starts from what the API has saved
function toForm(report) {
  const sections = {};
  report.sections.forEach((s) => { sections[s.sectionTypeId] = { rating: s.rating, notes: s.notes ?? '' }; });
  return { sections, summary: report.summary ?? '' };
}

function scoreColor(score) {
  if (score == null) return '#cbd5e1';
  if (score >= 80) return '#10b981';
  if (score >= 50) return '#f59e0b';
  return '#ef4444';
}

function ReportEditor({ bookingId, initialReport, inspection }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [report, setReport] = useState(initialReport);        // what the API has (score, missing, photos, status)
  const [form, setForm] = useState(() => toForm(initialReport)); // what is on the screen
  const [saveState, setSaveState] = useState('');             // '', saving, saved, error
  const [error, setError] = useState('');
  const [uploadingId, setUploadingId] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState(false);

  const reportRef = useRef(initialReport);                    // latest report, for the issue check
  const queue = useRef(Promise.resolve());                    // saves run one after the other
  const saved = useRef(toForm(initialReport));                // what the API has, to skip saves with no change

  const locked = report.status === 'Issued';
  const sections = [...report.sections].sort(byOrder);
  const ratedCount = sections.filter((s) => s.rating).length;
  const photoCount = sections.reduce((n, s) => n + s.photos.length, 0);

  const applyReport = (next) => {
    reportRef.current = next;
    setReport(next);
  };

  const goLogin = () => navigate('/login', { replace: true, state: { from: location.pathname } });

  // the API changed under us (409) or after photos: read the report again
  const refresh = async () => {
    try {
      applyReport(await getReport(bookingId));
    } catch (err) {
      if (err.status === 401) goLogin();
      else setError(reportErrorMessage(err));
    }
  };

  const fail = (err) => {
    if (err.status === 401) { goLogin(); return; }
    setError(reportErrorMessage(err));
    if (err.status === 409) refresh();
  };

  // PUT the given sections / summary. Saves wait for each other so an older answer never overwrites a newer one.
  const persist = (body) => {
    const run = async () => {
      setSaveState('saving');
      setError('');
      try {
        const next = await saveReport(bookingId, body);
        applyReport(next);
        body.sections?.forEach((s) => { saved.current.sections[s.sectionTypeId] = { rating: s.rating, notes: s.notes ?? '' }; });
        if (body.summary !== undefined) saved.current.summary = body.summary;
        setSaveState('saved');
        return true;
      } catch (err) {
        setSaveState('error');
        fail(err);
        return false;
      }
    };
    queue.current = queue.current.then(run);
    return queue.current;
  };

  const sectionBody = (id, f) => ({ sectionTypeId: id, rating: f.sections[id].rating, notes: f.sections[id].notes.trim() });

  // choosing a rating saves that section at once (the score updates)
  const rate = (id, rating) => {
    if (locked) return;
    const next = { ...form, sections: { ...form.sections, [id]: { ...form.sections[id], rating } } };
    setForm(next);
    persist({ sections: [sectionBody(id, next)] });
  };

  const setNotes = (id, notes) => {
    setForm((f) => ({ ...f, sections: { ...f.sections, [id]: { ...f.sections[id], notes } } }));
  };

  // notes are saved when the field loses focus (a section needs its rating first)
  const saveNotes = (id) => {
    const cur = form.sections[id];
    const was = saved.current.sections[id];
    if (locked || !cur.rating || (was && was.rating === cur.rating && was.notes === cur.notes.trim())) return;
    persist({ sections: [sectionBody(id, form)] });
  };

  const saveSummary = () => {
    const text = form.summary.trim();
    if (locked || text === saved.current.summary.trim()) return;
    persist({ summary: text });
  };

  // «حفظ كمسودة»: everything that is rated, plus the summary
  const saveAll = () => {
    const body = {
      summary: form.summary.trim(),
      sections: sections.filter((s) => form.sections[s.sectionTypeId].rating).map((s) => sectionBody(s.sectionTypeId, form)),
    };
    persist(body);
  };

  const addPhoto = async (sectionTypeId, file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) { setError(reportErrorMessage({ code: 'NOT_AN_IMAGE' })); return; }
    if (file.size > MAX_PHOTO_BYTES) { setError(reportErrorMessage({ code: 'FILE_TOO_LARGE' })); return; }
    setUploadingId(sectionTypeId);
    setError('');
    try {
      await uploadPhoto(bookingId, sectionTypeId, file);
      await refresh();
    } catch (err) {
      fail(err);
    } finally {
      setUploadingId(null);
    }
  };

  const removePhoto = async (photoId) => {
    setError('');
    try {
      await deletePhoto(bookingId, photoId);
      await refresh();
    } catch (err) {
      fail(err);
    }
  };

  // «إصدار التقرير»: wait for pending saves, check the API's own answer, then ask for confirmation
  const askIssue = async () => {
    await queue.current;
    if (!reportRef.current.isComplete) {
      setError('أكمل البنود الناقصة (مذكورة في اللوحة الجانبية) ثم أصدر التقرير.');
      return;
    }
    setError('');
    setConfirming(true);
  };

  const doIssue = async () => {
    setIssuing(true);
    setError('');
    try {
      applyReport(await issueReport(bookingId));
      setConfirming(false);
      setIssued(true);
    } catch (err) {
      setConfirming(false);
      fail(err);                       // REPORT_INCOMPLETE etc.: the reload shows what is missing
    } finally {
      setIssuing(false);
    }
  };

  const property = inspection.property;
  const missing = report.missing ?? [];

  return (
    <div style={{ maxWidth: '1060px' }}>
      {/* Page Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#0c232f', margin: '0 0 6px' }}>
          كتابة تقرير
        </h1>
        <p style={{ color: '#64748b', fontSize: '15px', margin: 0 }}>
          {propertyTypeLabel(property.type)}، {property.address} · حجز #{bookingNumber(bookingId)} · {report.reportNo}
        </p>
      </div>

      {issued && (
        <div role="status" style={{ backgroundColor: '#e6f9f0', border: '1px solid #a7f3d0', color: '#15803d', borderRadius: '10px', padding: '14px 18px', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>
          تم إصدار التقرير وإرسال إشعار للعميل. <Link to="/engineer/inspections" style={{ color: '#0d6e75', fontWeight: '800' }}>العودة إلى فحوصاتي</Link>
        </div>
      )}

      {locked && !issued && (
        <div style={{ backgroundColor: '#f1f5f9', color: '#475569', borderRadius: '10px', padding: '12px 16px', fontSize: '14px', marginBottom: '16px' }}>
          صدر هذا التقرير، ولا يمكن تعديله.
        </div>
      )}

      {error && (
        <div role="alert" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', padding: '12px 16px', fontSize: '14px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {/* 2-Column Form Layout: Main evaluation forms (right) & Gauge card (left) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '28px', alignItems: 'start' }}>
        {/* Main Evaluation Sections (names, order and ids come from the API) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {sections.map((sec) => {
            const id = sec.sectionTypeId;
            const cur = form.sections[id];
            const needsNote = cur.rating && cur.rating !== 'Ok' && !cur.notes.trim();
            return (
              <div key={id} style={card}>
                {/* Section Header with Status Buttons */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                    {sec.nameAr}
                  </h2>

                  <div role="radiogroup" aria-label={`تقييم ${sec.nameAr}`} style={{ display: 'flex', gap: '8px' }}>
                    {RATINGS.map((r) => {
                      const on = cur.rating === r.key;
                      return (
                        <button
                          key={r.key}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          disabled={locked}
                          onClick={() => rate(id, r.key)}
                          style={{
                            padding: '6px 16px',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: '700',
                            cursor: locked ? 'not-allowed' : 'pointer',
                            border: on ? 'none' : '1px solid #e2e8f0',
                            backgroundColor: on ? r.color : '#ffffff',
                            color: on ? '#ffffff' : '#64748b',
                            transition: 'all 0.2s'
                          }}
                        >
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ملاحظات المهندس */}
                <div style={{ marginBottom: '16px' }}>
                  <label htmlFor={`notes-${id}`} style={{ display: 'block', fontSize: '13px', color: '#64748b', fontWeight: '600', marginBottom: '6px' }}>
                    ملاحظات المهندس {cur.rating && cur.rating !== 'Ok' ? '(مطلوبة لأن البند ليس سليماً)' : '(اختيارية)'}
                  </label>
                  <textarea
                    id={`notes-${id}`}
                    rows={2}
                    maxLength={MAX_NOTES}
                    disabled={locked}
                    value={cur.notes}
                    onChange={(e) => setNotes(id, e.target.value)}
                    onBlur={() => saveNotes(id)}
                    style={{ ...fieldStyle, borderColor: needsNote ? '#f59e0b' : '#cbd5e1' }}
                  />
                  {!cur.rating && cur.notes.trim() && (
                    <div style={{ fontSize: '12px', color: '#b45309', marginTop: '4px' }}>قيّم البند أولاً حتى تُحفظ الملاحظة.</div>
                  )}
                </div>

                {/* Photo attachments (the files need the login token: AuthImage) */}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  {sec.photos.map((p) => (
                    <div key={p.id} style={{ position: 'relative', width: '96px', height: '96px' }}>
                      <AuthImage
                        src={p.url}
                        alt={p.caption || `صورة ${sec.nameAr}`}
                        style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '8px', minHeight: '96px' }}
                      />
                      {!locked && (
                        <button
                          type="button"
                          aria-label="حذف الصورة"
                          onClick={() => removePhoto(p.id)}
                          style={{ position: 'absolute', top: '4px', insetInlineStart: '4px', width: '22px', height: '22px', borderRadius: '50%', backgroundColor: 'rgba(15,23,42,0.75)', color: '#ffffff', fontSize: '13px', lineHeight: '22px', cursor: 'pointer' }}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}

                  {!locked && sec.photos.length < MAX_PHOTOS_PER_SECTION && (
                    <label
                      style={{
                        border: '1.5px dashed #cbd5e1',
                        backgroundColor: '#ffffff',
                        color: cur.rating ? 'var(--primary)' : '#94a3b8',
                        padding: '12px 18px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: cur.rating && uploadingId === null ? 'pointer' : 'not-allowed'
                      }}
                    >
                      {uploadingId === id ? 'جارٍ الرفع…' : '+ إضافة صورة'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        disabled={!cur.rating || uploadingId !== null}
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';             // the same file can be chosen again
                          addPhoto(id, file);
                        }}
                      />
                    </label>
                  )}
                </div>
                {!locked && !cur.rating && (
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '8px' }}>قيّم البند أولاً لتتمكن من إضافة الصور (JPG أو PNG حتى 5 ميغابايت).</div>
                )}
              </div>
            );
          })}

          {/* الملخص العام */}
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                الملخص العام
              </h2>
              <span style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '12px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                مطلوب
              </span>
            </div>

            <label htmlFor="report-summary" style={{ display: 'block', fontSize: '13px', color: '#64748b', fontWeight: '600', marginBottom: '6px' }}>
              ملخص للعميل
            </label>
            <textarea
              id="report-summary"
              rows={4}
              maxLength={MAX_SUMMARY}
              disabled={locked}
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              onBlur={saveSummary}
              style={fieldStyle}
            />
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>{form.summary.length} / {MAX_SUMMARY}</div>
          </div>
        </div>

        {/* Left Column: Score & Action Panel */}
        <div style={{ position: 'sticky', top: '24px', ...card, padding: '28px 24px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginBottom: '20px' }}>
            الدرجة العامة
          </h3>

          {/* Circular Score Gauge (the score is the API's) */}
          <div style={{
            width: '110px',
            height: '110px',
            borderRadius: '50%',
            border: `8px solid ${scoreColor(report.score)}`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <span style={{ fontSize: '32px', fontWeight: '900', color: '#0f172a', lineHeight: 1 }}>
              {report.score ?? '—'}
            </span>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>
              من 100
            </span>
          </div>

          <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '20px', lineHeight: 1.4 }}>
            تُحسب تلقائياً من البنود التي قيّمتها.
          </p>

          {/* Metrics */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b' }}>البنود المقيَّمة</span>
              <span style={{ fontWeight: '700', color: '#0f172a' }}>{ratedCount} من {sections.length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b' }}>الصور المرفقة</span>
              <span style={{ fontWeight: '700', color: '#0f172a' }}>{photoCount}</span>
            </div>
          </div>

          {/* What is still missing (the API's list) */}
          {!locked && (
            <div style={{ textAlign: 'right', marginBottom: '20px', fontSize: '12px', backgroundColor: missing.length ? '#fffbeb' : '#e6f9f0', color: missing.length ? '#92400e' : '#15803d', borderRadius: '10px', padding: '10px 12px', lineHeight: 1.7 }}>
              {missing.length === 0 ? (
                <strong>التقرير مكتمل وجاهز للإصدار.</strong>
              ) : (
                <>
                  <strong>ما بقي قبل الإصدار:</strong>
                  <ul style={{ margin: '4px 0 0', paddingInlineStart: '18px' }}>
                    {missing.map((m) => <li key={m}>{missingLabel(m)}</li>)}
                  </ul>
                </>
              )}
            </div>
          )}

          {/* Actions */}
          {!locked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {confirming ? (
                <div style={{ border: '1px solid #fde68a', backgroundColor: '#fffbeb', borderRadius: '10px', padding: '12px', textAlign: 'right' }}>
                  <p style={{ fontSize: '12px', color: '#92400e', margin: '0 0 10px', lineHeight: 1.6 }}>
                    بعد الإصدار يصل العميل إشعار، ولا يمكنك تعديل التقرير. هل تريد الإصدار؟
                  </p>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      disabled={issuing}
                      onClick={doIssue}
                      style={{ flex: 1, padding: '10px', borderRadius: '8px', backgroundColor: issuing ? '#7fb3b7' : 'var(--primary)', color: '#ffffff', fontSize: '13px', fontWeight: '700', cursor: issuing ? 'not-allowed' : 'pointer' }}
                    >
                      {issuing ? 'جارٍ الإصدار…' : 'نعم، أصدر'}
                    </button>
                    <button
                      type="button"
                      disabled={issuing}
                      onClick={() => setConfirming(false)}
                      style={{ padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#475569', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      تراجع
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={askIssue}
                  disabled={saveState === 'saving'}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: report.isComplete ? 'var(--primary)' : '#94a3b8',
                    color: '#ffffff',
                    fontSize: '14px',
                    fontWeight: '700',
                    boxShadow: report.isComplete ? 'var(--shadow-md)' : 'none',
                    cursor: 'pointer'
                  }}
                >
                  إصدار التقرير
                </button>
              )}

              <button
                type="button"
                onClick={saveAll}
                disabled={saveState === 'saving' || issuing}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--primary)',
                  backgroundColor: '#ffffff',
                  color: 'var(--primary)',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: saveState === 'saving' ? 'wait' : 'pointer'
                }}
              >
                حفظ كمسودة
              </button>

              <div aria-live="polite" style={{ fontSize: '12px', minHeight: '16px', color: saveState === 'error' ? '#b91c1c' : '#64748b' }}>
                {saveState === 'saving' && 'جارٍ الحفظ…'}
                {saveState === 'saved' && 'تم حفظ المسودة.'}
                {saveState === 'error' && 'تعذّر الحفظ.'}
              </div>
            </div>
          )}

          <p style={{ fontSize: '11px', color: '#94a3b8', margin: '14px 0 0', lineHeight: 1.4 }}>
            بعد الإصدار يصل العميل إشعار، ولا يمكنك تعديل التقرير.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function WriteReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const requestKey = JSON.stringify({ id, reloadKey });
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    // the report (started now if this is the first visit) and the inspection (for the property in the header)
    Promise.all([getInspection(id), openReport(id)])
      .then(([inspection, report]) => {
        if (!ignore) setResult({ key: requestKey, data: { inspection, report }, error: null });
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [requestKey, id, navigate, location.pathname]);

  if (loading) {
    return (
      <div style={{ maxWidth: '1060px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
        جارٍ تحميل التقرير…
      </div>
    );
  }

  if (result.error) {
    const err = result.error;
    return (
      <div role="alert" style={{ maxWidth: '1060px', backgroundColor: '#ffffff', border: '1px solid #fecaca', borderRadius: '16px', padding: '24px', color: '#b91c1c', fontSize: '14px' }}>
        <p style={{ margin: '0 0 12px' }}>{reportErrorMessage(err)}</p>
        {err.status === 404 || err.code === 'NOT_IN_PROGRESS' ? (
          <Link to="/engineer/inspections" style={{ color: '#0d6e75', fontWeight: '700' }}>العودة إلى فحوصاتي</Link>
        ) : (
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            style={{ color: '#0d6e75', border: '1.5px solid #0d6e75', backgroundColor: '#ffffff', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    );
  }

  // keyed by the report: a fresh form for every report
  return <ReportEditor key={result.data.report.id} bookingId={id} initialReport={result.data.report} inspection={result.data.inspection} />;
}
