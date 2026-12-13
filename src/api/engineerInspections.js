import { api } from './client';
import { formatBookingDate, BOOKING_CHANGED_MESSAGE } from './bookings';

// ---------- engineer inspections (Engineer role only) ----------

export const ENGINEER_TABS = [
  { key: 'upcoming', label: 'قادمة' },
  { key: 'in-progress', label: 'بانتظار التقرير' },
  { key: 'completed', label: 'مكتملة' },
];

// GET /engineer/inspections?tab=&page=&pageSize=
// -> { total, page, pageSize, counts: { all, upcoming, 'in-progress', completed }, items: [{ id, status, tab,
//      scheduledDate, isToday, canStart, clientName, clientPhone, propertyType, areaM2, address, lat, lng, locationUrl,
//      reportStatus: null | 'Draft' | 'Issued' }] }
export function listInspections({ tab = 'all', page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ tab, page, pageSize });
  return api(`/engineer/inspections?${params}`);
}

// POST /engineer/inspections/{id}/start -> { id, status: 'InProgress', emailSent, message }
export function startInspection(id) {
  return api(`/engineer/inspections/${encodeURIComponent(id)}/start`, { method: 'POST' });
}

function commonMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.code === 'ENGINEER_INACTIVE') return 'حسابك كمهندس غير فعّال حالياً. تواصل مع مكتبك.';
  if (err?.status === 403) return 'هذه الصفحة للمهندسين فقط.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return null;
}

// Arabic message for the list
export function inspectionsLoadErrorMessage(err) {
  if (err?.code === 'UNKNOWN_TAB') return 'هذا التصنيف غير موجود. حدّث الصفحة.';
  return commonMessage(err) ?? 'تعذّر تحميل فحوصاتك. حاول مرة أخرى.';
}

// Arabic message for start. `item` is the inspection card (its date is used for TOO_EARLY).
export function startErrorMessage(err, item) {
  switch (err?.code) {
    case 'NOT_READY_TO_START': return 'لا يمكن بدء هذا الفحص الآن، ربما بدأ مسبقاً. حدّثنا القائمة.';
    case 'TOO_EARLY': return `موعد هذا الفحص ${item ? formatBookingDate(item.scheduledDate) : 'لاحق'}، ولا يمكن بدؤه قبل يومه.`;
    default: break;
  }
  if (err?.status === 409) return BOOKING_CHANGED_MESSAGE;
  if (err?.status === 404) return 'هذا الفحص غير موجود.';
  return commonMessage(err) ?? 'تعذّر بدء الفحص. حاول مرة أخرى.';
}
