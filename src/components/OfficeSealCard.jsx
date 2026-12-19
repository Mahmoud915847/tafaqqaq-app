import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthImage from './AuthImage';
import {
  SEAL_PATH, MAX_SEAL_BYTES, getOfficeProfile, uploadSeal, deleteSeal, missingStepLabel,
  portalErrorMessage, sealErrorMessage,
} from '../api/officePortal';

// "ختم المكتب" on the office's «حسابي» page, tab «بيانات المكتب» (GET / PUT / DELETE /office/profile/seal).
// The office is visible to clients only while it has a seal; the seal is printed on the report PDF.

const buttonStyle = { borderRadius: '8px', padding: '10px 22px', fontWeight: '700', fontSize: '14px', cursor: 'pointer' };
const primaryButton = { ...buttonStyle, backgroundColor: 'var(--primary)', color: '#ffffff', border: '1.5px solid var(--primary)' };
const outlineButton = { ...buttonStyle, backgroundColor: '#ffffff', color: 'var(--primary)', border: '1.5px solid var(--primary)' };
const dangerButton = { ...buttonStyle, backgroundColor: '#ffffff', color: '#b91c1c', border: '1.5px solid #fecaca' };
const previewStyle = { width: '180px', height: '180px', objectFit: 'contain', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff' };

export default function OfficeSealCard() {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInput = useRef(null);

  const [reloadKey, setReloadKey] = useState(0);
  // office: { status, completeness }, the same shape PUT and DELETE return
  const [result, setResult] = useState({ key: null, office: null, error: null });
  const [imageVersion, setImageVersion] = useState(0);   // the path never changes: a new version loads the new image
  const [busy, setBusy] = useState('');                  // '' | 'upload' | 'delete'
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loading = result.key !== reloadKey;
  const office = loading ? null : result.office;
  const loadError = loading ? null : result.error;
  const hasSeal = Boolean(office?.completeness?.hasSeal);
  const missing = office?.status === 'Incomplete' ? office.completeness?.missing ?? [] : [];

  useEffect(() => {
    let ignore = false;
    getOfficeProfile()
      .then((data) => {
        if (!ignore) setResult({ key: reloadKey, office: data, error: null });
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: reloadKey, office: null, error: err });
      });
    return () => { ignore = true; };
  }, [reloadKey, navigate, location.pathname]);

  const run = async (kind, call, message) => {
    setBusy(kind);
    setError('');
    setNotice('');
    try {
      const updated = await call();
      setResult({ key: reloadKey, office: updated, error: null });
      setImageVersion((v) => v + 1);
      setNotice(message);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true, state: { from: location.pathname } });
        return;
      }
      setError(sealErrorMessage(err));
      if (err.code === 'NO_SEAL') setReloadKey((k) => k + 1);   // already deleted elsewhere: show the real state
    } finally {
      setBusy('');
      setConfirming(false);
    }
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';   // choosing the same file again must fire the event
    if (!file) return;
    setNotice('');
    let code = null;
    if (!['image/jpeg', 'image/png'].includes(file.type)) code = 'NOT_AN_IMAGE';
    else if (file.size === 0) code = 'EMPTY_FILE';
    else if (file.size > MAX_SEAL_BYTES) code = 'FILE_TOO_LARGE';
    if (code) { setError(sealErrorMessage({ code })); return; }
    run('upload', () => uploadSeal(file), hasSeal ? 'تم تغيير ختم المكتب.' : 'تم رفع ختم المكتب.');
  };

  return (
    <div style={{
      backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0',
      padding: '28px', marginTop: '20px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
    }}>
      <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>ختم المكتب</h2>
      <p style={{ fontSize: '13px', color: '#64748b', margin: '0 0 20px', lineHeight: 1.8 }}>
        يظهر الختم في ملف PDF لتقرير الفحص، ولا يستقبل المكتب طلبات جديدة بدونه. صورة JPG أو PNG حتى 2 ميغابايت.
      </p>

      {loading && <p style={{ fontSize: '13px', color: '#64748b' }}>جارٍ تحميل ختم المكتب…</p>}

      {loadError && (
        <div role="alert" style={{ fontSize: '13px', color: '#b91c1c' }}>
          <p style={{ margin: '0 0 12px' }}>{portalErrorMessage(loadError)}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} style={outlineButton}>إعادة المحاولة</button>
        </div>
      )}

      {office && (
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'center' }}>
          {hasSeal ? (
            <AuthImage key={imageVersion} src={SEAL_PATH} alt="ختم المكتب" style={previewStyle} />
          ) : (
            <div style={{ ...previewStyle, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1.5px dashed #cbd5e1', backgroundColor: '#f8fafc', color: '#64748b', fontSize: '13px' }}>
              لا يوجد ختم مرفوع
            </div>
          )}

          <div style={{ flex: '1 1 260px' }}>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png" onChange={handleFile}
              aria-label="صورة ختم المكتب" style={{ display: 'none' }} />

            {confirming ? (
              <div role="alertdialog" aria-label="تأكيد حذف الختم" style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '14px 16px' }}>
                <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#b91c1c', fontWeight: '600', lineHeight: 1.8 }}>
                  حذف الختم يوقف استقبال طلبات جديدة حتى ترفع ختماً جديداً. هل تريد حذفه؟
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button type="button" disabled={Boolean(busy)} onClick={() => run('delete', deleteSeal, 'تم حذف ختم المكتب.')}
                    style={{ ...dangerButton, opacity: busy ? 0.7 : 1 }}>
                    {busy === 'delete' ? 'جارٍ الحذف…' : 'نعم، احذف الختم'}
                  </button>
                  <button type="button" disabled={Boolean(busy)} onClick={() => setConfirming(false)} style={outlineButton}>تراجع</button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="button" disabled={Boolean(busy)} onClick={() => fileInput.current?.click()}
                  style={{ ...primaryButton, opacity: busy ? 0.7 : 1 }}>
                  {busy === 'upload' ? 'جارٍ الرفع…' : hasSeal ? 'تغيير الختم' : 'رفع الختم'}
                </button>
                {hasSeal && (
                  <button type="button" disabled={Boolean(busy)} style={dangerButton}
                    onClick={() => { setConfirming(true); setError(''); setNotice(''); }}>
                    حذف الختم
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div role="alert" style={{ marginTop: '16px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px' }}>
          {error}
        </div>
      )}
      {notice && (
        <div role="status" style={{ marginTop: '16px', backgroundColor: '#e6f7f0', color: '#047857', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px' }}>
          {notice}
        </div>
      )}
      {missing.length > 0 && (
        <div style={{ marginTop: '16px', backgroundColor: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', borderRadius: '8px', padding: '12px 14px', fontSize: '13px', lineHeight: 1.9 }}>
          <strong>مكتبك غير ظاهر للعملاء حالياً. المطلوب لإكمال الملف:</strong>
          <ul style={{ margin: '4px 0 0', paddingInlineStart: '20px' }}>
            {missing.map((key) => <li key={key}>{missingStepLabel(key)}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
