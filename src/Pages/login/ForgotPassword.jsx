import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getToken, getUser } from '../../api/client';
import { profilePath } from '../../api/profile';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { forgotPassword, authErrorMessage, markResetSent, resetWaitSeconds } from '../../api/auth';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getToken() ? getUser() : null;   // signed in (came from the profile): go back instead of to login
  const [email, setEmail] = useState(location.state?.email ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(() => resetWaitSeconds());   // seconds until another email may be sent

  // count the wait down once a second
  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setInterval(() => setWait(resetWaitSeconds()), 1000);
    return () => clearInterval(timer);
  }, [wait > 0]);   // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const left = resetWaitSeconds();
    if (left > 0) { setWait(left); return; }
    const cleanEmail = email.trim();
    setLoading(true);
    try {
      await forgotPassword(cleanEmail);
      markResetSent();
      navigate('/forgot-password-sent', { state: { email: cleanEmail } });
    } catch (err) {
      setError(err.status === 400 ? 'أدخل بريداً إلكترونياً صحيحاً.' : authErrorMessage(err));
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
        padding: '40px 20px'
      }}>
        <div style={{
          backgroundColor: 'var(--bg-card)',
          borderRadius: '20px',
          padding: '36px 36px 28px',
          width: '100%',
          maxWidth: '440px',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
          border: '1px solid var(--border-color)',
          textAlign: 'center'
        }}>
          {/* Heading */}
          <h1 style={{
            fontSize: '22px',
            fontWeight: '800',
            color: 'var(--text-main)',
            marginBottom: '10px'
          }}>
            نسيت كلمة المرور؟
          </h1>

          {/* Subtitle */}
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '13px',
            lineHeight: 1.6,
            marginBottom: '24px'
          }}>
            اكتب بريدك الإلكتروني المسجل، وسنرسل لك رابط لإعادة تعيين كلمة المرور.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ textAlign: 'right' }}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--text-main)',
                marginBottom: '6px'
              }}>
                البريد الإلكتروني
              </label>
              <input
                type="email"
                placeholder="name@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-strong)',
                  fontSize: '13px',
                  outline: 'none',
                  backgroundColor: 'var(--bg-card)',
                  direction: 'ltr',
                  textAlign: 'right'
                }}
              />
            </div>

            {error && (
              <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px', lineHeight: 1.6, marginBottom: '12px' }}>
                {error}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || wait > 0}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: '#0d6e75',
                color: '#ffffff',
                fontSize: '15px',
                fontWeight: '700',
                cursor: loading || wait > 0 ? 'not-allowed' : 'pointer',
                opacity: loading || wait > 0 ? 0.7 : 1,
                border: 'none',
                marginTop: '4px',
                transition: 'background-color 0.15s'
              }}
            >
              {loading ? 'جارٍ الإرسال…' : wait > 0 ? `انتظر ${wait} ثانية قبل الإرسال مجدداً` : 'أرسل رابط الاستعادة'}
            </button>
          </form>

          {/* Back to Login Link */}
          <div style={{ marginTop: '18px', fontSize: '12.5px' }}>
            <Link to={user ? profilePath(user.role) : '/login'} style={{ color: 'var(--primary-text)', fontWeight: '600' }}>
              {user ? 'تذكرت كلمة المرور؟ ارجع إلى ملفي الشخصي' : 'تذكرت كلمة المرور؟ سجل دخولك'}
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
