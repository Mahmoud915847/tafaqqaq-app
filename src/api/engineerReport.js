import { api } from './client';
import { BOOKING_CHANGED_MESSAGE } from './bookings';

// ---------- the engineer's report (Engineer role only) ----------
// Section ids come from GET …/report (they are different in every database): never hard-code them.

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;   // same limit as the API
export const MAX_PHOTOS_PER_SECTION = 6;
export const MAX_NOTES = 2000;
export const MAX_SUMMARY = 4000;

// rating as the API names it -> Arabic label and colours
export const RATINGS = [
  { key: 'Ok', label: 'سليم', color: '#10b981' },
  { key: 'NeedsMaintenance', label: 'يحتاج صيانة', color: '#f59e0b' },
  { key: 'Bad', label: 'حالة سيئة', color: '#ef4444' },
];

const reportPath = (bookingId) => `/engineer/inspections/${encodeURIComponent(bookingId)}/report`;

// GET /engineer/inspections/{id} -> { id, status, tab, scheduledDate, isToday, canStart, officeName,
//   client: { fullName, phone }, property: {...}, report: { status, reportNo, overallScore } | null }
export function getInspection(bookingId) {
  return api(`/engineer/inspections/${encodeURIComponent(bookingId)}`);
}

// GET …/report -> { id, bookingId, reportNo, status: 'Draft' | 'Issued', summary, score, isComplete, missing: [...],
//   sections: [{ sectionTypeId, nameAr, weight, sortOrder, rating: null | 'Ok' | 'NeedsMaintenance' | 'Bad', notes,
//   photos: [{ id, url, caption, sortOrder }] }] }
export function getReport(bookingId) {
  return api(reportPath(bookingId));
}

// POST …/report: starts the draft (calling it again returns the same draft)
export function createReport(bookingId) {
  return api(reportPath(bookingId), { method: 'POST' });
}

// The report of an inspection: the draft, started if it does not exist yet
export function openReport(bookingId) {
  return getReport(bookingId).catch((err) => {
    if (err?.code === 'REPORT_NOT_STARTED') return createReport(bookingId);
    throw err;
  });
}

// PUT …/report { summary?, sections?: [{ sectionTypeId, rating, notes }] } -> the report
export function saveReport(bookingId, body) {
  return api(reportPath(bookingId), { method: 'PUT', body });
}

// POST …/report/sections/{sectionTypeId}/photos (multipart: file, caption?) -> { id, url, caption, sortOrder }
export function uploadPhoto(bookingId, sectionTypeId, file) {
  const form = new FormData();
  form.append('file', file);
  return api(`${reportPath(bookingId)}/sections/${encodeURIComponent(sectionTypeId)}/photos`, { method: 'POST', form });
}

// DELETE …/report/photos/{photoId}
export function deletePhoto(bookingId, photoId) {
  return api(`${reportPath(bookingId)}/photos/${encodeURIComponent(photoId)}`, { method: 'DELETE' });
}

// POST …/report/issue -> the issued report (the booking becomes Completed; this cannot be undone)
export function issueReport(bookingId) {
  return api(`${reportPath(bookingId)}/issue`, { method: 'POST' });
}

// One entry of the report's `missing` list, in Arabic: a section name, "NOTES:<name>" or "SUMMARY"
export function missingLabel(item) {
  if (item === 'SUMMARY') return 'اكتب الملخص العام';
  if (item.startsWith('NOTES:')) return `اكتب ملاحظة لبند «${item.slice(6)}»`;
  return `قيّم بند «${item}»`;
}

// Arabic message for every call of the report screen. After a 409 the page reloads the report.
export function reportErrorMessage(err) {
  switch (err?.code) {
    case 'REPORT_ISSUED': return 'صدر هذا التقرير ولا يمكن تعديله.';
    case 'NOT_IN_PROGRESS': return 'ابدأ الفحص أولاً من صفحة فحوصاتي، ثم اكتب التقرير.';
    case 'REPORT_NOT_STARTED': return 'لم يبدأ التقرير بعد. أعد تحميل الصفحة.';
    case 'REPORT_INCOMPLETE': return 'التقرير غير مكتمل بعد. أكمل البنود الناقصة ثم أصدره.';
    case 'UNKNOWN_SECTION': return 'هذا البند غير موجود. أعد تحميل الصفحة.';
    case 'DUPLICATE_SECTION': return 'تكرّر أحد البنود. أعد تحميل الصفحة.';
    case 'INVALID_RATING': return 'التقييم غير صالح. اختر سليم أو يحتاج صيانة أو حالة سيئة.';
    case 'SECTION_NOT_SAVED': return 'قيّم هذا البند أولاً ثم أضف الصور.';
    case 'TOO_MANY_PHOTOS': return `يمكن إضافة ${MAX_PHOTOS_PER_SECTION} صور كحد أقصى لكل بند.`;
    case 'EMPTY_FILE': return 'الملف فارغ. اختر صورة أخرى.';
    case 'FILE_TOO_LARGE': return 'حجم الصورة أكبر من 5 ميغابايت.';
    case 'NOT_AN_IMAGE': return 'يُسمح بصور JPG أو PNG فقط.';
    case 'ENGINEER_INACTIVE': return 'حسابك كمهندس غير فعّال حالياً. تواصل مع مكتبك.';
    default: break;
  }
  if (err?.status === 0) return err.message;
  if (err?.status === 413) return 'حجم الصورة أكبر من 5 ميغابايت.';
  if (err?.status === 409) return BOOKING_CHANGED_MESSAGE;
  if (err?.status === 404) return 'هذا الفحص غير موجود، أو ليس مسنداً لك.';
  if (err?.status === 403) return 'هذه الصفحة للمهندسين فقط.';
  if (err?.status === 400) return `تأكد من البيانات: الملاحظات حتى ${MAX_NOTES} حرف والملخص حتى ${MAX_SUMMARY} حرف.`;
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'تعذّر تنفيذ العملية. حاول مرة أخرى.';
}
