import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { getUser } from '../../api/client';
import { getOfficeProfile } from '../../api/officePortal';
import { submitAdRequest, adRequestErrorMessage, AD_IMAGE_MAX_BYTES, AD_DESCRIPTION_MAX } from '../../api/ads';

// POST /ad-requests: a maintenance company (no account) applies to advertise under the report sections that need work.

const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '6px' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', outline: 'none', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)' };
const ltrInput = { ...inputStyle, direction: 'ltr', textAlign: 'right' };
const cardStyle = { backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '28px 32px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' };
const primaryButton = { backgroundColor: '#0d6e75', color: '#ffffff', padding: '11px 28px', borderRadius: '8px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', border: 'none' };

// portal = inside the office portal (/company/advertise): no site header or footer, and the office's own
// details are filled in. Without it, it is the public page (/advertise) for any company.
export default function AdvertiseWithUs({ portal = false }) {
  const user = portal ? getUser() : null;
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!portal) return undefined;
    let ignore = false;
    getOfficeProfile()
      .then((p) => {
        if (ignore) return;
        setCompanyName((v) => v || p.name || '');
        setPhone((v) => v || p.phone || '');
      })
      .catch(() => { /* the form just stays empty */ });
    return () => { ignore = true; };
  }, [portal]);

  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(null);       // { referenceNo }
  const fileRef = useRef(null);

  const validate = () => {
    if (!companyName.trim() || !contactName.trim() || !email.trim() || !description.trim()) return 'عبّي اسم الشركة واسم المسؤول والبريد ووصف الإعلان.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'البريد الإلكتروني غير صحيح.';
    if (!phone.trim() && !websiteUrl.trim()) return 'أدخل رقم هاتف أو رابط موقع إلكتروني (واحد على الأقل).';
    if (websiteUrl.trim() && !/^https:\/\/\S+\.\S+/i.test(websiteUrl.trim())) return 'رابط الموقع يجب أن يكون رابطاً كاملاً يبدأ بـ https://.';
    if (!image) return 'أضف صورة الإعلان (JPG أو PNG).';
    if (!/\.(jpe?g|png)$/i.test(image.name)) return 'الصورة يجب أن تكون JPG أو PNG.';
    if (image.size > AD_IMAGE_MAX_BYTES) return 'حجم الصورة يجب ألا يتجاوز 5 ميغابايت.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;

    const form = new FormData();
    form.append('companyName', companyName.trim());
    form.append('contactName', contactName.trim());
    form.append('email', email.trim());
    if (phone.trim()) form.append('phone', phone.trim());
    if (websiteUrl.trim()) form.append('websiteUrl', websiteUrl.trim());
    form.append('description', description.trim());
    form.append('image', image);

    setSubmitting(true);
    try {
      setSent(await submitAdRequest(form));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(adRequestErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const Shell = portal ? PortalShell : PublicShell;
  return (
    <Shell>
      <div style={{ maxWidth: '720px', width: '100%', ...(portal ? {} : { margin: '0 auto', padding: '36px 24px 80px', flex: 1 }) }}>
        {sent ? (
          <div style={{ ...cardStyle, textAlign: 'center', padding: '40px 32px' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', fontWeight: '800', margin: '0 auto 16px' }}>✓</div>
            <h1 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>استلمنا طلب الإعلان</h1>
            <p style={{ fontSize: '14px', color: 'var(--text-sub)', margin: '0 0 6px' }}>
              رقم الطلب: <span dir="ltr" style={{ fontWeight: '800', color: 'var(--text-main)', display: 'inline-block' }}>{sent.referenceNo}</span>
            </p>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.8, margin: '0 0 22px' }}>
              بنراجع الطلب وبنبعتلك النتيجة على بريدك الإلكتروني.
            </p>
            <Link to={portal ? '/company/dashboard' : '/'} style={{ ...primaryButton, display: 'inline-block' }}>{portal ? 'لوحة التحكم' : 'الرئيسية'}</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={cardStyle}>
            <h1 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>{portal ? 'اطلب إعلاناً لمكتبك' : 'أعلن مع تفقّد'}</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.8, margin: '0 0 22px' }}>
              لشركات الصيانة والإصلاح: إعلانك بيظهر للعميل تحت بنود تقرير الفحص اللي بتحتاج صيانة، يعني لما يكون محتاجك فعلاً. بعد مراجعة الطلب بنرد عليك على البريد.
            </p>

            <div className="tq-r-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
              <div>
                <label style={labelStyle} htmlFor="ad-company">اسم الشركة <span style={{ color: 'var(--danger-text)' }}>*</span></label>
                <input id="ad-company" maxLength={200} value={companyName} onChange={(e) => setCompanyName(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle} htmlFor="ad-contact">اسم المسؤول <span style={{ color: 'var(--danger-text)' }}>*</span></label>
                <input id="ad-contact" maxLength={150} value={contactName} onChange={(e) => setContactName(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle} htmlFor="ad-email">البريد الإلكتروني <span style={{ color: 'var(--danger-text)' }}>*</span></label>
              <input id="ad-email" type="email" maxLength={256} value={email} onChange={(e) => setEmail(e.target.value)} style={ltrInput} placeholder="name@example.com" />
            </div>

            <div className="tq-r-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '6px' }}>
              <div>
                <label style={labelStyle} htmlFor="ad-phone">رقم الهاتف</label>
                <input id="ad-phone" type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} style={ltrInput} placeholder="0791234567" />
              </div>
              <div>
                <label style={labelStyle} htmlFor="ad-site">رابط الموقع الإلكتروني</label>
                <input id="ad-site" type="url" maxLength={500} value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} style={ltrInput} placeholder="https://example.com" />
              </div>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '14px' }}>رقم الهاتف أو الرابط (واحد على الأقل).</div>

            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle} htmlFor="ad-desc">وصف الإعلان <span style={{ color: 'var(--danger-text)' }}>*</span> <span style={{ fontWeight: '400' }}>({description.length}/{AD_DESCRIPTION_MAX})</span></label>
              <textarea id="ad-desc" rows={3} maxLength={AD_DESCRIPTION_MAX} value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="مثال: صيانة وعزل أسطح ورطوبة، كشف مجاني وضمان سنتين" style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.7 }} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>صورة الإعلان <span style={{ color: 'var(--danger-text)' }}>*</span> (JPG أو PNG، حتى 5 ميغابايت)</label>
              <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" style={{ display: 'none' }} onChange={(e) => setImage(e.target.files?.[0] ?? null)} />
              <button type="button" onClick={() => fileRef.current?.click()}
                style={{ width: '100%', padding: '18px 14px', borderRadius: '10px', border: `1.5px dashed ${image ? '#0d6e75' : 'var(--border-strong)'}`, backgroundColor: image ? 'var(--primary-light)' : 'var(--bg-muted)', color: 'var(--text-sub)', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                {image ? `✓ ${image.name}` : 'اضغط لاختيار الصورة'}
              </button>
            </div>

            {error && (
              <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', border: '1px solid var(--danger-border)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={submitting} style={{ ...primaryButton, width: '100%', opacity: submitting ? 0.7 : 1 }}>
              {submitting ? 'جارٍ الإرسال…' : 'إرسال طلب الإعلان'}
            </button>
          </form>
        )}
      </div>
    </Shell>
  );
}

function PublicShell({ children }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>{children}</main>
      <Footer />
    </div>
  );
}

function PortalShell({ children }) {
  return <>{children}</>;
}
