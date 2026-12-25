import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import PasswordInput from '../../components/PasswordInput';
import { api, getToken, getUser, saveSession } from '../../api/client';
import { safeFrom } from '../../api/redirect';
import { authErrorMessage } from '../../api/auth';

const HOME_BY_ROLE = {
  Admin: '/admin/requests',
  Office: '/company/dashboard',
  Engineer: '/engineer/inspections',
  Client: '/bookings',
};

// Someone who is already signed in has no reason to see the login form: send them on.
export default function Login() {
  const location = useLocation();
  const user = getToken() ? getUser() : null;
  if (user) {
    const target = safeFrom(location.state?.from) ?? (user.role === 'Client' ? '/' : HOME_BY_ROLE[user.role] ?? '/');
    return <Navigate to={target} replace />;
  }
  return <LoginForm />;
}

function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state?.notice; // e.g. sent by SetPassword after success
  const from = safeFrom(location.state?.from); // the page the user wanted before login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      saveSession(data.token, data.user);
      navigate(from ?? HOME_BY_ROLE[data.user.role] ?? '/', { replace: true });
    } catch (err) {
      if (err.status === 401) setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      else if (err.code === 'EMAIL_NOT_VERIFIED') {
        const cleanEmail = email.trim();
        try {
          await api('/auth/resend-otp', { method: 'POST', body: { email: cleanEmail } });
        } catch { /* user can resend */ }
        navigate('/verify-otp', { state: { email: cleanEmail, from } });
      }
      else if (err.code === 'NOT_ACTIVATED') setError('لم يتم تفعيل هذا الحساب بعد. استخدم الرابط المرسل إلى بريدك.');
      else if (err.status === 403) setError('هذا الحساب موقوف. يرجى التواصل مع الدعم.');
      else if (err.status === 400) setError('تأكد من البريد الإلكتروني وكلمة المرور.');
      else setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'var(--bg-muted)',
      direction: 'rtl',
      fontFamily: 'var(--font-family)'
    }}>
      <Navbar />

      <main style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px'
      }}>
        <div style={{
          backgroundColor: 'var(--bg-card)',
          borderRadius: '16px',
          padding: '36px 40px',
          width: '100%',
          maxWidth: '460px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          border: '1px solid var(--border-color)',
        }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <h1 style={{
              fontSize: '28px',
              fontWeight: '800',
              color: 'var(--text-main)',
              marginBottom: '6px'
            }}>
              أهلاً فيك
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>
              سجّل دخولك لمتابعة حجوزاتك
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {notice && !error && (
              <div style={{ backgroundColor: 'var(--success-bg)', border: '1px solid var(--success-border)', color: 'var(--success-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px' }}>
                {notice}
              </div>
            )}

            {/* البريد الإلكتروني */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-main)', marginBottom: '6px' }}>
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                placeholder="name@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  fontSize: '13px',
                  outline: 'none',
                  direction: 'ltr',
                  textAlign: 'right',
                  backgroundColor: 'var(--bg-card)'
                }}
              />
            </div>

            {/* كلمة المرور */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-main)', marginBottom: '6px' }}>
                كلمة المرور
              </label>
              <PasswordInput
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  fontSize: '13px',
                  outline: 'none',
                  backgroundColor: 'var(--bg-card)'
                }}
              />
            </div>

            {/* Remember Me & Forgot Password */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
              <Link
                to="/forgot-password"
                style={{ color: 'var(--primary-text)', fontWeight: '600', fontSize: '12px' }}
              >
                نسيت كلمة المرور؟
              </Link>
            </div>

            {error && (
              <div
                role="alert"
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger-text)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontSize: '12px',
                }}
              >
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
                fontSize: '14px',
                fontWeight: '700',
                marginTop: '4px',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.7 : 1
              }}
            >
              {loading ? 'جارٍ الدخول...' : 'دخول'}
            </button>

            {/* Register Link */}
            <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
              ما عندك حساب؟{' '}
              <Link to="/register" state={{ from }} style={{ color: 'var(--primary-text)', fontWeight: '700', textDecoration: 'none' }}>
                إنشاء حساب
              </Link>
            </div>

            {/* Office Account CTA Box */}
            <div style={{
              backgroundColor: 'var(--primary-light)',
              borderRadius: '10px',
              padding: '16px 18px',
              marginTop: '4px'
            }}>
              <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>
                عندك مكتب هندسي؟
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-sub)', margin: '0 0 8px', lineHeight: 1.5 }}>
                حسابات المكاتب ينشئها الأدمن، قدّم طلب وبنراجعه.
              </p>
              <Link
                to="/register-company"
                style={{
                  color: 'var(--primary-text)',
                  fontSize: '12px',
                  fontWeight: '700',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>اطلب حساب مكتب</span>
                <span>←</span>
              </Link>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}