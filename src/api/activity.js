import { formatPrice, formatPricePerM2, propertyTypeLabel } from './offices';
import { formatLastFeaturedDay } from './admin';

// Audit log rows -> Arabic. Used by the office dashboard (and later the admin log).
// A row is { action, oldValue, newValue, createdAt (UTC) }.

// The backend writes prices as "Apartment: 0.5 JOD/m2". Older rows are "Apartment (حتى 120 م²): 60 JOD".
function priceText(value) {
  const match = /^(\w+)(?: \((.*)\))?: ([\d.]+) JOD(\/m2)?$/.exec(value ?? '');
  if (!match) return value ?? '';
  const [, type, band, price, perM2] = match;
  const amount = perM2 ? formatPricePerM2(Number(price)) : formatPrice(Number(price));
  return `${propertyTypeLabel(type)}${band ? ` · ${band}` : ''} — ${amount}`;
}

// Value formats written by the booking and report code. A value that doesn't match is shown as it is.
// BookingAccepted newValue: "2026-12-05: م. سامر الخطيب, 60 JOD"  (date: engineer, final price)
function acceptedParts(value) {
  const match = /^(\d{4}-\d{2}-\d{2}): (.+), ([\d.]+) JOD$/.exec(value ?? '');
  return match ? { date: match[1], engineer: match[2], price: Number(match[3]) } : null;
}

// ReportIssued newValue: "RPT-2026-0001: 85/100"
function reportParts(value) {
  const match = /^(.+): ([\d.]+)\/100$/.exec(value ?? '');
  return match ? { reportNo: match[1], score: match[2] } : null;
}

const SENTENCES = {
  OfficeApproved: () => 'اعتمد الأدمن حساب المكتب',
  // account requests: the value is "REQ-number: text" and there is no office yet
  OfficeRequestRejected: (r) => `رفض الأدمن طلب حساب ${r.newValue ?? ''}`,
  OfficeRequestInfoRequested: (r) => `طلب الأدمن معلومات إضافية للطلب ${r.newValue ?? ''}`,
  OfficeActivated: () => 'اكتمل ملف المكتب وصار ظاهراً للعملاء',
  OfficeBackToIncomplete: () => 'صار ملف المكتب غير مكتمل ولم يعد ظاهراً للعملاء',
  OfficeSuspended: (r) => `أوقف الأدمن المكتب${r.newValue ? `، السبب: ${r.newValue}` : ''}`,
  OfficeReactivated: () => 'أعاد الأدمن تفعيل المكتب',
  // newValue is the cut-off time (UTC); the text shows the last featured day
  OfficeFeatured: (r) => `ميّز الأدمن المكتب حتى ${formatLastFeaturedDay(r.newValue)}`,
  OfficeUnfeatured: () => 'ألغى الأدمن تمييز المكتب',
  OfficeNameChanged: (r) => `تغيّر اسم المكتب من «${r.oldValue}» إلى «${r.newValue}»`,
  OfficeSealUploaded: () => 'رفع المكتب ختمه',
  OfficeSealReplaced: () => 'غيّر المكتب ختمه',
  OfficeSealRemoved: () => 'حذف المكتب ختمه',
  CapacityChanged: (r) => `تغيّرت السعة اليومية من ${r.oldValue} إلى ${r.newValue}`,
  PriceAdded: (r) => `أضيف سعر: ${priceText(r.newValue)}`,
  PriceChanged: (r) => `تغيّر سعر: ${priceText(r.oldValue)}، وصار ${priceText(r.newValue).split(' — ').pop()}`,
  PriceRemoved: (r) => `حُذف سعر: ${priceText(r.oldValue)}`,
  EngineerAdded: (r) => `أضيف المهندس ${r.newValue}`,
  EngineerDeactivated: (r) => `تعطّل حساب المهندس ${r.newValue}`,
  EngineerReactivated: (r) => `أعيد تفعيل حساب المهندس ${r.newValue}`,
  BookingAccepted: (r) => {
    const p = acceptedParts(r.newValue);
    return p
      ? `قبل المكتب طلب فحص بتاريخ ${p.date} وعيّن ${p.engineer} بسعر ${formatPrice(p.price)}`
      : `قبل المكتب طلب فحص${r.newValue ? `: ${r.newValue}` : ''}`;
  },
  BookingRejected: (r) => {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.oldValue ?? '') ? r.oldValue : null;
    return `رفض المكتب طلب فحص${date ? ` بتاريخ ${date}` : ''}${r.newValue ? `، السبب: ${r.newValue}` : ''}`;
  },
  BookingCancelledByOffice: (r) => {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.oldValue ?? '') ? r.oldValue : null;
    return `ألغى المكتب حجزاً${date ? ` بتاريخ ${date}` : ''}${r.newValue ? `، السبب: ${r.newValue}` : ''}`;
  },
  ReportIssued: (r) => {
    const p = reportParts(r.newValue);
    return p
      ? `صدر تقرير الفحص ${p.reportNo} بتقييم ${p.score}/100`
      : `صدر تقرير فحص${r.newValue ? `: ${r.newValue}` : ''}`;
  },
  ReviewCommentHidden: (r) => {
    // newValue is "<review id>: <reason>"
    const reason = (r.newValue ?? '').replace(/^[0-9a-f-]{36}:\s*/i, '');
    return `أخفى الأدمن تعليقاً في تقييم لهذا المكتب${reason ? `، السبب: ${reason}` : ''}`;
  },
  // ads: newValue is "<request no>: <cut-off time UTC>" (approve, duration) or "<request no>: <reason>" (reject)
  AdApproved: (r) => {
    const [no, ...cut] = (r.newValue ?? '').split(': ');
    return `وافق الأدمن على إعلان (طلب ${no})${cut.length ? ` حتى ${formatLastFeaturedDay(cut.join(': '))}` : ''}`;
  },
  AdRequestRejected: (r) => {
    const [no, ...reason] = (r.newValue ?? '').split(': ');
    return `رفض الأدمن طلب إعلان ${no}${reason.length ? `، السبب: ${reason.join(': ')}` : ''}`;
  },
  AdDurationChanged: (r) => {
    const [no, ...cut] = (r.newValue ?? '').split(': ');
    return `غيّر الأدمن مدة الإعلان (طلب ${no})${cut.length ? ` ليعمل حتى ${formatLastFeaturedDay(cut.join(': '))}` : ''}`;
  },
  AdDeactivated: (r) => `أوقف الأدمن الإعلان (طلب ${r.newValue ?? ''})`,
};

