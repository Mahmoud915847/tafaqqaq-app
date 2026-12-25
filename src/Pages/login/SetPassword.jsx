import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import LogoOnlyHeader from '../../components/LogoOnlyHeader';
import PasswordInput from '../../components/PasswordInput';
import Footer from '../../components/Footer';
import PasswordChecklist from '../../components/PasswordChecklist';
import { isPasswordValid, PASSWORD_MESSAGE } from '../../api/passwordRules';
import { useFocusWithin } from '../../hooks/useFocusWithin';
import { api, clearSession } from '../../api/client';

// Activation page for office managers and engineers.
// The link in their email is {FrontendBaseUrl}/set-password?token=... and is valid for 48 hours.

const AlertIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

// Same rule as the backend (TokenPasswordRequest): 8+ characters, at least one letter and one number

const pageStyle = {
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: 'var(--bg-muted)',
  direction: 'rtl',
  fontFamily: 'var(--font-family)'
};

const mainStyle = {
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 20px'
};

const cardStyle = {
  backgroundColor: 'var(--bg-card)',
  borderRadius: '20px',
  padding: '36px 36px 28px',
  width: '100%',
  maxWidth: '440px',
  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
  border: '1px solid var(--border-color)',
  textAlign: 'center'
};

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: '600',
  color: 'var(--text-main)',
  marginBottom: '6px'
};

const inputStyle = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: '8px',
  border: '1px solid var(--border-strong)',
  fontSize: '13px',
  outline: 'none',
  backgroundColor: 'var(--bg-card)'
};

export default function SetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const pwFocus = useFocusWithin();   // the checklist shows while the user is in a password field
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(!token); // no token in the URL = broken link

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isPasswordValid(password)) {
      setError(PASSWORD_MESSAGE);
      return;
    }
    if (password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setLoading(true);
    try {
      await api('/auth/set-password', { method: 'POST', body: { token, password } });
      clearSession();   // this link is for the new account's owner: don't leave someone else signed in on this browser
      navigate('/login', {
        replace: true,
        state: { notice: 'تم حفظ كلمة المرور وتفعيل حسابك. سجّل دخولك الآن.' }
      });
    } catch (err) {
      if (err.status === 400 && !err.errors) setLinkInvalid(true); // invalid, expired or already used
      else if (err.status === 400) setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل، وتحتوي على حرف ورقم.');
      else if (err.status === 403) setError('هذا الحساب موقوف. يرجى التواصل مع الدعم.');
      else if (err.status === 429) {
        const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
        setError(`حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`);
      }
      else if (err.status === 0) setError(err.message);
      else setError('حدث خطأ غير متوقع.');
    } finally {
      setLoading(false);
    }
  };

  // Invalid, expired or already-used link
  if (linkInvalid) {
    return (
      <div style={pageStyle}>
        <LogoOnlyHeader />
        <main style={mainStyle}>
          <div style={cardStyle}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              backgroundColor: 'var(--warning-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <AlertIcon />
            </div>
            <h1 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '20px' }}>
              الرابط غير صالح أو منتهي
            </h1>
            <div style={{
              backgroundColor: 'var(--bg-muted)',
              border: '1px solid var(--border-light)',
              borderRadius: '8px',
              padding: '12px 14px',
              fontSize: '11.5px',
              color: 'var(--text-muted)',
              lineHeight: 1.6,
              marginBottom: '18px',
              textAlign: 'right'
            }}>
              روابط تفعيل الحساب صالحة لمدة 48 ساعة وتعمل مرة واحدة فقط.
              <br />
              • المكاتب: اطلب رابطاً جديداً من إدارة تفقّد.
              <br />
              • المهندسون: اطلب رابطاً جديداً من مكتبك.
              <br />
              إذا كنت قد عيّنت كلمة المرور من قبل، سجّل دخولك مباشرة أو استخدم "نسيت كلمة المرور".
            </div>
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: '#0d6e75',
                color: '#ffffff',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
                marginBottom: '16px',
                border: 'none'
              }}
            >
              العودة لتسجيل الدخول
            </button>
            <div style={{ fontSize: '12.5px' }}>
              <Link to="/forgot-password" style={{ color: 'var(--primary-text)', fontWeight: '600' }}>
                نسيت كلمة المرور؟
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <LogoOnlyHeader />

      <main style={mainStyle}>
        <div style={cardStyle}>
          {/* Badge */}
          <div style={{ marginBottom: '14px', textAlign: 'right' }}>
            <span style={{
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-text)',
              fontSize: '11.5px',
              fontWeight: '700',
              padding: '5px 14px',
              borderRadius: '20px',
              display: 'inline-block'
            }}>
              الرابط صالح لمدة 48 ساعة
            </span>
          </div>

          {/* Heading */}
          <h1 style={{
            fontSize: '22px',
            fontWeight: '800',
            color: 'var(--text-main)',
            marginBottom: '6px',
            textAlign: 'right'
          }}>
            تعيين كلمة المرور
          </h1>

          {/* Subtitle */}
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '13px',
            marginBottom: '22px',
            textAlign: 'right'
          }}>
            أهلاً بك، اختر كلمة مرور لحسابك في تفقّد. بعدها سجّل دخولك بها.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ textAlign: 'right' }}>
            <div {...pwFocus.bind}>
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>كلمة المرور الجديدة</label>
              <PasswordInput
                placeholder="••••••••"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>

            <div style={{ marginBottom: '6px' }}>
              <label style={labelStyle}>تأكيد كلمة المرور</label>
              <PasswordInput
                placeholder="••••••••"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                style={inputStyle}
              />
            </div>
            </div>

            {/* the rules, live while typing */}
            <PasswordChecklist password={password} confirm={confirmPassword} visible={pwFocus.focused} />

            {error && (
              <div style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', marginBottom: '14px' }}>
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: '#0d6e75',
                color: '#ffffff',
                fontSize: '15px',
                fontWeight: '700',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1,
                border: 'none',
                transition: 'background-color 0.15s'
              }}
            >
              {loading ? 'جارٍ الحفظ…' : 'حفظ كلمة المرور'}
            </button>
          </form>

          {/* Bottom Note */}
          <p style={{
            fontSize: '11.5px',
            color: 'var(--text-muted)',
            textAlign: 'right',
            marginTop: '16px',
            lineHeight: 1.6
          }}>
            الرابط منتهي أو ما اشتغل؟ اطلب رابطاً جديداً من مكتبك أو من إدارة تفقّد.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}