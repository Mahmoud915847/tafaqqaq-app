import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { updateProfile, profileErrorMessage, NAME_MAX, NICKNAME_MAX, PHONE_MAX, BIO_MAX } from '../../api/profile';
import { updateSavedUser } from '../../api/client';
import { card, labelStyle, inputStyle, hintStyle, primaryButton, errorBox, successBox } from './profileStyles';

// Name, nickname, phone and «about me». The email is shown but can't be changed here.
// props: profile (from GET /profile), onSaved(newProfile)
export default function ProfileInfoForm({ profile, onSaved }) {
  const [values, setValues] = useState({
    fullName: profile.fullName,
    nickname: profile.nickname ?? '',
    phone: profile.phone ?? '',
    bio: profile.bio ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const change = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setSaved(false);
    setError('');
  };

  const dirty =
    values.fullName.trim() !== profile.fullName ||
    values.nickname.trim() !== (profile.nickname ?? '') ||
    values.phone.trim() !== (profile.phone ?? '') ||
    values.bio.trim() !== (profile.bio ?? '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    if (values.fullName.trim().length < 2) {
      setError('اكتب اسمك الكامل (حرفان على الأقل).');
      return;
    }
    if (values.phone.trim() && !/^[0-9+\-\s()]{7,30}$/.test(values.phone.trim())) {
      setError('رقم الهاتف غير صالح. استخدم الأرقام فقط.');
      return;
    }
    setSaving(true);
    try {
      const next = await updateProfile({
        fullName: values.fullName.trim(),
        nickname: values.nickname.trim(),
        phone: values.phone.trim(),
        bio: values.bio.trim(),
      });
      updateSavedUser({ fullName: next.fullName, nickname: next.nickname });   // the navbar shows the new name at once
      onSaved(next);
      setValues({ fullName: next.fullName, nickname: next.nickname ?? '', phone: next.phone ?? '', bio: next.bio ?? '' });
      setSaved(true);
    } catch (err) {
      setError(profileErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={card} noValidate>
      <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 20px' }}>معلوماتي</h2>

      {error && <div role="alert" style={errorBox}>{error}</div>}
      {saved && <div role="status" style={successBox}>تم حفظ التغييرات.</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px', marginBottom: '18px' }}>
        <div>
          <label htmlFor="pf-name" style={labelStyle}>الاسم الكامل</label>
          <input id="pf-name" style={inputStyle} value={values.fullName} onChange={change('fullName')} maxLength={NAME_MAX} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="pf-nick" style={labelStyle}>اللقب (اختياري)</label>
          <input id="pf-nick" style={inputStyle} value={values.nickname} onChange={change('nickname')} maxLength={NICKNAME_MAX} autoComplete="nickname" />
          <div style={hintStyle}>يظهر في الشريط العلوي بدل اسمك الكامل.</div>
        </div>
        <div>
          <label htmlFor="pf-email" style={labelStyle}>البريد الإلكتروني</label>
          <input id="pf-email" style={{ ...inputStyle, backgroundColor: 'var(--bg-muted)', color: 'var(--text-muted)', direction: 'ltr', textAlign: 'right' }} value={profile.email} readOnly />
          <div style={hintStyle}>لا يمكن تغيير البريد الإلكتروني.</div>
        </div>
        <div>
          <label htmlFor="pf-phone" style={labelStyle}>رقم الهاتف (اختياري)</label>
          <input id="pf-phone" style={{ ...inputStyle, direction: 'ltr', textAlign: 'right' }} value={values.phone} onChange={change('phone')} maxLength={PHONE_MAX} inputMode="tel" autoComplete="tel" />
        </div>
      </div>

      <div style={{ marginBottom: '22px' }}>
        <label htmlFor="pf-bio" style={labelStyle}>نبذة عني (اختياري)</label>
        <textarea id="pf-bio" rows={4} style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.7 }}
          value={values.bio} onChange={change('bio')} maxLength={BIO_MAX} placeholder="اكتب بضعة أسطر عن نفسك…" />
        <div style={{ ...hintStyle, textAlign: 'left' }}>{values.bio.length} / {BIO_MAX}</div>
      </div>

      {profile.role === 'Office' && (
        <div style={{ ...hintStyle, marginBottom: '18px' }}>
          بيانات المكتب العامة (الاسم والوصف والشعار) تُعدَّل من <Link to="/company/account?tab=office" style={{ color: 'var(--primary-text)', fontWeight: '700' }}>بيانات المكتب</Link>.
        </div>
      )}

      <button type="submit" disabled={saving || !dirty} style={primaryButton(saving || !dirty)}>
        {saving ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}
      </button>
    </form>
  );
}
