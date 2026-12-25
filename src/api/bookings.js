import { api } from './client';
import { formatPrice } from './offices';

// ---------- client bookings API ----------

// POST /client/bookings (Client only)
// body: { officeId, propertyType, scheduledDate: 'yyyy-MM-dd', timeSlot: 'Morning' | 'Afternoon', property: {...} }
// 201 -> { id, status, scheduledDate, initialPrice (price per m² × area, calculated by the server), pricePerM2, areaM2,
//          officeName, propertyType, emailSent, message }
export function createBooking(body) {
  return api('/client/bookings', { method: 'POST', body });
}

// GET /client/bookings?tab=&page=&pageSize=  (the client's own bookings, newest first)
// -> { total, page, pageSize, counts: { all, 'awaiting-office', ... }, items: [{ id, status, tab, isExpired,
//      scheduledDate, initialPrice, finalPrice, createdAt, officeId, officeName, officeLogoUrl, propertyType,
//      address, areaM2, engineerName, reportIssued }] }
export function listMyBookings({ tab = 'all', page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ tab, page, pageSize });
  return api(`/client/bookings?${params}`);
}

// GET /client/bookings/{id} -> { id, status, tab, isExpired, canCancel, canApprovePrice, canPay, scheduledDate,
//   initialPrice, finalPrice, priceReason, rejectionReason, createdAt, office: { id, name, city, phone, logoUrl },
//   property: { type, areaM2, floor, bedrooms, bathrooms, buildingAge, hasParking, hasElevator, address, lat, lng, locationUrl },
//   engineer: { fullName, specialty, yearsExperience } | null, payment: { status, amount, paidAt } | null,
//   report: { reportNo, overallScore, issuedAt } | null, history: [{ fromStatus, toStatus, changedBy, changedAt, note }] }
export function getMyBooking(id) {
  return api(`/client/bookings/${encodeURIComponent(id)}`);
}

// POST /client/bookings/{id}/approve-price -> { id, status, finalPrice, emailSent, message }
export function approvePrice(id) {
  return api(`/client/bookings/${encodeURIComponent(id)}/approve-price`, { method: 'POST' });
}

