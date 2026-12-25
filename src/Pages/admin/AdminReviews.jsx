import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Stars } from '../../components/ReviewCard';
import { listAdminOffices } from '../../api/admin';
import {
  listAdminReviews, hideReviewComment, adminReviewsErrorMessage, HIDE_REASON_MIN, HIDE_REASON_MAX,
} from '../../api/reviews';
import { formatUtcDateTime } from '../../api/bookings';

// GET /admin/reviews, POST /admin/reviews/{id}/hide-comment

const PAGE_SIZE = 20;

const TABS = [
  { key: '', label: 'الكل' },
  { key: 'true', label: 'بتعليق' },
  { key: 'false', label: 'بدون تعليق (أو مخفي)' },
];

const outlineButton = { border: '1.5px solid var(--primary)', color: 'var(--primary)', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 16px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' };
const boxStyle = { borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' };
const cardStyle = { backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '18px 22px' };

export default function AdminReviews() {
  const navigate = useNavigate();
  const location = useLocation();

  const [hasComment, setHasComment] = useState('');
  const [officeId, setOfficeId] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [offices, setOffices] = useState([]);           // for the office filter

  const [hiding, setHiding] = useState(null);           // the review whose comment is being hidden
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);           // { ok, text }

  const requestKey = JSON.stringify([hasComment, officeId, page, reload]);
  const loading = result.key !== requestKey;
  const data = loading ? null : result.data;
  const loadError = loading ? null : result.error;

  const toLogin = () => navigate('/login', { replace: true, state: { from: location.pathname } });

  useEffect(() => {
    let ignore = false;
    listAdminReviews({ officeId, hasComment, page, pageSize: PAGE_SIZE })
      .then((response) => { if (!ignore) setResult({ key: requestKey, data: response, error: null }); })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [officeId, hasComment, page, requestKey, navigate, location.pathname]);

  // the office filter list, loaded once (a failure only leaves the filter empty)
  useEffect(() => {
    let ignore = false;
    listAdminOffices({ page: 1, pageSize: 100 })
      .then((response) => { if (!ignore) setOffices(response.items); })
      .catch(() => {});
    return () => { ignore = true; };
  }, []);

  const chooseTab = (key) => { setHasComment(key); setPage(1); setHiding(null); setNotice(null); };
  const chooseOffice = (id) => { setOfficeId(id); setPage(1); setHiding(null); setNotice(null); };

  const openHide = (review) => {
    setHiding(review);
    setReason('');
    setReasonError('');
    setNotice(null);
  };

  const confirmHide = async (e) => {
    e.preventDefault();
    const text = reason.trim();
    if (text.length < HIDE_REASON_MIN || text.length > HIDE_REASON_MAX) {
      setReasonError(`اكتب سبب الإخفاء (من ${HIDE_REASON_MIN} إلى ${HIDE_REASON_MAX} حرف).`);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await hideReviewComment(hiding.id, text);
      const both = response.clientEmailSent && response.officeEmailSent;
      setNotice({
        ok: both,
        text: `تم إخفاء التعليق وبقيت النجوم.${both ? ' أرسلنا بريداً إلى العميل والمكتب.' : ' تعذّر إرسال بريد إلى العميل أو المكتب.'}`,
      });
      setHiding(null);
      setReload((n) => n + 1);
    } catch (err) {
      if (err.status === 401) { toLogin(); return; }
      setNotice({ ok: false, text: adminReviewsErrorMessage(err) });
      // what is on screen is out of date
      if (err.status === 409 || err.status === 404) {
        setHiding(null);
        setReload((n) => n + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div style={{ maxWidth: '1000px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>التقييمات</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          مراجعة تقييمات العملاء، وإخفاء التعليقات المسيئة (تبقى النجوم).
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {TABS.map((tab) => (
            <button key={tab.key} type="button" aria-pressed={hasComment === tab.key} onClick={() => chooseTab(tab.key)}
              style={{
                padding: '8px 16px', borderRadius: '20px', border: '1px solid', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                backgroundColor: hasComment === tab.key ? 'var(--primary-light)' : 'var(--bg-card)',
                color: hasComment === tab.key ? 'var(--primary)' : 'var(--text-sub)',
                borderColor: hasComment === tab.key ? 'var(--primary)' : 'var(--border-strong)',
              }}>
              {tab.label}
            </button>
          ))}
        </div>
        <select aria-label="المكتب" value={officeId} onChange={(e) => chooseOffice(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', fontFamily: 'inherit', maxWidth: '260px' }}>
          <option value="">كل المكاتب</option>
          {offices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
      </div>

      {notice && (
        <div role={notice.ok ? 'status' : 'alert'}
          style={{ ...boxStyle, ...(notice.ok ? { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' } : { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)' }) }}>
          {notice.text}
        </div>
      )}

      {loadError && (
        <div role="alert" style={{ ...boxStyle, backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{adminReviewsErrorMessage(loadError)}</span>
          <button type="button" onClick={() => setReload((n) => n + 1)} style={outlineButton}>إعادة المحاولة</button>
        </div>
      )}

      {loading && <div style={{ ...cardStyle, textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>جارٍ التحميل…</div>}
      {data && data.items.length === 0 && (
        <div style={{ ...cardStyle, textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>لا توجد تقييمات مطابقة.</div>
      )}

      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {data.items.map((r) => (
            <div key={r.id} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <Stars value={r.rating} />
                  <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>{r.officeName}</span>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatUtcDateTime(r.createdAt)}</span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '6px 0 10px' }}>
                يظهر باسم: {r.reviewerName || 'مجهول'} • الحساب: <span dir="ltr">{r.clientEmail}</span>
              </div>
              {r.comment ? (
                <p style={{ fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.8, margin: 0, whiteSpace: 'pre-wrap' }}>{r.comment}</p>
              ) : (
                <p style={{ fontSize: '12px', color: 'var(--text-faint)', margin: 0 }}>بدون تعليق (أو أُخفي تعليقه).</p>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                {r.comment && (
                  <button type="button" disabled={busy} onClick={() => openHide(r)}
                    style={{ fontWeight: '700', fontSize: '13px', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--danger-text)' }}>
                    إخفاء التعليق
                  </button>
                )}
              </div>

              {/* The reason is required, saved in the log and emailed to the client and the office */}
              {hiding?.id === r.id && (
                <form onSubmit={confirmHide} aria-label="إخفاء التعليق"
                  style={{ marginTop: '14px', borderTop: '1px solid var(--danger-border)', paddingTop: '14px' }}>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '0 0 8px' }}>
                    سيُخفى التعليق نهائياً وتبقى النجوم. السبب يُحفظ في السجل ويُرسل إلى العميل والمكتب.
                  </p>
                  <textarea aria-label="سبب الإخفاء" rows={3} maxLength={HIDE_REASON_MAX} value={reason}
                    onChange={(e) => { setReason(e.target.value); setReasonError(''); }}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', resize: 'vertical', fontFamily: 'inherit' }} />
                  {reasonError && <div role="alert" style={{ color: 'var(--danger-text)', fontSize: '13px', marginTop: '6px' }}>{reasonError}</div>}
                  <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                    <button type="submit" disabled={busy}
                      style={{ backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 20px', fontWeight: '700', fontSize: '13px', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.7 : 1 }}>
                      {busy ? 'جارٍ الإخفاء…' : 'تأكيد الإخفاء'}
                    </button>
                    <button type="button" onClick={() => setHiding(null)} style={outlineButton}>إلغاء</button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {data && data.total > PAGE_SIZE && (
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', alignItems: 'center', padding: '18px', fontSize: '13px', color: 'var(--text-muted)' }}>
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} style={{ ...outlineButton, opacity: page <= 1 ? 0.4 : 1 }}>السابق</button>
          <span>صفحة {page} من {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} style={{ ...outlineButton, opacity: page >= pages ? 0.4 : 1 }}>التالي</button>
        </div>
      )}
    </div>
  );
}
