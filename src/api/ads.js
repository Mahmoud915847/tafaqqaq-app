import { api } from './client';
import { logoSrc } from './offices';

// ---------- ads of maintenance companies (shown under the report sections that need work) ----------

function query(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const AD_IMAGE_MAX_BYTES = 5 * 1024 * 1024;   // same limits as the backend (AdRequestsController)
export const AD_DESCRIPTION_MAX = 300;

// ---------- public: a company applies (no account) ----------

// POST /ad-requests (multipart form) -> 201 { referenceNo, message }
// fields: companyName, contactName, email, phone?, websiteUrl?, description (≤300), image (JPG or PNG, ≤5 MB)
// a phone number or a website link is needed (CONTACT_REQUIRED)
export function submitAdRequest(form) {
  return api('/ad-requests', { method: 'POST', form });
}

// ---------- public: the ads of a report ----------

// GET /ads?sectionTypeIds=..&sectionTypeIds=..  (public, random pick, up to 3 ads under at most 3 sections)
// -> [{ sectionTypeId, adId, companyName, description, phone, websiteUrl, imageUrl }]
export function getAds(sectionTypeIds) {
  const search = new URLSearchParams();
  sectionTypeIds.forEach((id) => search.append('sectionTypeIds', id));
  return api(`/ads?${search}`);
}

// POST /ads/{id}/click -> 204 (counts one click; nothing about the visitor is stored)
export function countAdClick(id) {
  return api(`/ads/${encodeURIComponent(id)}/click`, { method: 'POST' }).catch(() => {});
}

// The ad image is public: a normal <img src>
export const adImageSrc = (imageUrl) => logoSrc(imageUrl);

// ---------- admin: ad requests ----------

// GET /admin/ad-requests?status=&search=&page=&pageSize=
// -> { total, page, pageSize, counts: { Pending, Approved, Rejected }, items: [{ id, referenceNo, companyName, email, status, submittedAt }] }
export function listAdRequests(filters) {
  return api(`/admin/ad-requests${query(filters)}`);
}

// GET /admin/ad-requests/{id} -> { id, referenceNo, status, companyName, contactName, email, phone, websiteUrl, description,
//   submittedAt, adminNotes, reviewedAt, reviewedBy, canReview }
export function getAdRequest(id) {
  return api(`/admin/ad-requests/${encodeURIComponent(id)}`);
}

// The image needs the admin token: <AuthImage src={adRequestImagePath(id)} />
export const adRequestImagePath = (id) => `/api/admin/ad-requests/${encodeURIComponent(id)}/image`;

// POST /admin/ad-requests/{id}/approve { sectionTypeIds: [...], until: 'yyyy-MM-dd' } -> { adId, startsAt, endsAt, emailSent, message }
export function approveAdRequest(id, sectionTypeIds, until) {
  return api(`/admin/ad-requests/${encodeURIComponent(id)}/approve`, { method: 'POST', body: { sectionTypeIds, until } });
}

// POST /admin/ad-requests/{id}/reject { reason (≤500) } -> { emailSent, message }
export function rejectAdRequest(id, reason) {
  return api(`/admin/ad-requests/${encodeURIComponent(id)}/reject`, { method: 'POST', body: { reason } });
}

// ---------- admin: running and finished ads ----------

// GET /admin/ads/section-types -> [{ id, name }]  (the report sections an ad can show under; no land sections)
export function listAdSectionTypes() {
  return api('/admin/ads/section-types');
}

// GET /admin/ads?state=&search=&page=&pageSize=   state: Active | Expired | Deactivated
// -> { total, page, pageSize, counts: { Active, Expired, Deactivated }, items: [{ id, adRequestId, referenceNo, companyName,
//      description, phone, websiteUrl, startsAt, endsAt (UTC cut-off), deactivatedAt, state, clicks, clicksLast30Days,
//      sections: [{ id, name }] }] }
export function listAds(filters) {
  return api(`/admin/ads${query(filters)}`);
}

// POST /admin/ads/{id}/duration { until: 'yyyy-MM-dd' } -> { endsAt, state: 'Active' }  (also puts an expired or stopped ad back on air)
export function changeAdDuration(id, until) {
  return api(`/admin/ads/${encodeURIComponent(id)}/duration`, { method: 'POST', body: { until } });
}

// POST /admin/ads/{id}/deactivate -> { deactivatedAt, state: 'Deactivated' }
export function deactivateAd(id) {
  return api(`/admin/ads/${encodeURIComponent(id)}/deactivate`, { method: 'POST' });
}

// ---------- labels and messages ----------

export const AD_REQUEST_TABS = [
  { key: 'Pending', label: 'قيد المراجعة' },
  { key: 'Approved', label: 'مقبولة' },
  { key: 'Rejected', label: 'مرفوضة' },
];

export const AD_REQUEST_BADGES = {
  Pending: { text: 'قيد المراجعة', bg: 'var(--warning-bg)', color: 'var(--warning-text)' },
  Approved: { text: 'مقبولة', bg: 'var(--success-bg)', color: 'var(--success-text)' },
  Rejected: { text: 'مرفوضة', bg: 'var(--danger-bg)', color: 'var(--danger-text)' },
};

export const AD_STATE_TABS = [
  { key: 'Active', label: 'تعمل الآن' },
  { key: 'Expired', label: 'منتهية' },
  { key: 'Deactivated', label: 'موقوفة' },
];

export const AD_STATE_BADGES = {
  Active: { text: 'تعمل الآن', bg: 'var(--success-bg)', color: 'var(--success-text)' },
  Expired: { text: 'منتهية', bg: 'var(--bg-muted)', color: 'var(--text-sub)' },
  Deactivated: { text: 'موقوفة', bg: 'var(--danger-bg)', color: 'var(--danger-text)' },
};

function commonMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return null;
}

