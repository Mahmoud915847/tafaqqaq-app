import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import OfficePage from '../../components/OfficePage';
import ReportBody from '../../components/ReportBody';
import { propertyTypeLabel } from '../../api/offices';
import { formatUtcDate } from '../../api/bookings';
import {
  getOfficeReport, downloadReportPdf, reportViewErrorMessage, pdfErrorMessage, reportCard,
} from '../../api/reportView';

// GET /office/orders/{id}/report (the id in the address is the booking id), GET /reports/{id}/pdf
// Read-only. The office also sees a draft that the engineer has not issued yet.

const outlineBtn = {
  padding: '8px 18px', borderRadius: '8px', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)',
  color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', textDecoration: 'none', cursor: 'pointer',
};

export default function OfficeReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const loading = result.key !== id;

  useEffect(() => {
    let ignore = false;
    getOfficeReport(id)
      .then((data) => {
        if (!ignore) setResult({ key: id, data, error: null });
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: id, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [id, navigate, location.pathname]);

  const report = loading ? null : result.data;
  const error = loading ? null : result.error;

  const downloadPdf = async () => {
    setPdfBusy(true);
    setPdfError('');
    try {
      await downloadReportPdf(report);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true, state: { from: location.pathname } });
        return;
      }
      setPdfError(pdfErrorMessage(err));
    } finally {
      setPdfBusy(false);
    }
  };

  const backLink = <Link to="/company/orders" style={outlineBtn}>رجوع للطلبات</Link>;

  if (loading) {
    return (
      <OfficePage title="تقرير الفحص" width="1040px">
        <div style={{ ...reportCard, textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ تحميل التقرير...</div>
      </OfficePage>
    );
  }

  if (error || !report) {
    return (
      <OfficePage title="تقرير الفحص" width="1040px">
        <div style={{ ...reportCard, textAlign: 'center' }}>
          <p role="alert" style={{ color: 'var(--text-sub)', fontSize: '14px', margin: '0 0 16px' }}>
            {reportViewErrorMessage(error, 'office')}
          </p>
          {backLink}
        </div>
      </OfficePage>
    );
  }

  const issued = report.status === 'Issued';

  return (
    <OfficePage title="تقرير الفحص" width="1040px">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>
          {propertyTypeLabel(report.property.type)} • {report.property.address}
          {report.issuedAt && ` • صدر بتاريخ ${formatUtcDate(report.issuedAt)}`} • {report.reportNo}
        </p>
        <div style={{ display: 'flex', gap: '10px' }}>
          {report.pdfUrl && (
            <button type="button" onClick={downloadPdf} disabled={pdfBusy}
              style={{ ...outlineBtn, opacity: pdfBusy ? 0.6 : 1, cursor: pdfBusy ? 'default' : 'pointer' }}>
              {pdfBusy ? 'جارٍ التنزيل...' : 'تحميل PDF'}
            </button>
          )}
          {backLink}
        </div>
      </div>

      {!issued && (
        <div style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>
          هذا التقرير مسودة، لم يصدره المهندس بعد. قد يتغير ما فيه، ولا يراه العميل حتى يُصدر.
        </div>
      )}

      {pdfError && (
        <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>
          {pdfError}
        </div>
      )}

      <ReportBody report={report} />
    </OfficePage>
  );
}
