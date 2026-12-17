import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { api } from '../../api/client';

const STATUS_LABELS = {
  Pending: 'قيد المراجعة',
  InfoRequested: 'مطلوب معلومات إضافية',
  Approved: 'تمت الموافقة',
  Rejected: 'مرفوض',
};
const STATUS_COLORS = {
  Pending: { bg: '#fef3c7', color: '#b45309' },
  InfoRequested: { bg: '#fef3c7', color: '#b45309' },
  Approved: { bg: '#e6f9f0', color: '#15803d' },
  Rejected: { bg: '#fee2e2', color: '#b91c1c' },
};

const cardStyle = { backgroundColor: '#ffffff', borderRadius: '16px', width: '100%', maxWidth: '560px', boxShadow: '0 2px 10px rgba(0,0,0,0.03)', border: '1px solid #e2e8f0' };
const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: '#0c232f', marginBottom: '6px' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13px', outline: 'none', direction: 'ltr', textAlign: 'right', backgroundColor: '#fff' };

const MAX_FILE_BYTES = 5 * 1024 * 1024;   // same limit as the API
const MAX_DESCRIPTION = 1000;
const DOC_FILES = [
  { field: 'LicenseFile', label: 'ملف الترخيص', accept: '.jpg,.jpeg,.png,.pdf' },
  { field: 'CommercialRegFile', label: 'السجل التجاري', accept: '.jpg,.jpeg,.png,.pdf' },
  { field: 'LogoFile', label: 'شعار الشركة', accept: '.jpg,.jpeg,.png' },
];

// Arabic message for POST /office-requests/respond (the API's English text is matched, it has no error codes)
function respondErrorMessage(err) {
  const text = err?.message ?? '';
  if (err?.status === 0) return text;
  if (err?.status === 404) return 'لم نجد طلبًا بهذه البيانات. تأكد من رقم الطلب والبريد.';
  if (err?.status === 409) return 'هذا الطلب لا ينتظر معلومات إضافية الآن. تحقق من حالته مرة أخرى.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  if (/larger than 5 MB/i.test(text)) return 'أحد الملفات أكبر من 5 ميغابايت.';
  if (/only JPG|content does not match|not a valid/i.test(text)) return 'يُسمح بملفات JPG أو PNG أو PDF فقط، ويجب أن يكون الملف سليماً.';
  if (/empty/i.test(text)) return 'أحد الملفات فارغ. اختر ملفاً آخر.';
  if (/at least one/i.test(text)) return 'أرسل ملفاً محدّثاً واحداً على الأقل، أو وصفاً جديداً.';
  return 'تعذّر إرسال المعلومات. حاول مرة أخرى.';
}

