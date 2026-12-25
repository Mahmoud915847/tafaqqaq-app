import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ReportBody from '../../components/ReportBody';
import { getAds } from '../../api/ads';
import { propertyTypeLabel } from '../../api/offices';
import { formatUtcDate } from '../../api/bookings';
import {
  getClientReport, downloadReportPdf, reportViewErrorMessage, pdfErrorMessage, reportCard,
} from '../../api/reportView';

// GET /client/bookings/{id}/report (the id in the address is the booking id), GET /reports/{id}/pdf

const card = reportCard;
const outlineBtn = {
  padding: '8px 18px', borderRadius: '8px', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)',
  color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', textDecoration: 'none', cursor: 'pointer',
};

export default function InspectionReport() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const loading = result.key !== id;

  useEffect(() => {
    let ignore = false;
    getClientReport(id)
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

  // Ads under the sections that need work (GET /ads is public). A failed call just means no ads.
  const [adsResult, setAdsResult] = useState({ key: null, ads: [] });
  useEffect(() => {
    if (!report || report.isLand) return undefined;
    const needWork = [...report.sections]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((s) => s.rating === 'NeedsMaintenance' || s.rating === 'Bad')
      .map((s) => s.sectionTypeId);
    if (needWork.length === 0) return undefined;
    let ignore = false;
    getAds(needWork)
      .then((ads) => { if (!ignore) setAdsResult({ key: report.id, ads }); })
      .catch(() => {});
    return () => { ignore = true; };
  }, [report]);
  const ads = report && adsResult.key === report.id ? adsResult.ads : [];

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

  const backLink = (
    <Link to={`/booking/${id}`} style={outlineBtn}>رجوع للحجز</Link>
  );

  const shell = (children) => (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />
      <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '32px 24px 80px', width: '100%', flex: 1 }}>
        {children}
      </main>
      <Footer />
    </div>
  );

  if (loading) {
    return shell(<div style={{ ...card, textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ تحميل التقرير...</div>);
  }

  if (error || !report) {
    return shell(
      <div style={{ ...card, textAlign: 'center' }}>
        <p role="alert" style={{ color: 'var(--text-sub)', fontSize: '14px', margin: '0 0 16px' }}>
          {reportViewErrorMessage(error)}
        </p>
        {backLink}
      </div>
    );
  }

  const p = report.property;

  return shell(
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', marginBottom: '28px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>تقرير فحص عقار</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>
            {propertyTypeLabel(p.type)} • {p.address}
            {report.issuedAt && ` • صدر بتاريخ ${formatUtcDate(report.issuedAt)}`} • {report.reportNo}
          </p>
        </div>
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

      {pdfError && (
        <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>
          {pdfError}
        </div>
      )}

      <ReportBody report={report} ads={ads} />

      <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center' }}>
        أعدّ هذا التقرير المهندس المسؤول عن الفحص، وهو المسؤول عن التقييم الفني.
      </div>
    </>
  );
}
