import { api } from './client';
import { BOOKING_CHANGED_MESSAGE, isTimedOut } from './bookings';

// ---------- office orders (Office role only) ----------

// The office's tabs, in the order of the screen (the keys are the API's)
export const OFFICE_TABS = [
  { key: 'new', label: 'جديدة' },
  { key: 'awaiting-client', label: 'بانتظار العميل' },
  { key: 'upcoming', label: 'قادمة' },
  { key: 'in-progress', label: 'قيد التنفيذ' },
  { key: 'completed', label: 'مكتملة' },
  { key: 'closed', label: 'مغلقة' },
];

// GET /office/orders?tab=&date=yyyy-MM-dd&page=&pageSize=
// -> { total, page, pageSize, counts: { all, new, 'awaiting-client', ... }, items: [{ id, status, tab, isExpired,
//      needsDecision, scheduledDate, createdAt, initialPrice, finalPrice, clientName, propertyType, areaM2, address,
//      engineerName }] }
export function listOrders({ tab = 'all', date = '', page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ tab, page, pageSize });
  if (date) params.set('date', date);
  return api(`/office/orders?${params}`);
}

// GET /office/orders/{id} -> { id, status, tab, isExpired, needsDecision, scheduledDate, createdAt, initialPrice,
//   finalPrice, priceReason, rejectionReason, client: { fullName, phone }, property: {...},
//   engineer: { id, fullName, specialty, yearsExperience } | null, payment, report: { reportNo, status, overallScore,
//   issuedAt } | null, history: [{ fromStatus, toStatus, changedBy, changedAt, note }] }
export function getOrder(id) {
  return api(`/office/orders/${encodeURIComponent(id)}`);
}

// GET /office/orders/{id}/available-engineers -> { date, items: [{ id, fullName, specialty, yearsExperience,
//   maxDailyInspections, assignedThatDay, remaining, isAvailable }] }  (isAvailable = false: his day is full)
export function getAvailableEngineers(id) {
  return api(`/office/orders/${encodeURIComponent(id)}/available-engineers`);
}

// POST /office/orders/{id}/accept { engineerId, finalPrice, priceReason? } -> { id, status, engineerName, finalPrice, emailSent }
export function acceptOrder(id, body) {
  return api(`/office/orders/${encodeURIComponent(id)}/accept`, { method: 'POST', body });
}

// GET /office/orders/rejection-reasons -> [{ code, textAr, allowsRebook }]
export function getRejectionReasons() {
  return api('/office/orders/rejection-reasons');
}

// POST /office/orders/{id}/reject { code } -> { id, status, emailSent }
// code: DateUnavailable | ScheduleConflict | NoEngineerAvailable | Other (the client sees a fixed text)
export function rejectOrder(id, code) {
  return api(`/office/orders/${encodeURIComponent(id)}/reject`, { method: 'POST', body: { code } });
}

// GET /office/orders/cancel-reasons -> [{ code, textAr }]  (EngineerUnavailable | OfficeEmergency | Other)
export function getCancelReasons() {
  return api('/office/orders/cancel-reasons');
}