// Arabic message for POST /ad-requests
export function adRequestErrorMessage(err) {
  switch (err?.code) {
    case 'CONTACT_REQUIRED': return 'أدخل رقم هاتف أو رابط موقع إلكتروني (واحد على الأقل).';
    case 'INVALID_PHONE': return 'رقم الهاتف غير صحيح. استخدم أرقاماً فقط، ويمكن أن يبدأ بـ +.';
    case 'INVALID_WEBSITE': return 'رابط الموقع يجب أن يكون رابطاً كاملاً يبدأ بـ https://.';
    case 'INVALID_IMAGE': return 'الصورة غير صالحة. استخدم صورة JPG أو PNG بحجم لا يتجاوز 5 ميغابايت.';
    case 'REQUEST_ALREADY_OPEN': return 'يوجد طلب إعلان مفتوح بنفس البريد الإلكتروني. انتظر ردّنا عليه.';
    default: break;
  }
  if (err?.status === 400) return 'تأكد من صحة البيانات: الاسم والبريد والوصف مطلوبة، والوصف حتى 300 حرف.';
  return commonMessage(err) ?? 'تعذّر إرسال الطلب. حاول مرة أخرى.';
}

// Arabic message for the admin ad calls
export function adminAdsErrorMessage(err) {
  switch (err?.code) {
    case 'SECTIONS_REQUIRED': return 'اختر قسماً واحداً على الأقل من أقسام التقرير.';
    case 'INVALID_SECTIONS': return 'أحد أقسام التقرير غير صحيح. حدّث الصفحة وحاول من جديد.';
    case 'INVALID_UNTIL': return 'آخر يوم للإعلان يجب أن يكون اليوم أو بعده، وبحد أقصى 366 يوماً من اليوم.';
    case 'NOT_PENDING': return 'تمت مراجعة هذا الطلب مسبقاً. حدّث الصفحة.';
    case 'APPROVE_FAILED': return 'تعذّرت الموافقة على الطلب. حاول مرة أخرى.';
    case 'NOT_ACTIVE': return 'هذا الإعلان لا يعمل الآن (انتهى أو أُوقف مسبقاً). حدّث الصفحة.';
    case 'INVALID_STATUS':
    case 'INVALID_STATE': return 'التصنيف غير صحيح. حدّث الصفحة.';
    default: break;
  }
  if (err?.status === 404) return 'العنصر غير موجود.';
  if (err?.status === 400) return 'تأكد من صحة البيانات المدخلة (سبب الرفض حتى 500 حرف).';
  if (err?.status === 403) return 'هذه الصفحة للأدمن فقط.';
  return commonMessage(err) ?? 'تعذّر تنفيذ العملية. حاول مرة أخرى.';
}
