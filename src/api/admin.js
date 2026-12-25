import { api } from './client';

// ---------- admin: offices and audit log (Admin role only) ----------

// '' / null values are left out of the URL
function query(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

// GET /admin/offices?status=&search=&featured=&page=&pageSize=
// featured=true: only the offices whose paid featured period is running now (any status; combines with status and search)
// -> { total, page, pageSize, statusCounts: { Active, Incomplete, Suspended }, featuredCount, items: [...] }
// featuredCount (offices featured right now) ignores the filters, like statusCounts
// each item has featuredUntil (cut-off, UTC) and isFeatured (the paid featured period is still running)
export function listAdminOffices(filters) {
  return api(`/admin/offices${query(filters)}`);
}

// POST /admin/offices/{id}/suspend { reason: 5-500 characters } -> { status, emailSent, cancelledBookings, clientEmailsSent }
export function suspendOffice(id, reason) {
  return api(`/admin/offices/${encodeURIComponent(id)}/suspend`, { method: 'POST', body: { reason } });
}

// POST /admin/offices/{id}/reactivate -> { status: 'Active' | 'Incomplete', emailSent }
export function reactivateOffice(id) {
  return api(`/admin/offices/${encodeURIComponent(id)}/reactivate`, { method: 'POST' });
}

// ---------- featured offices (paid placement, arranged outside the platform) ----------

export const FEATURE_MAX_DAYS = 366;   // same limit as the backend (AdminOfficesController)

// A day in Amman as "yyyy-MM-dd"; offsetDays = 0 is today
export function ammanDay(offsetDays = 0) {
  const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman' })
    .format(new Date()).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + offsetDays)).toISOString().slice(0, 10);
}

// featuredUntil is the cut-off: the start of the day after the last featured day (UTC, sent without a "Z").
function lastFeaturedDate(cutoff) {
  if (!cutoff) return null;
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(cutoff) ? cutoff : `${cutoff}Z`);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(date.getTime() - 60 * 1000);   // one minute earlier is still inside the last day
}

// The last featured day as "yyyy-MM-dd" (Amman calendar), for a date input. '' when unknown.
export function lastFeaturedDay(cutoff) {
  const date = lastFeaturedDate(cutoff);
  return date ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Amman' }).format(date) : '';
}

const longDay = new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Amman' });

// The last featured day for people: "31 يناير 2027". '' when unknown.
export function formatLastFeaturedDay(cutoff) {
  const date = lastFeaturedDate(cutoff);
  return date ? longDay.format(date) : '';
}

// POST /admin/offices/{id}/feature { until: 'yyyy-MM-dd' } -> { featuredUntil, isFeatured: true }
// Only an Active office. until = last featured day (Amman calendar), today up to 366 days ahead.
// Calling it again changes the end date. Errors: INVALID_UNTIL (400), OFFICE_NOT_ACTIVE (409).
export function featureOffice(id, until) {
  return api(`/admin/offices/${encodeURIComponent(id)}/feature`, { method: 'POST', body: { until } });
}

// POST /admin/offices/{id}/unfeature -> { featuredUntil: null, isFeatured: false }
// Error: NOT_FEATURED (409) when the office is not featured right now.
export function unfeatureOffice(id) {
  return api(`/admin/offices/${encodeURIComponent(id)}/unfeature`, { method: 'POST' });
}

// GET /admin/audit-logs?action=&search=&from=yyyy-MM-dd&to=&page=&pageSize=
// -> { total, page, pageSize, items: [{ id, createdAt, action, oldValue, newValue, officeName, actorEmail }] }
export function listAuditLogs(filters) {
  return api(`/admin/audit-logs${query(filters)}`);
}

// GET /admin/audit-logs/actions -> ['PriceAdded', ...]
export function listAuditActions() {
  return api('/admin/audit-logs/actions');
}

// GET /admin/commission?from=yyyy-MM-dd&to=   (days in Amman, both included; they filter "earned" and "offices" only)
// -> { currentPercent, from, to, earned: totals, pending: totals, offices: [{ officeId, officeName, ...totals }] }
// totals = { bookings, collected (paid - refunded), commission, officeNet }
export function getCommission(filters) {
  return api(`/admin/commission${query(filters)}`);
}

export function adminErrorMessage(err) {
  if (err?.code === 'INVALID_PERIOD') return 'تاريخ البداية يجب أن يسبق تاريخ النهاية.';
  if (err?.code === 'OFFICE_HAS_ACTIVE_WORK') {
    return 'لا يمكن إيقاف هذا المكتب الآن: لديه فحوصات مدفوعة لم تكتمل. انتظر حتى تكتمل ثم حاول من جديد.';
  }
  if (err?.code === 'INVALID_UNTIL') return 'تاريخ الانتهاء غير صالح: اختر يوماً من اليوم وحتى سنة من الآن.';
  if (err?.code === 'OFFICE_NOT_ACTIVE') return 'يمكن تمييز المكاتب النشطة فقط.';
  if (err?.code === 'NOT_FEATURED') return 'هذا المكتب غير مميز حالياً. حدّثنا القائمة.';
  if (err?.status === 0) return err.message;                 // server unreachable (already Arabic)
  if (err?.status === 400) return 'تأكد من صحة البيانات المدخلة.';
  if (err?.status === 403) return 'هذه الصفحة للأدمن فقط.';
  if (err?.status === 404) return 'هذا المكتب غير موجود. حدّثنا القائمة.';
  if (err?.status === 409) return 'تغيّرت حالة المكتب. حدّثنا القائمة، حاول من جديد.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'حدث خطأ غير متوقع. حاول مرة أخرى.';
}