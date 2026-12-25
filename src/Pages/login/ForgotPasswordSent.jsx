import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { forgotPassword, authErrorMessage, markResetSent } from '../../api/auth';

const MailIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-faint)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

export default function ForgotPasswordSent() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  const [timeLeft, setTimeLeft] = useState(60);
  const [sending, setSending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState('');

  // 1-minute countdown to 0
  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleResend = async () => {
    if (timeLeft > 0 || sending) return;
    setError('');
    setResent(false);
    setSending(true);
    try {
      await forgotPassword(email);
      markResetSent();
      setResent(true);
      setTimeLeft(60);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  // opened directly, without an email: start from the first page
  if (!email) return <Navigate to="/forgot-password" replace />;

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
          {/* Icon */}
          <div style={{
            width: '52px',
            height: '52px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <MailIcon />
          </div>

          {/* Heading */}
          <h1 style={{
            fontSize: '22px',
            fontWeight: '800',
            color: 'var(--text-main)',
            marginBottom: '8px'
          }}>
            تحقق من بريدك الإلكتروني
          </h1>

          {/* Subtitle */}
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '13px',
            marginBottom: '20px'
          }}>
            إذا كان هناك حساب مفعّل بهذا البريد، فقد أرسلنا رابط إعادة التعيين إلى{' '}
            <span style={{ fontWeight: '700', color: 'var(--text-main)', direction: 'ltr', display: 'inline-block' }}>
              {email}
            </span>
          </p>

          {/* Return to Login Button */}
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
              marginBottom: '14px',
              border: 'none',
              transition: 'background-color 0.15s'
            }}
          >
            العودة لتسجيل الدخول
          </button>

          {/* Resend text with live countdown from 1 minute to 0 */}
          <p style={{
            fontSize: '12px',
            color: 'var(--text-muted)',
            marginBottom: '16px'
          }}>
            لم يصلك الرابط؟{' '}
            {timeLeft > 0 ? (
              <span style={{ color: 'var(--primary-text)', fontWeight: '700' }}>
                إعادة الإرسال بعد {formatTime(timeLeft)}
              </span>
            ) : (
              <span
                onClick={handleResend}
                style={{
                  color: 'var(--primary-text)',
                  fontWeight: '700',
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                {sending ? 'جارٍ الإرسال…' : 'إعادة الإرسال الآن'}
              </span>
            )}
          </p>

          {resent && (
            <p role="status" style={{ fontSize: '12px', color: 'var(--success-text)', marginBottom: '16px' }}>
              أعدنا إرسال الطلب. استخدم أحدث رابط يصلك، الروابط السابقة لم تعد تعمل.
            </p>
          )}
          {error && (
            <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px', lineHeight: 1.6, marginBottom: '16px' }}>
              {error}
            </div>
          )}

          {/* Notice Box */}
          <div style={{
            backgroundColor: 'var(--bg-muted)',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            padding: '12px 14px',
            fontSize: '11.5px',
            color: 'var(--text-muted)',
            lineHeight: 1.6,
            marginBottom: '18px'
          }}>
            الرابط صالح لمدة ساعة واحدة ويعمل مرة واحدة فقط. إذا لم يصلك شيء، تأكد من البريد الذي كتبته أو تحقق من مجلد الرسائل غير المرغوب فيها.
          </div>

          {/* Bottom Link */}
          <div style={{ fontSize: '12.5px' }}>
            <Link to="/forgot-password" state={{ email }} style={{ color: 'var(--primary-text)', fontWeight: '600' }}>
              تعديل البريد الإلكتروني
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
