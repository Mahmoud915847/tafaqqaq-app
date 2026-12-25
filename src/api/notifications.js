import { listMyBookings, formatBookingDate, formatUtcDateTime } from './bookings';
import { formatPrice } from './offices';

// The client's notifications. The backend has no notification table: they are made from the client's bookings
// (GET /client/bookings), one per booking, worded by the booking's status. Which ones the client has already
// looked at is remembered in this browser (localStorage), so the bell can show a number of new ones.

const SEEN_KEY = 'tafaqqad_seen_notifications';
const SEEN_EVENT = 'tafaqqad-notifications-seen';
const MAX_SEEN = 300;
const TIMES_KEY = 'tafaqqad_notification_times';
const KEEP_DAYS = 5;   // a notification disappears 5 days after the client first got it
const DAY_MS = 24 * 60 * 60 * 1000;

// When this browser first saw each notification { key: ms }. The API gives no time for a status change, so this
// is the time of the notification. Rows older than KEEP_DAYS are dropped from the list and from the storage.
function loadTimes() {
  try {
    return JSON.parse(localStorage.getItem(TIMES_KEY)) ?? {};
  } catch {
    return {};
  }
}
function saveTimes(times) {
  try {
    localStorage.setItem(TIMES_KEY, JSON.stringify(times));
  } catch {
    // storage full or blocked: the times are made again next time
  }
}

export function getSeen() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY)) ?? []);
  } catch {
    return new Set();
  }
}

export function markSeen(keys) {
  const seen = getSeen();
  keys.forEach((key) => seen.add(key));
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-MAX_SEEN)));
  } catch {
    return;   // storage full or blocked: the notification just stays «new»
  }
  window.dispatchEvent(new Event(SEEN_EVENT));
}

// Calls fn when markSeen changes something (in this tab). Returns the function that stops listening.
export function onSeenChange(fn) {
  window.addEventListener(SEEN_EVENT, fn);
  return () => window.removeEventListener(SEEN_EVENT, fn);
}

// One booking -> one notification { key, bookingId, title, text, link, needsAction, createdAt }
// key changes when the booking moves to a new step, so the new step is «new» again.
function fromBooking(b) {
  const office = b.officeName;
  const base = { bookingId: b.id, createdAt: b.createdAt, link: `/booking/${b.id}` };
  const note = (step, title, text, extra = {}) => ({ ...base, key: `${b.id}:${step}`, title, text, needsAction: false, ...extra });

  if (b.isExpired) return note('expired', 'انتهى موعد الحجز', `انتهى موعد فحصك لدى ${office} دون دفع.`);
  if (b.reportIssued) return note('report', 'تقرير فحصك جاهز', `أصدر ${office} تقرير فحص عقارك.`, { link: `/report/${b.id}`, needsAction: true });

  switch (b.status) {
    case 'PriceProposed':
      return note('price', 'سعر جديد بانتظار موافقتك', `${office} حدّدت السعر النهائي: ${formatPrice(b.finalPrice)}.`, { needsAction: true });
    case 'PriceApproved':
      return note('pay', 'حجزك بانتظار الدفع', `أكمل الدفع لتأكيد موعد ${formatBookingDate(b.scheduledDate)} لدى ${office}.`, { needsAction: true });
    case 'Requested':
    case 'Accepted':
      return note('requested', 'تم إرسال طلبك', `بانتظار رد ${office}.`);
    case 'Paid':
      return note('paid', 'تم الدفع', `بانتظار موعد الفحص ${formatBookingDate(b.scheduledDate)}.`);
    case 'InProgress':
      return note('progress', 'بدأ فحص عقارك', `المهندس يعمل على الفحص لدى ${office}.`);
    case 'Completed':
      return note('completed', 'اكتمل الفحص', `اكتمل فحصك لدى ${office}.`);
    case 'Rejected':
      return note('rejected', 'رفضت الشركة طلبك', `${office} لم تقبل الطلب. يمكنك اختيار شركة أخرى.`);
    case 'Cancelled':
      return note('cancelled', 'أُلغي الحجز', `أُلغي حجزك لدى ${office}.`);
    default:
      return note(b.status, 'تحديث على حجزك', office);
  }
}

// Newest first, each with its date; the ones older than KEEP_DAYS are left out
export function buildNotifications(bookings) {
  const now = Date.now();
  const times = loadTimes();
  const list = [];
  const kept = {};
  bookings.map(fromBooking).forEach((n) => {
    const at = times[n.key] ?? now;
    if (now - at > KEEP_DAYS * DAY_MS) return;
    kept[n.key] = at;
    list.push({ ...n, at, dateText: formatUtcDateTime(new Date(at).toISOString()) });
  });
  saveTimes(kept);
  return list.sort((a, b) => b.at - a.at || new Date(b.createdAt) - new Date(a.createdAt));
}

// -> [notification]; the 50 newest bookings are enough for the bell and the page
export function loadNotifications() {
  return listMyBookings({ tab: 'all', page: 1, pageSize: 50 }).then((res) => buildNotifications(res.items));
}
