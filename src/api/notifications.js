import { listMyBookings, formatBookingDate } from './bookings';
import { formatPrice } from './offices';

// The client's notifications. The backend has no notification table: they are made from the client's bookings
// (GET /client/bookings), one per booking, worded by the booking's status. Which ones the client has already
// looked at is remembered in this browser (localStorage), so the bell can show a number of new ones.

const SEEN_KEY = 'tafaqqad_seen_notifications';
const SEEN_EVENT = 'tafaqqad-notifications-seen';
const MAX_SEEN = 300;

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

// The things that need the client first, then the newest bookings
export function buildNotifications(bookings) {
  return bookings
    .map(fromBooking)
    .sort((a, b) => Number(b.needsAction) - Number(a.needsAction) || String(b.createdAt).localeCompare(String(a.createdAt)));
}

// -> [notification]; the 50 newest bookings are enough for the bell and the page
export function loadNotifications() {
  return listMyBookings({ tab: 'all', page: 1, pageSize: 50 }).then((res) => buildNotifications(res.items));
}