// POST /office/orders/{id}/cancel { code } -> { id, status: 'Cancelled', refund: { percent: 100, amount } | null }
// Allowed while the order is PriceProposed, PriceApproved or Paid (canCancel); a paid order is refunded in full.
export function cancelOrder(id, code) {
  return api(`/office/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: { code } });
}

// "باقي له X فحوصات" for the engineer list when accepting an order
export function remainingText(remaining) {
  if (remaining === 1) return 'باقي له فحص واحد';
  if (remaining === 2) return 'باقي له فحصان';
  return `باقي له ${remaining} فحوصات`;
}

// Arabic label + colours of an order for the office
export function officeStatusBadge(order) {
  const { status, isExpired } = order;
  const grey = { bg: 'var(--bg-muted)', color: 'var(--text-sub)' };
  const amber = { bg: 'var(--warning-bg)', color: 'var(--warning-text)' };
  const blue = { bg: 'var(--primary-light)', color: 'var(--primary-text)' };
  const green = { bg: 'var(--success-bg)', color: 'var(--success-text)' };
  const red = { bg: 'var(--danger-bg)', color: 'var(--danger-text)' };
  if (isExpired) return { text: 'منتهي', ...grey };
  if (isTimedOut(order)) return { text: 'انتهت المهلة', ...grey };
  switch (status) {
    case 'Requested':
    case 'Accepted': return { text: 'جديد', ...amber };
    case 'PriceProposed': return { text: 'بانتظار موافقة العميل', ...blue };
    case 'PriceApproved': return { text: 'بانتظار الدفع', ...blue };
    case 'Paid': return { text: 'مدفوع · قادم', ...green };
    case 'InProgress': return { text: 'قيد التنفيذ', ...blue };
    case 'Completed': return { text: 'مكتمل', ...green };
    case 'Rejected': return { text: 'مرفوض', ...red };
    case 'Cancelled': return { text: 'ملغي', ...grey };
    default: return { text: status, ...grey };
  }
}

function commonMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 403) {
    return /suspended/i.test(err.message ?? '')
      ? 'حساب مكتبك موقوف حالياً. تواصل مع إدارة المنصة.'
      : 'هذه الصفحة لمكاتب الفحص فقط.';
  }
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return null;
}

// Arabic message for the two GET calls (list, details, available engineers)
export function ordersLoadErrorMessage(err) {
  if (err?.code === 'UNKNOWN_TAB') return 'هذا التصنيف غير موجود. حدّث الصفحة.';
  if (err?.status === 404) return 'هذا الطلب غير موجود.';
  return commonMessage(err) ?? 'تعذّر تحميل الطلبات. حاول مرة أخرى.';
}

// Arabic message for accept, reject and cancel. A 409 without a code means the booking changed at the same moment.
export function orderActionErrorMessage(err) {
  switch (err?.code) {
    case 'OFFICE_NOT_ACTIVE': return 'أكمل ملف المكتب (الختم والأسعار والمهندسين وساعات الدوام) قبل قبول الطلبات.';
    case 'INVALID_REJECTION_CODE': return 'اختر سبب الرفض من القائمة.';
    case 'INVALID_CANCEL_CODE': return 'اختر سبب الإلغاء.';
    case 'CANNOT_CANCEL': return 'ما بتقدر تلغي هالحجز هلأ.';
    case 'REFUND_FAILED': return 'تعذّر استرجاع المبلغ، حاول مرة ثانية.';
    case 'CANCEL_IN_PROGRESS': return 'الحجز قيد التحديث، حاول بعد لحظات.';
    case 'NOT_AWAITING_DECISION': return 'لم يعد هذا الطلب بانتظار قرارك. حدّثنا الصفحة.';
    case 'BOOKING_DATE_PASSED': return 'مرّ موعد الفحص، ولم يعد بالإمكان قبول هذا الطلب.';
    case 'PRICE_REASON_REQUIRED': return 'اكتب سبب تعديل السعر، فالسعر النهائي يختلف عن المبدئي.';
    case 'ENGINEER_NOT_FOUND': return 'هذا المهندس ليس من مكتبك.';
    case 'ENGINEER_INACTIVE': return 'هذا المهندس لا يستطيع استلام فحوصات الآن. اختر مهندساً آخر.';
    case 'ENGINEER_BUSY': return 'المهندس وصل حده لهذا اليوم. اختر مهندساً آخر.';
    case 'ENGINEER_BUSY_TRY_AGAIN': return 'الطلب قيد المعالجة، حاول مرة أخرى بعد لحظات.';
    default: break;
  }
  if (err?.status === 409) return BOOKING_CHANGED_MESSAGE;
  if (err?.status === 404) return 'هذا الطلب غير موجود.';
  if (err?.status === 400) return 'تأكد من البيانات: السعر بين 1 و10000، وسبب التعديل حتى 500 حرف.';
  return commonMessage(err) ?? 'تعذّر تنفيذ العملية. حاول مرة أخرى.';
}
