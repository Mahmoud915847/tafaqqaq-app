import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ReportSectionEditor from '../../components/ReportSectionEditor';
import { propertyTypeLabel } from '../../api/offices';
import { bookingNumber } from '../../api/bookings';
import {
  MAX_PHOTO_BYTES, MAX_SUMMARY, MAX_REPAIR_COST, getInspection, getReport, openReport, saveReport, saveReportItem, deleteReportItem, saveRepairCost,
  uploadPhoto, deletePhoto, issueReport, missingLines, reportErrorMessage, itemKey,
} from '../../api/engineerReport';

// GET/POST /engineer/inspections/{id}/report, PUT (summary and items), photos (upload, delete), POST …/issue.
// The section ratings, the score and the "missing" list all come from the API: nothing is calculated here.

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '24px 28px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' };
const fieldStyle = { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', lineHeight: 1.6 };

const byOrder = (a, b) => a.sortOrder - b.sortOrder;

function scoreColor(score) {
  if (score == null) return '#cbd5e1';
  if (score >= 80) return '#10b981';
  if (score >= 50) return '#f59e0b';
  return '#ef4444';
}

function ReportEditor({ bookingId, initialReport, inspection }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [report, setReport] = useState(initialReport);        // what the API has
  const [edits, setEdits] = useState({});                     // typed or chosen, not saved yet
  const [open, setOpen] = useState(() => ({ [[...initialReport.sections].sort(byOrder)[0]?.sectionTypeId]: true }));
  const [saveState, setSaveState] = useState('');             // '', saving, saved, error
  const [error, setError] = useState('');
  const [uploadingKey, setUploadingKey] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState(false);

  const reportRef = useRef(initialReport);                    // latest report, for the queued saves
  const editsRef = useRef({});                                // latest edits, for the queued saves
  const queue = useRef(Promise.resolve());                    // server calls run one after the other

  const locked = report.status === 'Issued';
  const sections = [...report.sections].sort(byOrder);
  const items = sections.flatMap((s) => s.items);
  const ratedItems = items.filter((i) => i.rating).length;
  const ratedSections = sections.filter((s) => s.rating).length;
  const photoCount = sections.reduce((n, s) => n + s.photos.length, 0);
  const missing = missingLines(report.missing ?? []);

  // ---------- unsaved values ----------
  // keys: 'summary', '<sectionId>|note', '<sectionId>|cost', '<sectionId>|t:<itemTypeId>', '<sectionId>|i:<itemId>'
  const setEdit = (key, value) => {
    editsRef.current = { ...editsRef.current, [key]: value };
    setEdits(editsRef.current);
  };

  // forget an edit once it is saved, unless it was changed again in the meantime
  const clearEdit = (key, sent) => {
    if (editsRef.current[key] !== sent) return;
    const next = { ...editsRef.current };
    delete next[key];
    editsRef.current = next;
    setEdits(next);
  };

  const applyReport = (next) => {
    reportRef.current = next;
    setReport(next);
  };

  const findSection = (sectionId) => reportRef.current.sections.find((s) => s.sectionTypeId === sectionId);
  const findItem = (sectionId, key) => findSection(sectionId)?.items.find((i) => itemKey(i) === key);
  const savedValue = (item) => ({ rating: item.rating, notes: item.notes ?? '' });

  // ---------- server calls ----------
  const goLogin = () => navigate('/login', { replace: true, state: { from: location.pathname } });

  const refresh = async () => {
    try {
      applyReport(await getReport(bookingId));
    } catch (err) {
      if (err.status === 401) goLogin();
      else setError(reportErrorMessage(err));
    }
  };

  const fail = async (err) => {
    if (err.status === 401) { goLogin(); return; }
    setError(reportErrorMessage(err));
    if (err.status === 409) await refresh();           // the report changed under us
  };

  // every change waits for the one before, so an older answer never overwrites a newer one
  const enqueue = (work) => {
    const run = async () => {
      setSaveState('saving');
      try {
        await work();
        setSaveState('saved');
        return true;
      } catch (err) {
        setSaveState('error');
        await fail(err);
        return false;
      }
    };
    queue.current = queue.current.then(run);
    return queue.current;
  };

  // force: save even when nothing changed (a photo needs the item to exist)
  const saveItem = (sectionId, key, force = false) => enqueue(async () => {
    const full = `${sectionId}|${key}`;
    const item = findItem(sectionId, key);
    const edit = editsRef.current[full];
    if (!item || (!edit && !force)) return;
    const value = edit ?? savedValue(item);
    const was = savedValue(item);
    if (force || value.rating !== was.rating || value.notes.trim() !== was.notes) {
      applyReport(await saveReportItem(bookingId, sectionId, {
        ...(item.isCustom ? { itemId: item.id } : { itemTypeId: item.itemTypeId }),
        rating: value.rating,
        notes: value.notes.trim(),
      }));
    }
    clearEdit(full, edit);
  });

  // the note on a section itself (only reports started before the checklist have one)
  const saveSectionNote = (sectionId) => enqueue(async () => {
    const full = `${sectionId}|note`;
    const edit = editsRef.current[full];
    const section = findSection(sectionId);
    if (edit === undefined || !section) return;
    if (edit.trim() !== (section.notes ?? '')) {
      const hasItems = section.items.some((i) => i.id);    // then its rating comes from them
      applyReport(await saveReport(bookingId, {
        sections: [{ sectionTypeId: sectionId, ...(hasItems ? {} : { rating: section.rating }), notes: edit.trim() }],
      }));
    }
    clearEdit(full, edit);
  });

  // the engineer's rough repair cost of a section with a problem: both limits, or both empty to remove it
  const saveCost = (sectionId) => enqueue(async () => {
    const full = `${sectionId}|cost`;
    const edit = editsRef.current[full];
    const section = findSection(sectionId);
    if (edit === undefined || !section) return;
    if (section.rating !== 'NeedsMaintenance' && section.rating !== 'Bad') { clearEdit(full, edit); return; }   // the cost left with the problem
    const min = edit.min.trim();
    const max = edit.max.trim();
    if (min === (section.repairCostMin?.toString() ?? '') && max === (section.repairCostMax?.toString() ?? '')) { clearEdit(full, edit); return; }
    if (min === '' && max === '') {
      applyReport(await saveRepairCost(bookingId, sectionId, { min: null, max: null }));
    } else {
      const low = Number(min);
      const high = Number(max);
      if (min === '' || max === '' || !Number.isInteger(low) || !Number.isInteger(high) || low < 1 || high > MAX_REPAIR_COST || low > high) {
        throw { code: 'INVALID_COST' };
      }
      applyReport(await saveRepairCost(bookingId, sectionId, { min: low, max: high }));
    }
    clearEdit(full, edit);
  });

  const saveSummary = () => enqueue(async () => {
    const edit = editsRef.current.summary;
    if (edit === undefined) return;
    if (edit.trim() !== (reportRef.current.summary ?? '')) applyReport(await saveReport(bookingId, { summary: edit.trim() }));
    clearEdit('summary', edit);
  });

  // «حفظ كمسودة»: whatever is not saved yet (also what failed before)
  const saveAll = () => {
    setError('');
    Object.keys(editsRef.current).forEach((full) => {
      const cut = full.indexOf('|');
      if (full === 'summary') saveSummary();
      else if (full.slice(cut + 1) === 'note') saveSectionNote(full.slice(0, cut));
      else if (full.slice(cut + 1) === 'cost') saveCost(full.slice(0, cut));
      else saveItem(full.slice(0, cut), full.slice(cut + 1));
    });
    return enqueue(async () => {});
  };

  // ---------- what the engineer does ----------
  const changeItem = (sectionId, key, change) => {
    const item = findItem(sectionId, key);
    if (locked || !item) return;
    const full = `${sectionId}|${key}`;
    setEdit(full, { ...(editsRef.current[full] ?? savedValue(item)), ...change });
  };

  const rate = (sectionId, key, rating) => {
    setError('');
    changeItem(sectionId, key, { rating });
    saveItem(sectionId, key);
  };

  const addProblem = (sectionId, name) => {
    setError('');
    return enqueue(async () => {
      applyReport(await saveReportItem(bookingId, sectionId, { name, rating: null, notes: '' }));
    });
  };

  const deleteProblem = (sectionId, item) => {
    setError('');
    const full = `${sectionId}|${itemKey(item)}`;
    clearEdit(full, editsRef.current[full]);
    enqueue(async () => { applyReport(await deleteReportItem(bookingId, item.id)); });
  };

  const addPhoto = async (sectionId, key, file) => {
    setError('');
    if (!['image/jpeg', 'image/png'].includes(file.type)) { setError(reportErrorMessage({ code: 'NOT_AN_IMAGE' })); return; }
    if (file.size > MAX_PHOTO_BYTES) { setError(reportErrorMessage({ code: 'FILE_TOO_LARGE' })); return; }
    setUploadingKey(key);
    // the item must be saved first: it gets its id from the server
    await saveItem(sectionId, key, !findItem(sectionId, key)?.id);
    await enqueue(async () => {
      const item = findItem(sectionId, key);
      if (!item?.id) return;
      await uploadPhoto(bookingId, sectionId, item.id, file);
      applyReport(await getReport(bookingId));
    });
    setUploadingKey(null);
  };

  const removePhoto = (photoId) => {
    setError('');
    enqueue(async () => {
      await deletePhoto(bookingId, photoId);
      applyReport(await getReport(bookingId));
    });
  };

  // «إصدار التقرير»: save what is pending, check the API's own answer, then ask for confirmation
  const askIssue = async () => {
    await saveAll();
    if (Object.keys(editsRef.current).length > 0) return;       // a save failed: its message is shown
    if (!reportRef.current.isComplete) {
      setError('أكمل الناقص (مذكور في اللوحة الجانبية) ثم أصدر التقرير.');
      return;
    }
    setConfirming(true);
  };

  // after issuing: a confirmation over the page, then back to the engineer's inspections after 3 seconds
  useEffect(() => {
    if (!issued) return undefined;
    const timer = setTimeout(() => navigate('/engineer/inspections'), 3000);
    return () => clearTimeout(timer);
  }, [issued, navigate]);

  const doIssue = async () => {
    setIssuing(true);
    setError('');
    try {
      applyReport(await issueReport(bookingId));
      setConfirming(false);
      setIssued(true);
    } catch (err) {
      setConfirming(false);
      await fail(err);                 // REPORT_INCOMPLETE etc.: the reload shows what is missing
    } finally {
      setIssuing(false);
    }
  };

  const property = inspection.property;
  const summary = edits.summary ?? report.summary ?? '';

  return (
    <div style={{ maxWidth: '1060px' }}>
      {issued && (
        <div role="status" aria-live="polite"
          style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', backgroundColor: 'rgba(7, 22, 29, 0.6)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
          <div style={{ width: '100%', maxWidth: '400px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px 24px', textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', fontWeight: '800', margin: '0 auto 14px' }}>✓</div>
            <h2 style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' }}>تم إصدار التقرير</h2>
            <p style={{ margin: '0 0 16px', fontSize: '14px', lineHeight: 1.7, color: 'var(--text-sub)' }}>أُرسل إشعار للعميل. سيتم تحويلك إلى فحوصاتي خلال 3 ثوانٍ…</p>
            <Link to="/engineer/inspections" style={{ color: 'var(--primary-text)', fontWeight: '800', fontSize: '14px' }}>العودة الآن</Link>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>
          كتابة تقرير
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          {propertyTypeLabel(property.type)}، {property.address} · حجز #{bookingNumber(bookingId)} · {report.reportNo}
        </p>
      </div>

      {issued && (
        <div role="status" style={{ backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)', color: 'var(--success-text)', borderRadius: '10px', padding: '14px 18px', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>
          تم إصدار التقرير وإرسال إشعار للعميل. <Link to="/engineer/inspections" style={{ color: 'var(--primary-text)', fontWeight: '800' }}>العودة إلى فحوصاتي</Link>
        </div>
      )}

      {locked && !issued && (
        <div style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-sub)', borderRadius: '10px', padding: '12px 16px', fontSize: '14px', marginBottom: '16px' }}>
          صدر هذا التقرير، ولا يمكن تعديله.
        </div>
      )}

      {/* 2-Column Form Layout: Main evaluation forms (right) & Gauge card (left) */}
      <div className="tq-r-stack" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 280px', gap: '28px', alignItems: 'start' }}>
        {/* Main Evaluation Sections (names, order, items and ids come from the API) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {sections.map((sec) => {
            const id = sec.sectionTypeId;
            const noteKey = `${id}|note`;
            const hasNote = Boolean(sec.notes) || edits[noteKey] !== undefined;
            return (
              <ReportSectionEditor
                key={id}
                section={sec}
                open={Boolean(open[id])}
                onToggle={() => setOpen((o) => ({ ...o, [id]: !o[id] }))}
                locked={locked}
                valueOf={(item) => edits[`${id}|${itemKey(item)}`] ?? savedValue(item)}
                sectionNote={hasNote ? { text: edits[noteKey] ?? sec.notes } : null}
                uploadingKey={uploadingKey}
                onRate={(key, rating) => rate(id, key, rating)}
                onNotes={(key, notes) => changeItem(id, key, { notes })}
                onNotesBlur={(key) => saveItem(id, key)}
                cost={edits[`${id}|cost`] ?? { min: sec.repairCostMin?.toString() ?? '', max: sec.repairCostMax?.toString() ?? '' }}
                onCost={(change) => {
                  if (locked) return;
                  const costKey = `${id}|cost`;
                  setEdit(costKey, { ...(editsRef.current[costKey] ?? { min: sec.repairCostMin?.toString() ?? '', max: sec.repairCostMax?.toString() ?? '' }), ...change });
                }}
                onCostBlur={() => { setError(''); saveCost(id); }}
                onSectionNote={(text) => setEdit(noteKey, text)}
                onSectionNoteBlur={() => saveSectionNote(id)}
                onAddPhoto={(key, file) => addPhoto(id, key, file)}
                onDeletePhoto={removePhoto}
                onDeleteItem={(item) => deleteProblem(id, item)}
                onAddProblem={(name) => addProblem(id, name)}
              />
            );
          })}

          {/* الملخص العام */}
          <div style={card}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>
                الملخص العام
              </h2>
              <span style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', fontSize: '12px', fontWeight: '700', padding: '2px 8px', borderRadius: '12px' }}>
                مطلوب
              </span>
            </div>

            <label htmlFor="report-summary" style={{ display: 'block', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '6px' }}>
              ملخص للعميل
            </label>
            <textarea
              id="report-summary"
              rows={4}
              maxLength={MAX_SUMMARY}
              disabled={locked}
              value={summary}
              onChange={(e) => setEdit('summary', e.target.value)}
              onBlur={saveSummary}
              style={fieldStyle}
            />
            <div style={{ fontSize: '11px', color: 'var(--text-faint)', marginTop: '4px' }}>{summary.length} / {MAX_SUMMARY}</div>
          </div>
        </div>

        {/* Left Column: Score & Action Panel (stays under the 68px portal header while scrolling) */}
        <div style={{ position: 'sticky', top: '84px', maxHeight: 'calc(100vh - 100px)', overflowY: 'auto', ...card, padding: '24px', textAlign: 'center' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 16px' }}>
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
            <span style={{ fontSize: '32px', fontWeight: '900', color: 'var(--text-main)', lineHeight: 1 }}>
              {report.score ?? '—'}
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>
              من 100
            </span>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 16px', lineHeight: 1.4 }}>
            تُحسب من تقييم العناصر. البند «غير موجود» لا يدخل في الحساب.
          </p>

          {/* Metrics (a report issued before the checklist has no items: count its sections) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>{items.length ? 'العناصر المقيَّمة' : 'البنود المقيَّمة'}</span>
              <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>
                {items.length ? `${ratedItems} من ${items.length}` : `${ratedSections} من ${sections.length}`}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>الصور المرفقة</span>
              <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{photoCount}</span>
            </div>
          </div>

          {error && (
            <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '10px 12px', fontSize: '12px', textAlign: 'right', marginBottom: '12px', lineHeight: 1.6 }}>
              {error}
            </div>
          )}

          {/* What is still missing (the API's list) */}
          {!locked && (
            <div style={{ textAlign: 'right', marginBottom: '16px', fontSize: '12px', backgroundColor: missing.length ? 'var(--warning-bg)' : 'var(--success-bg)', color: missing.length ? 'var(--warning-text)' : 'var(--success-text)', borderRadius: '10px', padding: '10px 12px', lineHeight: 1.7 }}>
              {missing.length === 0 ? (
                <strong>التقرير مكتمل وجاهز للإصدار.</strong>
              ) : (
                <>
                  <strong>ما بقي قبل الإصدار:</strong>
                  <ul style={{ margin: '4px 0 0', paddingInlineStart: '18px', maxHeight: '160px', overflowY: 'auto' }}>
                    {missing.map((line) => <li key={line}>{line}</li>)}
                  </ul>
                </>
              )}
            </div>
          )}

          {/* Actions */}
          {!locked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {confirming ? (
                <div style={{ border: '1px solid var(--warning-border)', backgroundColor: 'var(--warning-bg)', borderRadius: '10px', padding: '12px', textAlign: 'right' }}>
                  <p style={{ fontSize: '12px', color: 'var(--warning-text)', margin: '0 0 10px', lineHeight: 1.6 }}>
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
                      style={{ padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-sub)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      تراجع
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={askIssue}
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
                disabled={issuing}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--primary)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--primary)',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: saveState === 'saving' ? 'wait' : 'pointer'
                }}
              >
                حفظ كمسودة
              </button>

              <div aria-live="polite" style={{ fontSize: '12px', minHeight: '16px', color: saveState === 'error' ? 'var(--danger-text)' : 'var(--text-muted)' }}>
                {saveState === 'saving' && 'جارٍ الحفظ…'}
                {saveState === 'saved' && 'تم حفظ المسودة.'}
                {saveState === 'error' && 'تعذّر الحفظ.'}
              </div>
            </div>
          )}

          <p style={{ fontSize: '11px', color: 'var(--text-faint)', margin: '14px 0 0', lineHeight: 1.4 }}>
            بعد الإصدار يصل العميل إشعار، ولا يمكنك تعديل التقرير.
          </p>
        </div>
      </div>
    </div>
  );
}

// Shown when there is no report to write: no id in the address, or the inspection is not found / not started
function NoReports() {
  return (
    <div style={{ maxWidth: '1060px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '40px 24px', textAlign: 'center' }}>
      <p style={{ margin: '0 0 14px', color: 'var(--text-main)', fontSize: '16px', fontWeight: '700' }}>لا يوجد لديك أي تقارير أو فحوصات حالياً</p>
      <Link to="/engineer/inspections" style={{ color: 'var(--primary-text)', fontWeight: '800', fontSize: '14px' }}>العودة إلى فحوصاتي</Link>
    </div>
  );
}

export default function WriteReport() {
  const { id } = useParams();
  return id ? <WriteReportForId /> : <NoReports />;
}

function WriteReportForId() {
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
      <div style={{ maxWidth: '1060px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
        جارٍ تحميل التقرير…
      </div>
    );
  }

  if (result.error) {
    const err = result.error;
    if (err.status === 404 || err.code === 'NOT_IN_PROGRESS') return <NoReports />;
    return (
      <div role="alert" style={{ maxWidth: '1060px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--danger-border)', borderRadius: '16px', padding: '24px', color: 'var(--danger-text)', fontSize: '14px' }}>
        <p style={{ margin: '0 0 12px' }}>{reportErrorMessage(err)}</p>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          style={{ color: 'var(--primary-text)', border: '1.5px solid var(--primary)', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  // keyed by the report: a fresh form for every report
  return <ReportEditor key={result.data.report.id} bookingId={id} initialReport={result.data.report} inspection={result.data.inspection} />;
}
