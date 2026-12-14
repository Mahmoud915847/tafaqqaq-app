import { api } from './client';

// ---------- reviews API ----------

// POST /client/bookings/{id}/review (Client only, one review per completed booking, final)
// body: { rating: 1-5, comment?: string (<= 1000), nameDisplay: 'FirstName' | 'FullName' | 'Anonymous' }
// 201 -> { id, bookingId, rating, comment, reviewerName (null = anonymous), createdAt }
export function createReview(bookingId, body) {
  return api(`/client/bookings/${encodeURIComponent(bookingId)}/review`, { method: 'POST', body });
}

export const COMMENT_MAX = 1000;

export const NAME_DISPLAYS = [
  { key: 'FirstName', label: 'اسمي الأول فقط' },
  { key: 'FullName', label: 'اسمي الكامل' },
  { key: 'Anonymous', label: 'بدون اسم (مجهول)' },
];

// Arabic message for every error POST /client/bookings/{id}/review can return
export function reviewErrorMessage(err) {
  switch (err?.code) {
    case 'NOT_COMPLETED': return 'يمكنك تقييم الشركة بعد اكتمال الفحص فقط.';
    case 'ALREADY_REVIEWED': return 'سبق أن قيّمت هذا الحجز، ولا يمكن تعديل التقييم.';
    case 'REVIEW_BUSY': return 'يجري حفظ تقييمك الآن. حاول مرة أخرى بعد لحظات.';
    case 'INVALID_NAME_DISPLAY': return 'اختر طريقة عرض الاسم من القائمة.';
    default: break;
  }
  if (err?.status === 0) return err.message;
  if (err?.status === 403) return 'هذه الصفحة للعملاء فقط.';
  if (err?.status === 404) return 'هذا الحجز غير موجود.';
  if (err?.status === 400) return `اختر تقييماً من 1 إلى 5 نجوم (التعليق حتى ${COMMENT_MAX} حرف).`;
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'تعذّر حفظ التقييم. حاول مرة أخرى.';
}

// GET /offices/{id}/reviews?page=&pageSize=  (public, Active offices only, newest first)
// -> { total, page, pageSize, items: [{ id, rating, comment (null = none or hidden), reviewerName (null = anonymous),
//      createdAt }], ratingAvg, ratingCount }
export function getOfficeReviews(officeId, { page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ page, pageSize });
  return api(`/offices/${encodeURIComponent(officeId)}/reviews?${params}`);
}

// Arabic message for the reviews lists
export function reviewsLoadErrorMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 404) return 'تعذّر العثور على آراء هذه الشركة.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'تعذّر تحميل الآراء. حاول مرة أخرى.';
}

// GET /office/reviews?page=&pageSize=  (Office only: the logged-in office's own reviews, same shape as the public list;
// no booking id and no client id, so anonymous clients can't be traced)
export function getMyOfficeReviews({ page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ page, pageSize });
  return api(`/office/reviews?${params}`);
}

// ---------- admin ----------

// GET /admin/reviews?officeId=&hasComment=&page=&pageSize=  (Admin only, newest first)
// -> { total, page, pageSize, items: [{ id, bookingId, officeId, officeName, clientEmail, rating,
//      comment (null = none or hidden), reviewerName (null = anonymous), createdAt }] }
export function listAdminReviews({ officeId = '', hasComment = '', page = 1, pageSize = 20 } = {}) {
  const params = new URLSearchParams({ page, pageSize });
  if (officeId) params.set('officeId', officeId);
  if (hasComment !== '') params.set('hasComment', hasComment);
  return api(`/admin/reviews?${params}`);
}

export const HIDE_REASON_MIN = 5;     // same limits as the backend (HideReviewCommentRequest)
export const HIDE_REASON_MAX = 500;

// POST /admin/reviews/{id}/hide-comment { reason: 5-500 characters }
// -> { id, officeId, rating, commentHidden: true, clientEmailSent, officeEmailSent, message }
// The stars stay. The reason goes to the audit log and by email to the client and the office.
export function hideReviewComment(id, reason) {
  return api(`/admin/reviews/${encodeURIComponent(id)}/hide-comment`, { method: 'POST', body: { reason } });
}

// Arabic message for the admin reviews calls
export function adminReviewsErrorMessage(err) {
  if (err?.code === 'NO_COMMENT') return 'هذا التقييم لا يحتوي تعليقاً (فارغ أو مخفي سابقاً). حدّثنا القائمة.';
  if (err?.status === 0) return err.message;
  if (err?.status === 400) return `اكتب سبب الإخفاء (من ${HIDE_REASON_MIN} إلى ${HIDE_REASON_MAX} حرف).`;
  if (err?.status === 403) return 'هذه الصفحة للأدمن فقط.';
  if (err?.status === 404) return 'هذا التقييم غير موجود. حدّثنا القائمة.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}
