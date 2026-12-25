import { api, apiBlob } from './client';
import { RATINGS } from './engineerReport';

// ---------- the issued report, read-only (client and office) ----------

// Both calls return the same shape:
// { id, bookingId, reportNo, status: 'Draft' | 'Issued', overallScore, issuedAt, pdfUrl, summary, inspectionDate,
//   officeName, engineerName, engineerSpecialty, property: {...}, aiStatus, aiExplanation (see below),
//   sections: [{ sectionTypeId, nameAr, weight, sortOrder, rating: null | 'Ok' | 'NeedsMaintenance' | 'Bad', notes,
//   photos: [{ id, url, caption, sortOrder }] }] }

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
export const reportCard = { backgroundColor: '#ffffff', borderRadius: '14px', border: '1px solid #e2e8f0', padding: '24px 28px' };

// The AI explanation (aiStatus: 'None' | 'Pending' | 'Ready' | 'Failed'; aiExplanation only when Ready):
// { overview, sections: [{ sectionTypeId, explanation, meaning, action, urgency }],
//   priorities: [{ sectionTypeId, reason, urgency }] }  urgency: 'None' | 'Monitor' | 'Soon' | 'Immediate'
export function urgencyBadge(urgency) {
  switch (urgency) {
    case 'Immediate': return { label: 'عاجل', bg: '#fee2e2', color: '#b91c1c' };
    case 'Soon': return { label: 'قريباً', bg: '#fef3c7', color: '#b45309' };
    case 'Monitor': return { label: 'للمتابعة', bg: '#e0f0f2', color: '#0d6e75' };
    default: return { label: 'لا يتطلب إجراءً', bg: '#e6f9f0', color: '#15803d' };
  }
}

// Arabic label + colours of a section rating (null = not rated)
export function ratingBadge(rating) {
  const found = RATINGS.find((r) => r.key === rating);
  if (!found) return { label: 'لم يُقيَّم', bg: '#f1f5f9', color: '#475569' };
  const colours = {
    Ok: { bg: '#e6f9f0', color: '#15803d' },
    NeedsMaintenance: { bg: '#fef3c7', color: '#b45309' },
    Bad: { bg: '#fee2e2', color: '#b91c1c' },
    NotApplicable: { bg: '#f1f5f9', color: '#475569' },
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
