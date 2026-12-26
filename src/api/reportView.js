import { api, apiBlob } from './client';
import { RATINGS } from './engineerReport';

// ---------- the issued report, read-only (client and office) ----------

// Both calls return the same shape:
// { id, bookingId, reportNo, status: 'Draft' | 'Issued', overallScore, issuedAt, pdfUrl, summary, inspectionDate,
//   officeName, engineerName, engineerSpecialty, property: {...}, aiStatus, aiExplanation (see below),
//   sections: [{ sectionTypeId, nameAr, weight, sortOrder, rating: null | 'Ok' | 'NeedsMaintenance' | 'Bad', notes,
//   photos: [{ id, url, caption, sortOrder }] }] }

// Repair costs (K): each section may have repairCostMin / repairCostMax (whole dinars), and the report has
// repairCost { min, max, isPartial, notice } or null. The notice already says it is an estimate (and the partial sentence).
// "200 – 500 د.أ" (or "300 د.أ" when both are the same)
export function formatRepairRange(min, max) {
  const n = (v) => Number(v).toLocaleString('en-US');
  return min === max ? `${n(min)} د.أ` : `${n(min)} – ${n(max)} د.أ`;
}

// GET /client/bookings/{bookingId}/report (only an issued report; 404 REPORT_NOT_READY before that)
export function getClientReport(bookingId) {
  return api(`/client/bookings/${encodeURIComponent(bookingId)}/report`);
}

// GET /office/orders/{bookingId}/report (draft or issued; 404 REPORT_NOT_READY if the engineer has not started it)
export function getOfficeReport(bookingId) {
  return api(`/office/orders/${encodeURIComponent(bookingId)}/report`);
}

// GET /reports/verify/{token} (public, no login): what the QR on a report opens
// -> { reportNo, officeName, officeCity (of the office, not the property), engineerName, issuedAt, overallScore, propertyType }
// 404 REPORT_NOT_FOUND: a wrong code, or a report that was never issued
export function verifyReport(token) {
  return api(`/reports/verify/${encodeURIComponent(token)}`);
}

// Downloads the PDF (needs the login token, so it is fetched and saved from a blob)
export async function downloadReportPdf(report) {
  const blob = await apiBlob(report.pdfUrl);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${report.reportNo}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// White card used by the report pages and the report body
export const reportCard = { backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '24px 28px' };

// The AI explanation (aiStatus: 'None' | 'Pending' | 'Ready' | 'Failed'; aiExplanation only when Ready):
// { overview, sections: [{ sectionTypeId, explanation, meaning, action, urgency }],
//   priorities: [{ sectionTypeId, reason, urgency }] }  urgency: 'None' | 'Monitor' | 'Soon' | 'Immediate'
export function urgencyBadge(urgency) {
  switch (urgency) {
    case 'Immediate': return { label: 'عاجل', bg: 'var(--danger-bg)', color: 'var(--danger-text)' };
    case 'Soon': return { label: 'قريباً', bg: 'var(--warning-bg)', color: 'var(--warning-text)' };
    case 'Monitor': return { label: 'للمتابعة', bg: 'var(--primary-light)', color: 'var(--primary-text)' };
    default: return { label: 'لا يتطلب إجراءً', bg: 'var(--success-bg)', color: 'var(--success-text)' };
  }
}

// Arabic label + colours of a section rating (null = not rated)
export function ratingBadge(rating) {
  const found = RATINGS.find((r) => r.key === rating);
  if (!found) return { label: 'لم يُقيَّم', bg: 'var(--bg-muted)', color: 'var(--text-sub)' };
  const colours = {
    Ok: { bg: 'var(--success-bg)', color: 'var(--success-text)' },
    NeedsMaintenance: { bg: 'var(--warning-bg)', color: 'var(--warning-text)' },
    Bad: { bg: 'var(--danger-bg)', color: 'var(--danger-text)' },
    NotApplicable: { bg: 'var(--bg-muted)', color: 'var(--text-sub)' },
  };
  return { label: found.label, ...colours[found.key] };
}

function commonMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return null;
}

// Arabic message when loading the report fails. `role` is 'client' or 'office'.
export function reportViewErrorMessage(err, role = 'client') {
  if (err?.code === 'REPORT_NOT_READY') {
    return role === 'office'
      ? 'لم يبدأ المهندس بكتابة هذا التقرير بعد.'
      : 'التقرير غير جاهز بعد. سيظهر هنا فور أن يصدره المهندس.';
  }
  if (err?.status === 404) return 'هذا التقرير غير موجود.';
  if (err?.status === 403) return 'ليس لديك صلاحية لعرض هذا التقرير.';
  return commonMessage(err) ?? 'تعذّر تحميل التقرير. حاول مرة أخرى.';
}

// Arabic message when the verify page can't get an answer (a 404 is an answer: the page shows it itself)
export function verifyErrorMessage(err) {
  return commonMessage(err) ?? 'تعذّر التحقق من التقرير الآن. حاول مرة أخرى.';
}

// Arabic message when the PDF download fails
export function pdfErrorMessage(err) {
  if (err?.code === 'REPORT_NOT_READY') return 'ملف PDF يتوفر بعد إصدار التقرير.';
  if (err?.code === 'PDF_FAILED') return 'تعذّر إنشاء ملف PDF الآن. حاول لاحقاً.';
  if (err?.status === 404) return 'ملف التقرير غير متوفر.';
  return commonMessage(err) ?? 'تعذّر تنزيل ملف PDF. حاول مرة أخرى.';
}
