import React, { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import Avatar from '../../components/Avatar';
import AvatarCropper from '../../components/AvatarCropper';
import LoadError from '../../components/LoadError';
import Skeleton, { SkeletonGroup } from '../../components/Skeleton';
import OfficePage from '../../components/OfficePage';
import OfficeProfileCard from '../../components/OfficeProfileCard';
import OfficeSealCard from '../../components/OfficeSealCard';
import ProfileInfoForm from './ProfileInfoForm';
import ProfilePasswordForm from './ProfilePasswordForm';
import ProfileReviews from './ProfileReviews';
import ProfileFavorites from './ProfileFavorites';
import { useLoad } from '../../hooks/useLoad';
import { updateSavedUser } from '../../api/client';
import {
  getProfile, uploadAvatar, deleteAvatar, profileErrorMessage, formatProfileDate,
  ROLE_LABEL, MAX_AVATAR_PICK_BYTES,
} from '../../api/profile';
import { card, errorBox } from './profileStyles';

// The logged-in person's profile page. One page for every role:
//   <ProfilePage />          clients: inside the public navbar and footer (route /profile)
//   <ProfilePage portal />   office, engineer, admin: inside their portal layout (/company/account, ...)
// Clients also get «تقييماتي» and «شركاتي المفضلة»; the office gets «بيانات المكتب» (details and seal).
// The tab is in the address (?tab=office), so other pages can link straight to it.

const TABS_FOR = (role) => [
  { key: 'info', label: 'معلوماتي' },
  ...(role === 'Office' ? [{ key: 'office', label: 'بيانات المكتب' }] : []),
  ...(role === 'Client' ? [{ key: 'reviews', label: 'تقييماتي' }, { key: 'favorites', label: 'شركاتي المفضلة' }] : []),
  { key: 'security', label: 'كلمة المرور' },
];

function HeaderSkeleton() {
  return (
    <SkeletonGroup style={{ ...card, display: 'flex', alignItems: 'center', gap: '22px', marginBottom: '20px' }}>
      <Skeleton width={96} height={96} radius="50%" />
      <div style={{ flex: 1 }}>
        <Skeleton width={200} height={22} style={{ marginBottom: '12px' }} />
        <Skeleton width={140} height={14} style={{ marginBottom: '10px' }} />
        <Skeleton width={240} height={12} />
      </div>
    </SkeletonGroup>
  );
}

// The photo, the name and the buttons to change or remove the photo
function ProfileHeader({ profile, onChange }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState(null);   // the file waiting in the crop box

  const apply = (next) => {
    updateSavedUser({ hasAvatar: next.hasAvatar, avatarVersion: Date.now() });   // the navbar photo refreshes
    onChange(next);
  };

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';                       // picking the same file again must work
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png'].includes(file.type)) return setError('يُسمح فقط بصور JPG أو PNG.');
    if (file.size > MAX_AVATAR_PICK_BYTES) return setError('الصورة كبيرة جداً. اختر صورة أقل من 15 ميغابايت.');
    setPicked(file);                            // the crop box opens; the upload happens when the user confirms
  };

  const upload = async (cropped) => {
    setPicked(null);
    setBusy(true);
    try {
      apply(await uploadAvatar(cropped));
    } catch (err) {
      setError(profileErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setError('');
    setBusy(true);
    try {
      apply(await deleteAvatar());
    } catch (err) {
      setError(profileErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const user = { fullName: profile.fullName, nickname: profile.nickname, hasAvatar: profile.hasAvatar, avatarVersion: profile.avatarVersion };
  const shown = profile.nickname || profile.fullName;
  const small = { padding: '7px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 };

  return (
    <div style={{ ...card, display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap', marginBottom: '20px' }}>
      {picked && <AvatarCropper file={picked} onCancel={() => setPicked(null)} onConfirm={upload} />}
      <Avatar user={user} size={96} style={{ fontSize: '38px', border: '3px solid var(--primary-border)' }} />

      <div style={{ flex: 1, minWidth: '220px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>{shown}</h1>
          <span style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-text)', fontSize: '12px', fontWeight: '700', padding: '3px 12px', borderRadius: '12px' }}>
            {ROLE_LABEL[profile.role] ?? profile.role}
          </span>
        </div>
        {profile.nickname && <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{profile.fullName}</div>}
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px', direction: 'ltr', textAlign: 'right' }}>{profile.email}</div>
        <div style={{ fontSize: '12px', color: 'var(--text-faint)', marginTop: '4px' }}>عضو منذ {formatProfileDate(profile.createdAt)}</div>
        {profile.bio && <p style={{ margin: '12px 0 0', fontSize: '14px', color: 'var(--text-sub)', lineHeight: 1.8, maxWidth: '560px' }}>{profile.bio}</p>}

        <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap' }}>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden onChange={pick} aria-label="اختيار صورة شخصية" />
          <button type="button" disabled={busy} onClick={() => fileRef.current?.click()}
            style={{ ...small, border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)' }}>
            {busy ? 'جارٍ الرفع…' : profile.hasAvatar ? 'تغيير الصورة' : 'إضافة صورة'}
          </button>
          {profile.hasAvatar && (
            <button type="button" disabled={busy} onClick={remove}
              style={{ ...small, border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)' }}>
              إزالة الصورة
            </button>
          )}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-faint)', marginTop: '6px' }}>JPG أو PNG. تختار منطقة الصورة بعد اختيارها.</div>
        {error && <div role="alert" style={{ ...errorBox, marginTop: '10px', marginBottom: 0 }}>{error}</div>}
      </div>
    </div>
  );
}

function ProfileBody() {
  const { data: profile, error, loading, reload, setData } = useLoad(getProfile);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'info';
  const setTab = (key) => setParams(key === 'info' ? {} : { tab: key }, { replace: true });

  if (loading) return <><HeaderSkeleton /><SkeletonGroup style={card}><Skeleton width={160} height={18} style={{ marginBottom: '20px' }} /><Skeleton height={40} style={{ marginBottom: '16px' }} /><Skeleton height={40} style={{ marginBottom: '16px' }} /><Skeleton height={90} /></SkeletonGroup></>;
  if (error) return <LoadError message={profileErrorMessage(error)} onRetry={reload} />;

  const tabs = TABS_FOR(profile.role);
  const current = tabs.some((t) => t.key === tab) ? tab : 'info';

  return (
    <>
      <ProfileHeader profile={profile} onChange={(next) => setData((old) => ({ ...old, ...next, avatarVersion: Date.now() }))} />

      <div role="tablist" aria-label="أقسام الملف الشخصي" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {tabs.map((t) => {
          const on = t.key === current;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={on} onClick={() => setTab(t.key)}
              style={{
                padding: '9px 20px', borderRadius: '20px', border: '1px solid', fontSize: '14px', fontWeight: '700', cursor: 'pointer',
                borderColor: on ? '#0d6e75' : 'var(--border-color)', backgroundColor: on ? '#0d6e75' : 'var(--bg-card)', color: on ? '#ffffff' : 'var(--text-sub)',
              }}>
              {t.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel">
        {current === 'info' && <ProfileInfoForm profile={profile} onSaved={(next) => setData((old) => ({ ...old, ...next }))} />}
        {current === 'office' && <><OfficeSealCard /><OfficeProfileCard /></>}
        {current === 'reviews' && <ProfileReviews />}
        {current === 'favorites' && <ProfileFavorites />}
        {current === 'security' && <ProfilePasswordForm />}
      </div>
    </>
  );
}

export default function ProfilePage({ portal = false }) {
  if (portal) {
    return (
      <OfficePage title="حسابي" width="900px">
        <ProfileBody />
      </OfficePage>
    );
  }
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />
      <main style={{ flex: 1, width: '100%', maxWidth: '920px', margin: '0 auto', padding: '40px 24px 56px' }}>
        <ProfileBody />
      </main>
      <Footer />
    </div>
  );
}