// short names for the filter list
const LABELS = {
  OfficeApproved: 'اعتماد مكتب',
  OfficeRequestRejected: 'رفض طلب حساب',
  OfficeRequestInfoRequested: 'طلب معلومات إضافية',
  OfficeActivated: 'ظهور المكتب للعملاء',
  OfficeBackToIncomplete: 'ملف صار غير مكتمل',
  OfficeSuspended: 'إيقاف مكتب',
  OfficeReactivated: 'إعادة تفعيل مكتب',
  OfficeFeatured: 'تمييز مكتب',
  OfficeUnfeatured: 'إلغاء تمييز مكتب',
  OfficeNameChanged: 'تغيير اسم المكتب',
  OfficeSealUploaded: 'رفع ختم المكتب',
  OfficeSealReplaced: 'تغيير ختم المكتب',
  OfficeSealRemoved: 'حذف ختم المكتب',
  CapacityChanged: 'تغيير السعة اليومية',
  PriceAdded: 'إضافة سعر',
  PriceChanged: 'تغيير سعر',
  PriceRemoved: 'حذف سعر',
  EngineerAdded: 'إضافة مهندس',
  EngineerDeactivated: 'تعطيل مهندس',
  EngineerReactivated: 'إعادة تفعيل مهندس',
  BookingAccepted: 'قبول طلب فحص',
  BookingRejected: 'رفض طلب فحص',
  BookingCancelledByOffice: 'إلغاء حجز من المكتب',
  ReportIssued: 'إصدار تقرير',
  ReviewCommentHidden: 'إخفاء تعليق تقييم',
  AdApproved: 'الموافقة على إعلان',
  AdRequestRejected: 'رفض طلب إعلان',
  AdDurationChanged: 'تغيير مدة إعلان',
  AdDeactivated: 'إيقاف إعلان',
};

export function actionLabel(action) {
  return LABELS[action] ?? action;
}

// An action we don't know yet is shown by its code
export function activityText(row) {
  return SENTENCES[row.action]?.(row) ?? row.action;
}

const dateTime = new Intl.DateTimeFormat('ar-u-nu-latn', {
  day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Amman',
});

// The API sends UTC without a "Z"
export function formatActivityTime(createdAt) {
  if (!createdAt) return '';
  const iso = /Z|[+-]\d\d:\d\d$/.test(createdAt) ? createdAt : `${createdAt}Z`;
  return dateTime.format(new Date(iso));
}