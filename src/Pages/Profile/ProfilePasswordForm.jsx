import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { getUser } from '../../api/client';
import PasswordInput from '../../components/PasswordInput';
import PasswordChecklist from '../../components/PasswordChecklist';
import { useFocusWithin } from '../../hooks/useFocusWithin';
import { isPasswordValid, PASSWORD_MESSAGE } from '../../api/passwordRules';
import { changePassword, profileErrorMessage } from '../../api/profile';
import { card, labelStyle, inputStyle, primaryButton, errorBox, successBox } from './profileStyles';

// Change the password: the current one, then the new one with the same live checklist as the register page.
export default function ProfilePasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const pwFocus = useFocusWithin();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setDone(false);
    if (!current) return setError('اكتب كلمة المرور الحالية.');
    if (!isPasswordValid(next)) return setError(PASSWORD_MESSAGE);
    if (next !== confirm) return setError('كلمتا المرور الجديدتان غير متطابقتين.');

    setSaving(true);
    try {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setDone(true);
    } catch (err) {
      setError(profileErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const clear = (setter) => (e) => { setter(e.target.value); setDone(false); setError(''); };

  return (
    <form onSubmit={handleSubmit} style={{ ...card, maxWidth: '520px' }} noValidate>
      <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 20px' }}>تغيير كلمة المرور</h2>

      {error && <div role="alert" style={errorBox}>{error}</div>}
      {done && <div role="status" style={successBox}>تم تغيير كلمة المرور.</div>}

      <div style={{ marginBottom: '16px' }}>
        <label htmlFor="pw-current" style={labelStyle}>كلمة المرور الحالية</label>
        <PasswordInput id="pw-current" style={inputStyle} value={current} onChange={clear(setCurrent)} autoComplete="current-password" />
        <Link to="/forgot-password" state={{ email: getUser()?.email }}
          style={{ display: 'inline-block', marginTop: '8px', fontSize: '13px', fontWeight: '700', color: 'var(--primary-text)' }}>
          نسيت كلمة المرور؟
        </Link>
      </div>

      <div {...pwFocus.bind}>
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="pw-new" style={labelStyle}>كلمة المرور الجديدة</label>
          <PasswordInput id="pw-new" style={inputStyle} value={next} onChange={clear(setNext)} autoComplete="new-password" />
        </div>
        <div style={{ marginBottom: '4px' }}>
          <label htmlFor="pw-confirm" style={labelStyle}>تأكيد كلمة المرور الجديدة</label>
          <PasswordInput id="pw-confirm" style={inputStyle} value={confirm} onChange={clear(setConfirm)} autoComplete="new-password" />
        </div>
      </div>
      <PasswordChecklist password={next} confirm={confirm} visible={pwFocus.focused} />

      <button type="submit" disabled={saving} style={{ ...primaryButton(saving), marginTop: '20px' }}>
        {saving ? 'جارٍ الحفظ…' : 'تغيير كلمة المرور'}
      </button>
    </form>
  );
}
