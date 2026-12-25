import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import PasswordChecklist from '../../components/PasswordChecklist';
import { isPasswordValid, PASSWORD_MESSAGE } from '../../api/passwordRules';
import { useFocusWithin } from '../../hooks/useFocusWithin';
import { resetPassword, authErrorMessage } from '../../api/auth';

// The link in the email is {FrontendBaseUrl}/reset-password?token=... and is valid for 1 hour.

// Same rule as the backend (TokenPasswordRequest): 8+ characters, at least one letter and one number

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const pwFocus = useFocusWithin();   // the checklist shows while the user is in a password field
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      await resetPassword(token, password);
      navigate('/login', {
        replace: true,
        state: { notice: 'تم تغيير كلمة المرور. سجّل دخولك بكلمة المرور الجديدة.' }
      });
    } catch (err) {
      // 400 without field errors = the link is invalid, expired or already used
      if (err.status === 400 && !err.errors) navigate('/reset-link-invalid', { replace: true });
      else if (err.status === 400) setError(PASSWORD_MESSAGE);
      else setError(authErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // no token in the URL = broken link
  if (!token) return <Navigate to="/reset-link-invalid" replace />;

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
          {/* Badge */}
          <div style={{ marginBottom: '14px' }}>
            <span style={{
              backgroundColor: 'var(--success-bg)',
              color: 'var(--success-text)',
              fontSize: '11.5px',
              fontWeight: '700',
              padding: '5px 14px',
              borderRadius: '20px',
              display: 'inline-block'
            }}>
              الرابط صالح لمدة ساعة واحدة
            </span>
          </div>

          {/* Heading */}
          <h1 style={{
            fontSize: '22px',
            fontWeight: '800',
            color: 'var(--text-main)',
            marginBottom: '6px'
          }}>
            إعادة تعيين كلمة المرور
          </h1>

          {/* Subtitle */}
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '13px',
            marginBottom: '22px'
          }}>
            اختر كلمة مرور جديدة لحسابك في تفقّد وبعدها سجل دخولك بها.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ textAlign: 'right' }}>
            <div {...pwFocus.bind}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--text-main)',
                marginBottom: '6px'
              }}>
                كلمة المرور الجديدة
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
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

            <div style={{ marginBottom: '6px' }}>
              <label style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--text-main)',
                marginBottom: '6px'
              }}>
                تأكيد كلمة المرور
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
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
            </div>

            {/* the rules, live while typing */}
            <PasswordChecklist password={password} confirm={confirmPassword} visible={pwFocus.focused} />

            {error && (
              <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px', lineHeight: 1.6, marginBottom: '12px' }}>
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
            textAlign: 'center',
            marginTop: '16px',
            lineHeight: 1.6
          }}>
            الرابط منتهي أو ما اشتغل؟{' '}
            <Link to="/forgot-password" style={{ color: 'var(--primary-text)', fontWeight: '600' }}>
              اطلب رابط جديد من صفحة "نسيت كلمة المرور"
            </Link>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
