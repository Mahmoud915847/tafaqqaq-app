import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AuthImage from '../../components/AuthImage';
import { ammanDay } from '../../api/admin';
import {
  getAdRequest, adRequestImagePath, listAdSectionTypes, approveAdRequest, rejectAdRequest,
  adminAdsErrorMessage, AD_REQUEST_BADGES,
} from '../../api/ads';

// GET /admin/ad-requests/{id}: the application, its image, and (while pending) approve with sections + last day, or reject with a reason.

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '24px 28px' };
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '6px' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' };
const btn = { padding: '10px 22px', borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', border: 'none' };

function Row({ label, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '8px 0', borderBottom: '1px solid var(--border-light)', fontSize: '14px' }}>
      <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{label}</span>
      <span style={{ color: 'var(--text-main)', fontWeight: '600', textAlign: 'start', overflowWrap: 'anywhere' }}>{children}</span>
    </div>
  );
}

export default function AdminAdRequestDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, sections: [], error: '' });
  const requestKey = `${id}|${reloadKey}`;
  const loading = result.key !== requestKey;

  const [picked, setPicked] = useState([]);
  const [until, setUntil] = useState(() => ammanDay(30));
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState('');            // '', 'reject'
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    let ignore = false;
    Promise.all([getAdRequest(id), listAdSectionTypes()])
      .then(([data, sections]) => { if (!ignore) setResult({ key: requestKey, data, sections, error: '' }); })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true });
        else setResult({ key: requestKey, data: null, sections: [], error: adminAdsErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, [id, requestKey, navigate]);

  const data = loading ? null : result.data;
  const sections = loading ? [] : result.sections;

  const toggle = (sectionId) => setPicked((list) => (list.includes(sectionId) ? list.filter((x) => x !== sectionId) : [...list, sectionId]));

  const run = async (action, doneText) => {
    setBusy(true);
    setMessage({ type: '', text: '' });
    try {
      const response = await action();
      setMessage({ type: 'ok', text: `${doneText}${response?.emailSent === false ? ' (لكن تعذّر إرسال الإيميل للشركة).' : '.'}` });
      setMode('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err.status === 401) { navigate('/login', { replace: true }); return; }
      setMessage({ type: 'error', text: adminAdsErrorMessage(err) });
      if (err.code === 'NOT_PENDING') setReloadKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const approve = () => {
    if (picked.length === 0) { setMessage({ type: 'error', text: adminAdsErrorMessage({ code: 'SECTIONS_REQUIRED' }) }); return; }
    if (!until) { setMessage({ type: 'error', text: 'اختر آخر يوم للإعلان.' }); return; }
    run(() => approveAdRequest(id, picked, until), 'تمت الموافقة، والإعلان يعمل الآن');
  };

  const reject = () => {
    const text = reason.trim();
    if (text.length < 5 || text.length > 500) { setMessage({ type: 'error', text: 'اكتب سبب الرفض (من 5 إلى 500 حرف).' }); return; }
    run(() => rejectAdRequest(id, text), 'تم رفض الطلب');
  };

  if (loading) return <div style={{ ...card, textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ التحميل...</div>;
  if (!data) {
    return (
      <div role="alert" style={{ ...card, color: 'var(--danger-text)' }}>
        <p style={{ margin: '0 0 12px' }}>{result.error}</p>
        <Link to="/admin/ad-requests" style={{ color: 'var(--primary-text)', fontWeight: '700' }}>العودة إلى طلبات الإعلانات</Link>
      </div>
    );
  }

  const badge = AD_REQUEST_BADGES[data.status] ?? AD_REQUEST_BADGES.Pending;

  return (
    <div style={{ maxWidth: '900px' }}>
      <Link to="/admin/ad-requests" style={{ color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700' }}>← العودة إلى طلبات الإعلانات</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', margin: '14px 0 20px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>{data.companyName}</h1>
        <span style={{ padding: '4px 14px', borderRadius: '16px', fontSize: '13px', fontWeight: '700', backgroundColor: badge.bg, color: badge.color }}>{badge.text}</span>
      </div>

      {message.text && (
        <div role={message.type === 'error' ? 'alert' : 'status'}
          style={{ borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px', fontWeight: '600',
            backgroundColor: message.type === 'error' ? 'var(--danger-bg)' : 'var(--success-bg)',
            color: message.type === 'error' ? 'var(--danger-text)' : 'var(--success-text)' }}>
          {message.text}
        </div>
      )}

      <div className="tq-r-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px', alignItems: 'start' }}>
        <div style={card}>
          <Row label="رقم الطلب"><span dir="ltr">{data.referenceNo}</span></Row>
          <Row label="المسؤول">{data.contactName}</Row>
          <Row label="البريد"><span dir="ltr">{data.email}</span></Row>
          <Row label="الهاتف">{data.phone ? <span dir="ltr">{data.phone}</span> : '—'}</Row>
          <Row label="الموقع">{data.websiteUrl ? <a href={data.websiteUrl} target="_blank" rel="noopener noreferrer" dir="ltr" style={{ color: 'var(--primary-text)' }}>{data.websiteUrl}</a> : '—'}</Row>
          <div style={{ padding: '12px 0 0' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>وصف الإعلان</div>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-main)', lineHeight: 1.8, overflowWrap: 'anywhere' }}>{data.description}</p>
          </div>
          {data.status === 'Rejected' && data.adminNotes && (
            <div style={{ marginTop: '14px', backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px' }}>سبب الرفض: {data.adminNotes}</div>
          )}
          {data.reviewedBy && (
            <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>راجعه {data.reviewedBy}</div>
          )}
        </div>

        <div style={card}>
          <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '10px' }}>صورة الإعلان</div>
          <AuthImage src={adRequestImagePath(id)} alt={`إعلان ${data.companyName}`} style={{ width: '100%', borderRadius: '10px', display: 'block' }} />
        </div>
      </div>

      {data.canReview && (
        <div style={{ ...card, marginTop: '20px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 14px' }}>قرار الأدمن</h2>

          {mode !== 'reject' ? (
            <>
              <div style={{ ...labelStyle, marginBottom: '8px' }}>الأقسام التي يظهر فيها الإعلان</div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                {sections.map((s) => {
                  const on = picked.includes(s.id);
                  return (
                    <button key={s.id} type="button" aria-pressed={on} onClick={() => toggle(s.id)}
                      style={{ padding: '7px 16px', borderRadius: '18px', border: '1px solid', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                        backgroundColor: on ? 'var(--primary-light)' : 'var(--bg-card)', color: on ? 'var(--primary-text)' : 'var(--text-sub)', borderColor: on ? 'var(--primary)' : 'var(--border-strong)' }}>
                      {on ? '✓ ' : ''}{s.name}
                    </button>
                  );
                })}
              </div>

              <label style={labelStyle} htmlFor="ad-until">آخر يوم للإعلان (يعمل حتى نهاية هذا اليوم)</label>
              <input id="ad-until" type="date" min={ammanDay(0)} max={ammanDay(366)} value={until} onChange={(e) => setUntil(e.target.value)}
                style={{ ...inputStyle, maxWidth: '220px', marginBottom: '18px' }} />

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" disabled={busy} onClick={approve} style={{ ...btn, backgroundColor: '#0d6e75', color: '#ffffff', opacity: busy ? 0.7 : 1 }}>موافقة وتشغيل الإعلان</button>
                <button type="button" disabled={busy} onClick={() => { setMode('reject'); setMessage({ type: '', text: '' }); }}
                  style={{ ...btn, backgroundColor: 'var(--bg-card)', color: 'var(--danger-text)', border: '1.5px solid var(--danger-text)' }}>رفض</button>
              </div>
            </>
          ) : (
            <>
              <label style={labelStyle} htmlFor="ad-reason">سبب الرفض (بنرسله للشركة بالإيميل)</label>
              <textarea id="ad-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} style={{ ...inputStyle, resize: 'vertical', marginBottom: '16px' }} />
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" disabled={busy} onClick={reject} style={{ ...btn, backgroundColor: '#dc2626', color: '#ffffff', opacity: busy ? 0.7 : 1 }}>تأكيد الرفض</button>
                <button type="button" disabled={busy} onClick={() => setMode('')} style={{ ...btn, backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', border: '1px solid var(--border-strong)' }}>رجوع</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
