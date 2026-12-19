import { api, getToken, getUser, updateSavedUser } from './client';

// The logged-in person's own profile (every role), their favourite offices and their ratings (clients).

// The profile photo needs the login token: show it with <Avatar> or <AuthImage src={AVATAR_PATH} />
export const AVATAR_PATH = '/api/profile/avatar';

export const ROLE_LABEL = { Client: 'عميل', Office: 'حساب مكتب', Engineer: 'مهندس', Admin: 'أدمن' };

// Where each role's profile page lives (the page is the same, only the frame around it differs)
export function profilePath(role) {
  switch (role) {
    case 'Office': return '/company/account';
    case 'Engineer': return '/engineer/account';
    case 'Admin': return '/admin/account';
    default: return '/profile';
  }
}

export const MAX_AVATAR_PICK_BYTES = 15 * 1024 * 1024;   // the picture the user picks; the saved one is cropped to 512 x 512
export const NAME_MAX = 150;
export const NICKNAME_MAX = 50;
export const PHONE_MAX = 30;
export const BIO_MAX = 500;

// GET /profile -> { id, role, email, fullName, nickname, phone, bio, hasAvatar, createdAt }
export const getProfile = () => api('/profile');

// PUT /profile { fullName, nickname, phone, bio } -> the saved profile
export const updateProfile = (values) => api('/profile', { method: 'PUT', body: values });

// POST /profile/change-password -> 204. 400 WRONG_PASSWORD / SAME_PASSWORD
export const changePassword = (currentPassword, newPassword) =>
  api('/profile/change-password', { method: 'POST', body: { currentPassword, newPassword } });

// PUT /profile/avatar (form-data "file": JPG or PNG up to 2 MB) -> the saved profile
export function uploadAvatar(file) {
  const form = new FormData();
  form.append('file', file);
  return api('/profile/avatar', { method: 'PUT', form });
}

// DELETE /profile/avatar -> the saved profile
export const deleteAvatar = () => api('/profile/avatar', { method: 'DELETE' });

// GET /client/favorites -> [{ id, name, city, logoUrl, ratingAvg, ratingCount, isAvailable, addedAt }]
export const listFavorites = () => api('/client/favorites');
export const addFavorite = (officeId) => api(`/client/favorites/${officeId}`, { method: 'PUT' });
export const removeFavorite = (officeId) => api(`/client/favorites/${officeId}`, { method: 'DELETE' });

// GET /client/reviews -> [{ id, bookingId, officeId, officeName, rating, comment, createdAt }]
export const listMyReviews = () => api('/client/reviews');

// Brings the saved login in line with the server (name, nickname, photo), for example after the user changed
// them on another device or logged in before the profile existed. Only changes the saved user when something differs.
export async function syncSavedUser() {
  if (!getToken()) return;
  const me = await api('/auth/me');
  const saved = getUser();
  if (!saved) return;
  const next = { fullName: me.fullName, nickname: me.nickname ?? null, hasAvatar: !!me.hasAvatar };
  if (next.fullName !== saved.fullName || next.nickname !== (saved.nickname ?? null) || next.hasAvatar !== !!saved.hasAvatar) {
    updateSavedUser(next);
  }
}

// A date from the API (UTC, no Z) in the Jordan calendar, for example «19 ديسمبر 2026»
export function formatProfileDate(iso) {
  if (!iso) return '';
  const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
  return new Intl.DateTimeFormat('ar-JO-u-nu-latn', { dateStyle: 'medium', timeZone: 'Asia/Amman' }).format(date);
}

// One Arabic message for the errors the profile calls can return
export function profileErrorMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  switch (err?.code) {
    case 'WRONG_PASSWORD': return 'كلمة المرور الحالية غير صحيحة.';
    case 'SAME_PASSWORD': return 'كلمة المرور الجديدة هي نفسها الحالية. اختر كلمة مختلفة.';
    case 'NAME_TOO_SHORT': return 'الاسم قصير جداً.';
    case 'EMPTY_FILE': return 'الملف فارغ.';
    case 'FILE_TOO_LARGE': return 'الصورة أكبر من 2 ميغابايت.';
    case 'NOT_AN_IMAGE': return 'يُسمح فقط بصور JPG أو PNG.';
    case 'TOO_MANY_FAVORITES': return 'وصلت إلى الحد الأقصى للمفضلة (100 شركة).';
    default: break;
  }
  if (err?.status === 401) return 'انتهت الجلسة. سجّل الدخول من جديد.';
  if (err?.status === 400) return 'تحقق من البيانات المدخلة ثم حاول مرة أخرى.';
  if (err?.status === 404) return 'تعذّر العثور على العنصر المطلوب.';
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