// The answer to the admin's «طلب معلومات إضافية»: new files and/or a new description (POST /office-requests/respond).
// Only what is sent is replaced. The request goes back to «قيد المراجعة».
function RespondForm({ referenceNo, email, onSent }) {
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState({});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const picked = DOC_FILES.filter((d) => files[d.field]);
    if (picked.length === 0 && !description.trim()) {
      setError('أرسل ملفاً محدّثاً واحداً على الأقل، أو وصفاً جديداً.');
      return;
    }
    for (const d of picked) {
      const file = files[d.field];
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
      if (!d.accept.split(',').includes(ext)) { setError(`${d.label}: الملفات المسموحة ${d.accept.replaceAll('.', '').replaceAll(',', ' / ')}.`); return; }
      if (file.size > MAX_FILE_BYTES) { setError(`الملف "${file.name}" أكبر من 5 ميغابايت.`); return; }
    }

    const form = new FormData();
    form.append('ReferenceNo', referenceNo);
    form.append('Email', email);
    if (description.trim()) form.append('Description', description.trim());
    picked.forEach((d) => form.append(d.field, files[d.field]));

    setSending(true);
    try {
      await api('/office-requests/respond', { method: 'POST', form });
      await onSent();
    } catch (err) {
      setError(respondErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #e2e8f0', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ fontSize: '13px', fontWeight: '800', color: '#0c232f' }}>أرسل المعلومات المطلوبة</div>
      <p style={{ fontSize: '12px', color: '#64748b', margin: 0, lineHeight: 1.6 }}>
        أرسل فقط ما تريد استبداله: ملفاً محدّثاً واحداً أو أكثر، و/أو وصفاً جديداً. بعد الإرسال يعود طلبك قيد المراجعة.
      </p>

      {error && (
        <div role="alert" style={{ backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', padding: '8px 12px', fontSize: '12px' }}>
          {error}
        </div>
      )}

      <div>
        <label htmlFor="respond-description" style={labelStyle}>وصف محدّث (اختياري)</label>
        <textarea
          id="respond-description"
          rows={3}
          maxLength={MAX_DESCRIPTION}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ ...inputStyle, direction: 'rtl', resize: 'vertical', fontFamily: 'inherit' }}
        />
      </div>

      {DOC_FILES.map((d) => (
        <div key={d.field}>
          <label htmlFor={`respond-${d.field}`} style={labelStyle}>{d.label} (اختياري، حتى 5 ميغابايت)</label>
          <input
            id={`respond-${d.field}`}
            type="file"
            accept={d.accept}
            onChange={(e) => setFiles((f) => ({ ...f, [d.field]: e.target.files?.[0] ?? null }))}
            style={{ fontSize: '12px', maxWidth: '100%' }}
          />
        </div>
      ))}

      <button
        type="submit"
        disabled={sending}
        style={{ width: '100%', padding: '11px', borderRadius: '8px', backgroundColor: sending ? '#7fb3b7' : '#0d6e75', color: '#ffffff', fontWeight: '700', fontSize: '14px', cursor: sending ? 'not-allowed' : 'pointer' }}
      >
        {sending ? 'جارٍ الإرسال...' : 'إرسال المعلومات'}
      </button>
    </form>
  );
}

export default function RequestSubmitted() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const referenceNo = state?.referenceNo;

  const [trackId, setTrackId] = useState(referenceNo ?? '');
  const [trackEmail, setTrackEmail] = useState(state?.email ?? '');
  const [result, setResult] = useState(null);
  const [trackedEmail, setTrackedEmail] = useState('');   // the email the shown result was found with
  const [sent, setSent] = useState(false);               // the answer to the admin was just sent
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // the request went back to the admin: read its status again (it is «قيد المراجعة» now)
  const handleSent = async () => {
    setSent(true);
    try {
      setResult(await api('/office-requests/track', {
        method: 'POST',
        body: { referenceNo: result.referenceNo, email: trackedEmail },
      }));
    } catch {
      setResult((r) => ({ ...r, status: 'Pending', message: null }));
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setSent(false);
    if (!trackId.trim() || !trackEmail.trim()) {
      setError('أدخل رقم الطلب والبريد الإلكتروني.');
      return;
    }
    setLoading(true);
    try {
      const data = await api('/office-requests/track', {
        method: 'POST',
        body: { referenceNo: trackId.trim(), email: trackEmail.trim() },
      });
      setResult(data);
      setTrackedEmail(trackEmail.trim());
    } catch (err) {
      if (err.status === 0) setError(err.message);
      else if (err.status === 404) setError('لم نجد طلبًا بهذه البيانات. تأكد من رقم الطلب والبريد.');
      else setError('حدث خطأ غير متوقع. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const colors = result ? STATUS_COLORS[result.status] ?? STATUS_COLORS.Pending : null;
  // For these two statuses the message is the admin's note, so it is worth showing.
  const showMessage = result && (result.status === 'InfoRequested' || result.status === 'Rejected') && result.message;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#edf4f5', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', gap: '24px' }}>
        {/* Confirmation card: only right after a submission */}
        {referenceNo && (
          <div style={{ ...cardStyle, padding: '40px 44px', textAlign: 'center' }}>
            <div style={{ width: '180px', height: '56px', backgroundColor: '#e6f9f0', borderRadius: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#15803d', fontSize: '28px', fontWeight: 'bold' }}>
              ✓
            </div>

            <h1 style={{ fontSize: '26px', fontWeight: '800', color: '#0c232f', marginBottom: '10px' }}>تم استلام طلبك</h1>

            <p style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.6, maxWidth: '460px', margin: '0 auto 24px' }}>
              بنرسل لك إشعار على بريدك بنتيجة المراجعة: قبول، أو رفض مع السبب، أو طلب معلومات إضافية. احتفظ برقم الطلب لمتابعة حالته.
            </p>

            <div style={{ backgroundColor: '#e6f4f5', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px' }}>رقم الطلب</div>
              <div style={{ fontSize: '28px', fontWeight: '900', color: '#0d6e75', letterSpacing: '1px', fontFamily: 'monospace', marginBottom: '10px', direction: 'ltr' }}>
                {referenceNo}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                <span style={{ backgroundColor: '#fef3c7', color: '#b45309', fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '12px' }}>قيد المراجعة</span>
                <span style={{ backgroundColor: '#e6f9f0', color: '#15803d', fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '12px' }}>تم الإرسال</span>
              </div>
            </div>

            <button type="button" onClick={() => navigate('/')} style={{ width: '100%', backgroundColor: '#0d6e75', color: '#ffffff', padding: '12px', borderRadius: '8px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' }}>
              العودة للرئيسية
            </button>
          </div>
        )}

        {/* Tracking card */}
        <div style={{ ...cardStyle, padding: '28px 36px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#0c232f', marginBottom: '16px', textAlign: 'center' }}>تتبّع طلبك</h2>

          {error && (
            <div style={{ backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '14px' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleTrack} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>رقم الطلب</label>
                <input type="text" placeholder="REQ-2026-XXXX" value={trackId} onChange={(e) => setTrackId(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>البريد الإلكتروني</label>
                <input type="email" placeholder="office@email.com" value={trackEmail} onChange={(e) => setTrackEmail(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ width: '100%', padding: '11px', borderRadius: '8px', border: '1.5px solid #0d6e75', backgroundColor: '#ffffff', color: '#0d6e75', fontWeight: '700', fontSize: '14px', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? 'جارٍ التحقق...' : 'تحقق من الحالة'}
            </button>
          </form>

          {result && (
            <div style={{ marginTop: '18px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>{result.officeName}</div>
              <div style={{ fontFamily: 'monospace', fontWeight: '800', color: '#0d6e75', direction: 'ltr', marginBottom: '10px' }}>{result.referenceNo}</div>
              <span style={{ backgroundColor: colors.bg, color: colors.color, fontSize: '12px', fontWeight: '700', padding: '4px 12px', borderRadius: '12px' }}>
                {STATUS_LABELS[result.status] ?? result.status}
              </span>

              {result.status === 'Approved' && (
                <p style={{ fontSize: '12px', color: '#475569', marginTop: '12px', lineHeight: 1.6 }}>
                  تمت الموافقة على طلبك. تحقق من بريدك للحصول على رابط تعيين كلمة المرور.
                </p>
              )}
              {showMessage && (
                <p style={{ fontSize: '12px', color: '#475569', marginTop: '12px', lineHeight: 1.6 }}>{result.message}</p>
              )}
              {sent && result.status === 'Pending' && (
                <p role="status" style={{ fontSize: '12px', color: '#15803d', marginTop: '12px', lineHeight: 1.6, fontWeight: '700' }}>
                  وصلتنا معلوماتك، وطلبك عاد قيد المراجعة. سنرسل لك النتيجة على بريدك.
                </p>
              )}
              {result.status === 'InfoRequested' && (
                <RespondForm referenceNo={result.referenceNo} email={trackedEmail} onSent={handleSent} />
              )}
              {result.canReapply && (
                <div style={{ marginTop: '12px' }}>
                  <Link to="/register-company" style={{ color: '#0d6e75', fontWeight: '700', fontSize: '13px' }}>
                    تقديم طلب جديد
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}