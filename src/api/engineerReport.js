import { api } from './client';
import { BOOKING_CHANGED_MESSAGE } from './bookings';

// ---------- the engineer's report (Engineer role only) ----------
// Section ids come from GET …/report (they are different in every database): never hard-code them.

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;   // same limit as the API
export const MAX_PHOTOS_PER_ITEM = 3;
export const MAX_ITEM_NAME = 150;
export const MAX_NOTES = 2000;
export const MAX_SUMMARY = 4000;
export const MAX_REPAIR_COST = 1000000;   // dinars, same limit as the API

// rating as the API names it -> Arabic label and colours
export const RATINGS = [
  { key: 'Ok', label: 'سليم', color: '#10b981' },
  { key: 'NeedsMaintenance', label: 'يحتاج صيانة', color: '#f59e0b' },
  { key: 'Bad', label: 'حالة سيئة', color: '#ef4444' },
  { key: 'NotApplicable', label: 'غير موجود', color: '#64748b' },   // the property has nothing of this kind
];

const reportPath = (bookingId) => `/engineer/inspections/${encodeURIComponent(bookingId)}/report`;

// the key of an item inside its section (checklist items exist before anything is saved)
export const itemKey = (item) => (item.isCustom ? `i:${item.id}` : `t:${item.itemTypeId}`);

// GET /engineer/inspections/{id} -> { id, status, tab, scheduledDate, isToday, canStart, officeName,
//   client: { fullName, phone }, property: {...}, report: { status, reportNo, overallScore } | null }
export function getInspection(bookingId) {
  return api(`/engineer/inspections/${encodeURIComponent(bookingId)}`);
}

// GET …/report -> { id, bookingId, reportNo, status: 'Draft' | 'Issued', summary, score, isComplete, missing: [...],
//   sections: [{ sectionTypeId, nameAr, weight, sortOrder, rating, notes, photos: [{ id, url, caption, sortOrder }],
//   items: [{ id: null | guid, itemTypeId: null | guid, nameAr, isCustom, rating, notes, photos }] }] }
// `photos` of a section holds every photo, the items' photos too. A section with items takes its rating from them.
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

// PUT …/report { summary?, sections?: [{ sectionTypeId, rating?, notes }] } -> the report
// (a section with saved items refuses `rating`: send only its notes)
export function saveReport(bookingId, body) {
  return api(reportPath(bookingId), { method: 'PUT', body });
}

// PUT …/report/sections/{sectionTypeId}/items { itemTypeId? | itemId?, name?, rating, notes } -> the report.
// Neither id + a name adds an extra problem. rating and notes replace what was saved.
export function saveReportItem(bookingId, sectionTypeId, body) {
  return api(`${reportPath(bookingId)}/sections/${encodeURIComponent(sectionTypeId)}/items`, { method: 'PUT', body });
}

// PUT …/report/sections/{sectionTypeId}/repair-cost { min, max } -> the report
// The engineer's rough repair cost of a section that has a problem, in whole dinars (1 to MAX_REPAIR_COST, min not above max).
// { min: null, max: null } removes it. It also goes away by itself when the section has no problem any more.
export function saveRepairCost(bookingId, sectionTypeId, body) {
  return api(`${reportPath(bookingId)}/sections/${encodeURIComponent(sectionTypeId)}/repair-cost`, { method: 'PUT', body });
}