// POST /client/bookings/{id}/cancel { reason? } -> { id, status, emailSent, message }
// Declining the price is the same call (there is no separate decline endpoint).
export function cancelBooking(id, reason) {
  const text = reason?.trim();
  return api(`/client/bookings/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: text ? { reason: text } : {} });
}

// POST /client/bookings/{id}/pay { method: 'card' | 'cliq' } -> { id, status, payment: { status, amount, paidAt, reference } }
// The gateway is simulated: no card data is ever sent (the method name is all the API gets).
// 'test-decline' (development only) makes the simulated gateway refuse the payment.
export function payBooking(id, method) {
  return api(`/client/bookings/${encodeURIComponent(id)}/pay`, { method: 'POST', body: { method } });
}

// ---------- tabs and status labels ----------

export const CLIENT_TABS = [
  { key: 'all', label: 'الكل' },
  { key: 'awaiting-office', label: 'بانتظار رد الشركة' },
  { key: 'awaiting-me', label: 'بانتظار موافقتك' },
  { key: 'in-progress', label: 'قيد التنفيذ' },
  { key: 'completed', label: 'مكتملة' },
  { key: 'closed', label: 'مغلقة' },
];

const BADGES = {
  blue: { bg: 'var(--info-bg)', color: 'var(--info-text)' },
  amber: { bg: 'var(--warning-bg)', color: 'var(--warning-text)' },
  green: { bg: 'var(--success-bg)', color: 'var(--success-text)' },
  red: { bg: 'var(--danger-bg)', color: 'var(--danger-text)' },
  grey: { bg: 'var(--bg-muted)', color: 'var(--text-sub)' },
};

// True when the system closed the booking because nobody replied in time (details only: it needs the history)
export function isTimedOut({ status, history }) {
  return (status === 'Rejected' || status === 'Cancelled') && history?.at(-1)?.changedBy === 'System';
}

// Arabic label + colours of one booking (a list item or the details). An expired booking is "منتهي".
export function clientStatusBadge(booking) {
  const { status, isExpired } = booking;
  if (isExpired) return { text: 'منتهي', ...BADGES.grey };
  if (isTimedOut(booking)) return { text: 'انتهت المهلة', ...BADGES.grey };
  switch (status) {
    case 'Requested':
    case 'Accepted': return { text: 'بانتظار رد الشركة', ...BADGES.blue };
    case 'PriceProposed': return { text: 'بانتظار موافقتك على السعر', ...BADGES.amber };
    case 'PriceApproved': return { text: 'بانتظار الدفع', ...BADGES.amber };
    case 'Paid':
    case 'InProgress': return { text: 'قيد التنفيذ', ...BADGES.blue };
    case 'Completed': return { text: 'مكتمل', ...BADGES.green };
    case 'Rejected': return { text: 'مرفوض', ...BADGES.red };
    case 'Cancelled': return { text: 'ملغي', ...BADGES.grey };
    default: return { text: status, ...BADGES.grey };
  }
}

// What each status change means in the history (by the status it moved TO)
export const HISTORY_LABELS = {
  Requested: 'أُرسل الطلب',
  Accepted: 'قبلت الشركة الطلب',
  PriceProposed: 'حدّدت الشركة السعر النهائي وعيّنت مهندساً',
  PriceApproved: 'وافقت على السعر',
  Paid: 'تم الدفع',
  InProgress: 'بدأ المهندس الفحص',
  Completed: 'صدر التقرير واكتمل الفحص',
  Rejected: 'رفضت الشركة الطلب',
  Cancelled: 'أُلغي الطلب',
};

// The title of a history row. A row made by the system means the time to reply ran out.
export function historyLabel({ toStatus, changedBy }) {
  if (changedBy === 'System') {
    if (toStatus === 'Rejected') return 'انتهت المهلة بدون رد من الشركة';
    if (toStatus === 'Cancelled') return 'انتهت المهلة بدون موافقة العميل أو الدفع';
  }
  return HISTORY_LABELS[toStatus] ?? toStatus;
}

export const ROLE_LABELS = { Client: 'العميل', Office: 'الشركة', Engineer: 'المهندس', Admin: 'إدارة المنصة', System: 'النظام' };

export const PAYMENT_METHOD_LABELS = { card: 'بطاقة', cliq: 'CliQ' };

export function paymentStatusLabel(status) {
  switch (status) {
    case 'Pending': return 'قيد المعالجة';
    case 'Paid': return 'مدفوع';
    case 'Released': return 'حُوِّل إلى الشركة';
    case 'Refunded': return 'مُسترد';
    default: return status;
  }
}

// What the client gets back if they cancel a paid booking now (refundPreview from the booking details)
export function refundPreviewText(preview) {
  if (!preview) return '';
  return preview.percent >= 100
    ? `رح يرجعلك كامل المبلغ: ${formatPrice(preview.amount)}`
    : `الإلغاء قريب من موعد الفحص، رح يرجعلك ${preview.percent}% بس: ${formatPrice(preview.amount)}`;
}

// Who cancelled a booking ("Client" / "Office"), as the client reads it
export const CANCELLED_BY_LABELS = { Client: 'أنت', Office: 'الشركة' };

// The note of a history row, in Arabic. The backend writes a few English system notes (matched here);
// anything else is text the user or the office typed (a reason), shown as it is.
export function historyNote(item) {
  const note = item.note?.trim();
  if (!note || item.changedBy === 'System') return '';   // historyLabel already says it
  if (note === 'The office was suspended by the platform.') return 'أُلغي الطلب لأن المكتب أُوقف من إدارة المنصة.';
  let m = /^Paid ([\d.]+) JOD by (.+)$/.exec(note);
  if (m) return `المبلغ ${formatPrice(Number(m[1]))} عبر ${PAYMENT_METHOD_LABELS[m[2]] ?? m[2]}`;
  m = /^Report (.+) issued$/.exec(note);
  if (m) return `رقم التقرير ${m[1]}`;
  // a paid booking that was cancelled: "<reason or Cancelled> (refund 25 JOD, 50%)"
  m = /^(.*) \(refund ([\d.]+) JOD, (\d+)%\)$/s.exec(note);
  if (m) {
    const refund = `استُرجع ${formatPrice(Number(m[2]))} (${m[3]}%)`;
    const reason = m[1].trim();
    return reason && reason !== 'Cancelled' ? `السبب: ${reason} · ${refund}` : refund;
  }
  if (item.toStatus === 'Cancelled' || item.toStatus === 'Rejected') return `السبب: ${note}`;
  if (item.toStatus === 'PriceProposed') return `سبب تعديل السعر: ${note}`;
  return note;
}

// ---------- booking dates (Jordan calendar) ----------

export const MIN_DAYS_AHEAD = 1;   // same rules as the backend (ClientBookingsController)
export const MAX_DAYS_AHEAD = 60;
export const MAX_OPEN_BOOKINGS = 5;

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Today's date in Amman as { y, m, d }, whatever the computer's own time zone is
function ammanToday() {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman' })
    .format(new Date()).split('-').map(Number);
  return { y, m, d };
}

function toIso(date) {
  return date.toISOString().slice(0, 10);   // the Date is built in UTC, so this is the plain day
}

const arabicDay = new Intl.DateTimeFormat('ar-u-nu-latn', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});

// "2026-11-29" -> "الأحد، 29 نوفمبر"
export function formatBookingDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return arabicDay.format(new Date(Date.UTC(y, m - 1, d)));
}

// ---------- time slots ----------

// The two parts of the day (same hours as the backend's TimeSlots)
export const TIME_SLOTS = [
  { value: 'Morning', label: 'صباحاً', hours: 'من 9 إلى 1' },
  { value: 'Afternoon', label: 'مساءً', hours: 'من 1 إلى 5' },
];

export function timeSlotLabel(value) {
  const slot = TIME_SLOTS.find((s) => s.value === value);
  return slot ? `${slot.label} (${slot.hours})` : '';
}

// The day and the slot of a booking: "الأحد، 29 نوفمبر · صباحاً (من 9 إلى 1)". Older bookings have no slot.
export function formatAppointment({ scheduledDate, timeSlot }) {
  const slot = timeSlotLabel(timeSlot);
  return slot ? `${formatBookingDate(scheduledDate)} · ${slot}` : formatBookingDate(scheduledDate);
}

// The slots the office is open in on this day (same rule as the backend: open for at least a part of the slot)
export function openTimeSlots(workingHours, iso) {
  if (!iso) return [];
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = WEEKDAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const day = (workingHours ?? []).find((h) => h.weekday === weekday && !h.isClosed);
  if (!day) return [];
  return TIME_SLOTS.filter((s) => (s.value === 'Morning'
    ? !day.openTime || day.openTime < '13:00'
    : !day.closeTime || day.closeTime > '13:00'));
}

// Timestamps (createdAt, history, paidAt, issuedAt) are UTC without a "Z": show them in Amman time
const utcDate = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'Asia/Amman' });
const utcDateTime = new Intl.DateTimeFormat('ar-u-nu-latn', {
  day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Amman',
});

function asUtc(iso) {
  return new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

export function formatUtcDate(iso) {
  return iso ? utcDate.format(asUtc(iso)) : '';
}

export function formatUtcDateTime(iso) {
  return iso ? utcDateTime.format(asUtc(iso)) : '';
}

// The days a client may choose: tomorrow ... +60 days, only on the office's open weekdays.
// workingHours: [{ weekday: 'Sunday', isClosed: false, ... }] from GET /offices/{id}
// Returns [{ value: '2026-11-29', label: 'الأحد، 29 نوفمبر' }]
export function bookableDates(workingHours) {
  const open = new Set((workingHours ?? []).filter((h) => !h.isClosed).map((h) => h.weekday));
  const { y, m, d } = ammanToday();
  const days = [];
  for (let i = MIN_DAYS_AHEAD; i <= MAX_DAYS_AHEAD; i++) {
    const date = new Date(Date.UTC(y, m - 1, d + i));
    if (open.has(WEEKDAY_NAMES[date.getUTCDay()])) {
      const value = toIso(date);
      days.push({ value, label: formatBookingDate(value) });
    }
  }
  return days;
}

// Short booking number to show the client: first 8 characters of the GUID
export function bookingNumber(id) {
  return id ? id.slice(0, 8).toUpperCase() : '';
}

// ---------- errors ----------

// 409 without a code on a booking action: someone changed the booking at the same moment
export const BOOKING_CHANGED_MESSAGE = 'تم تحديث الحجز من طرف آخر، حدّث الصفحة.';

// the errors every booking call can have (server off, wrong role, too many requests)
function commonMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 403) return 'هذه الصفحة للعملاء فقط.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return null;
}

// Arabic message for GET /client/bookings
export function myBookingsErrorMessage(err) {
  if (err?.code === 'UNKNOWN_TAB') return 'هذا التصنيف غير موجود. حدّث الصفحة.';
  return commonMessage(err) ?? 'تعذّر تحميل حجوزاتك. حاول مرة أخرى.';
}

// Arabic message for GET /client/bookings/{id}
export function bookingLoadErrorMessage(err) {
  if (err?.status === 404) return 'هذا الحجز غير موجود.';
  return commonMessage(err) ?? 'تعذّر تحميل الحجز. حاول مرة أخرى.';
}

// Arabic message for POST /client/bookings/{id}/pay. After a 409 the page reloads the booking.
export function paymentErrorMessage(err) {
  switch (err?.code) {
    case 'PAYMENT_DECLINED': return 'تم رفض عملية الدفع. حاول مرة أخرى أو اختر طريقة دفع أخرى.';
    case 'ALREADY_PAID': return 'هذا الحجز مدفوع مسبقاً.';
    case 'NOT_AWAITING_PAYMENT': return 'هذا الحجز ليس بانتظار الدفع الآن.';
    case 'BOOKING_DATE_PASSED': return 'مرّ موعد الفحص، ولم يعد بالإمكان الدفع لهذا الحجز.';
    case 'PAYMENT_IN_PROGRESS': return 'عملية دفع لهذا الحجز قيد التنفيذ. انتظر قليلاً ثم حدّث الصفحة.';
    case 'INVALID_PAYMENT_METHOD': return 'طريقة الدفع غير مدعومة. اختر بطاقة أو CliQ.';
    default: break;
  }
  if (err?.status === 409) return BOOKING_CHANGED_MESSAGE;
  if (err?.status === 404) return 'هذا الحجز غير موجود.';
  return commonMessage(err) ?? 'تعذّر إتمام الدفع. حاول مرة أخرى.';
}

// Arabic message for approve-price and cancel. After a 409 the page reloads the booking.
export function bookingActionErrorMessage(err) {
  switch (err?.code) {
    case 'NOT_AWAITING_APPROVAL': return 'لم يعد هذا الطلب بانتظار موافقتك على السعر.';
    case 'BOOKING_DATE_PASSED': return 'مرّ موعد الفحص، ولم يعد بالإمكان إتمام هذا الطلب.';
    case 'CANNOT_CANCEL': return 'لا يمكن إلغاء هذا الطلب الآن.';
    case 'REFUND_FAILED': return 'تعذّر استرجاع المبلغ، حاول مرة ثانية.';
    case 'CANCEL_IN_PROGRESS': return 'الحجز قيد التحديث، حاول بعد لحظات.';
    default: break;
  }
  if (err?.status === 409) return BOOKING_CHANGED_MESSAGE;      // someone changed it at the same moment
  if (err?.status === 404) return 'هذا الحجز غير موجود.';
  if (err?.status === 400) return 'تأكد من صحة البيانات المدخلة (السبب حتى 500 حرف).';
  return commonMessage(err) ?? 'تعذّر تنفيذ العملية. حاول مرة أخرى.';
}

// Arabic message for every error POST /client/bookings can return
export function bookingErrorMessage(err) {
  switch (err?.code) {
    case 'PROPERTY_NOT_FOUND': return 'هذا العقار غير موجود في عقاراتك. افتح «عقاراتي» واختر من جديد.';
    case 'PRICE_NOT_FOUND': return 'خيار السعر الذي اخترته لم يعد متاحاً. حدّثنا قائمة الأسعار، اختر من جديد.';
    case 'LOCATION_REQUIRED': return 'حدّد موقع العقار على الخريطة أو الصق رابط الموقع.';
    case 'INVALID_LOCATION_URL': return 'رابط الموقع يجب أن يكون من خرائط جوجل أو Waze أو خرائط آبل أو OpenStreetMap.';
    case 'LOCATION_INCOMPLETE': return 'موقع العقار غير مكتمل. حدّد الموقع من جديد أو اتركه فارغاً.';
    case 'DATE_TOO_SOON': return 'اختر تاريخاً يبدأ من الغد.';
    case 'DATE_TOO_FAR': return `يمكنك الحجز حتى ${MAX_DAYS_AHEAD} يوماً من اليوم فقط.`;
    case 'OFFICE_CLOSED': return 'الشركة لا تعمل في هذا اليوم. حدّثنا أيام الدوام، اختر يوماً آخر.';
    case 'SLOT_CLOSED': return 'الشركة لا تعمل في هذه الفترة. حدّثنا ساعات الدوام، اختر الفترة الأخرى.';
    case 'INVALID_TIME_SLOT': return 'اختر فترة الفحص: صباحاً أو مساءً.';
    case 'TOO_MANY_OPEN_BOOKINGS': return `لديك ${MAX_OPEN_BOOKINGS} طلبات مفتوحة. أكمل أحدها أو ألغه قبل طلب جديد.`;
    case 'DUPLICATE_BOOKING': return 'لديك طلب مفتوح مع هذه الشركة في نفس اليوم.';
    case 'FULLY_BOOKED': return 'الشركة محجوزة بالكامل في هذا اليوم. اختر يوماً آخر.';
    case 'SLOT_BUSY': return 'هناك حجوزات كثيرة على هذا اليوم الآن. حاول مرة أخرى بعد لحظات.';
    case 'ACCOUNT_NOT_ACTIVE': return 'حسابك غير مفعّل حالياً. يرجى التواصل مع الدعم.';
    default: break;
  }
  if (err?.status === 0) return err.message;
  if (err?.status === 404) return 'هذه الشركة لم تعد متاحة للحجز.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `أرسلت طلبات كثيرة، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  if (err?.status === 400) return 'تأكد من صحة بيانات العقار والموعد.';
  return 'تعذّر إرسال الطلب. حاول مرة أخرى.';
}