// DELETE …/report/items/{itemId}: an extra problem and its photos -> the report
export function deleteReportItem(bookingId, itemId) {
  return api(`${reportPath(bookingId)}/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
}

// POST …/report/sections/{sectionTypeId}/photos (multipart: file, itemId) -> { id, url, caption, sortOrder }
export function uploadPhoto(bookingId, sectionTypeId, itemId, file) {
  const form = new FormData();
  form.append('file', file);
  form.append('itemId', itemId);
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

// The report's `missing` list as Arabic lines. Entries: a section name, "NOTES:<section>", "ITEM:<section>/<item>",
// "ITEM_NOTES:<section>/<item>", "NOTHING_APPLICABLE", "SUMMARY". Unrated items are counted per section.
export function missingLines(missing) {
  const unrated = new Map();   // section -> names of its unrated items
  const split = (text) => [text.slice(0, text.indexOf('/')), text.slice(text.indexOf('/') + 1)];
  missing.filter((m) => m.startsWith('ITEM:')).forEach((m) => {
    const [section, item] = split(m.slice(5));
    unrated.set(section, [...(unrated.get(section) ?? []), item]);
  });

  const lines = [...unrated].map(([section, items]) => (
    items.length === 1 ? `قيّم «${items[0]}» في «${section}»` : `«${section}»: عناصر دون تقييم (${items.length})`
  ));
  missing.forEach((m) => {
    if (m.startsWith('ITEM:')) return;
    if (m === 'SUMMARY') lines.push('اكتب الملخص العام');
    else if (m === 'NOTHING_APPLICABLE') lines.push('كل العناصر «غير موجود»: قيّم عنصراً واحداً على الأقل');
    else if (m.startsWith('ITEM_NOTES:')) {
      const [section, item] = split(m.slice(11));
      lines.push(`اكتب ملاحظة لـ«${item}» في «${section}»`);
    } else if (m.startsWith('NOTES:')) lines.push(`اكتب ملاحظة لبند «${m.slice(6)}»`);
    else lines.push(`قيّم عناصر «${m}»`);
  });
  return lines;
}

// Arabic message for every call of the report screen. After a 409 the page reloads the report.
export function reportErrorMessage(err) {
  switch (err?.code) {
    case 'REPORT_ISSUED': return 'صدر هذا التقرير ولا يمكن تعديله.';
    case 'NOT_IN_PROGRESS': return 'ابدأ الفحص أولاً من صفحة فحوصاتي، ثم اكتب التقرير.';
    case 'REPORT_NOT_STARTED': return 'لم يبدأ التقرير بعد. أعد تحميل الصفحة.';
    case 'REPORT_INCOMPLETE': return 'التقرير غير مكتمل بعد. أكمل البنود الناقصة ثم أصدره.';
    case 'OFFICE_SEAL_MISSING': return 'لا يوجد ختم للمكتب. تواصل مع المكتب ليرفعه، ثم أصدر التقرير.';
    case 'UNKNOWN_SECTION': return 'هذا البند غير موجود. أعد تحميل الصفحة.';
    case 'DUPLICATE_SECTION': return 'تكرّر أحد البنود. أعد تحميل الصفحة.';
    case 'INVALID_RATING': return 'التقييم غير صالح. أعد تحميل الصفحة.';
    case 'UNKNOWN_ITEM': return 'هذا العنصر لم يعد موجوداً. أعد تحميل الصفحة.';
    case 'NAME_REQUIRED': return 'اكتب اسم المشكلة.';
    case 'DUPLICATE_ITEM': return 'هذه المشكلة مضافة في هذا البند من قبل.';
    case 'TOO_MANY_ITEMS': return 'وصلت للحد الأقصى من المشاكل الإضافية في هذا البند (10).';
    case 'SECTION_HAS_ITEMS': return 'تقييم هذا البند يُحسب من عناصره. أعد تحميل الصفحة.';
    case 'SECTION_NOT_SAVED': return 'قيّم هذا البند أولاً ثم أضف الصور.';
    case 'INVALID_COST': return 'اكتب الحدّ الأدنى والحدّ الأعلى لتكلفة الإصلاح (أرقام صحيحة من 1 إلى 1,000,000 دينار) على ألا يزيد الأدنى على الأعلى، أو اترك الحقلين فارغين.';
    case 'SECTION_HAS_NO_PROBLEM': return 'تكلفة الإصلاح للبنود التي فيها مشكلة فقط. أعد تحميل الصفحة.';
    case 'TOO_MANY_PHOTOS': return `يمكن إضافة ${MAX_PHOTOS_PER_ITEM} صور كحد أقصى لكل عنصر.`;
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
