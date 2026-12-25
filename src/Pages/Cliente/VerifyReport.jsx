import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { propertyTypeLabel } from '../../api/offices';
import { verifyReport, verifyErrorMessage } from '../../api/reportView';

// The page behind the QR of a report: GET /reports/verify/{token}. Public, and mostly opened on a phone,
// so it has its own small header instead of the site's navbar.

const card = {
  backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '28px 22px',
  boxShadow: '0 1px 3px rgba(0,0,0,0.03)', textAlign: 'center',
};
const button = {
  backgroundColor: '#0d6e75', color: '#ffffff', padding: '11px 26px', borderRadius: '8px', border: 'none',
  fontSize: '14px', fontWeight: '700', fontFamily: 'inherit', cursor: 'pointer',
};

const issueDate = new Intl.DateTimeFormat('ar-u-nu-latn', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Amman',
});

// issuedAt is UTC, sent without a "Z"
function formatIssueDate(iso) {
  if (!iso) return '—';
  return issueDate.format(new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`));
}

function Mark({ ok }) {
  return (
    <div aria-hidden="true" style={{
      width: '64px', height: '64px', borderRadius: '50%', margin: '0 auto 16px', display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontSize: '30px', fontWeight: '800',
      backgroundColor: ok ? 'var(--success-bg)' : 'var(--danger-bg)', color: ok ? 'var(--success-text)' : 'var(--danger-text)',
    }}>
      {ok ? '✓' : '✕'}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '12px 0', borderTop: '1px solid var(--border-light)', fontSize: '14px' }}>
      <dt style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{label}</dt>
      <dd style={{ margin: 0, fontWeight: '700', color: 'var(--text-main)', textAlign: 'left' }}>{children}</dd>
    </div>
  );
}

function GenuineReport({ report }) {
  return (
    <div style={card}>
      <Mark ok />
      <h1 style={{ fontSize: '21px', fontWeight: '800', color: 'var(--success-text)', margin: '0 0 6px' }}>تقرير أصلي</h1>
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 20px', lineHeight: 1.7 }}>
        هذا التقرير صادر عن منصة تفقّد.
      </p>

      <dl style={{ margin: 0, textAlign: 'right' }}>
        <Row label="رقم التقرير"><span dir="ltr">{report.reportNo}</span></Row>
        <Row label="الدرجة">{report.overallScore ?? '—'} من 100</Row>
        <Row label="تاريخ الإصدار">{formatIssueDate(report.issuedAt)}</Row>
        <Row label="المكتب">{report.officeName}{report.officeCity ? `، ${report.officeCity}` : ''}</Row>
        <Row label="المهندس">{report.engineerName}</Row>
        <Row label="نوع العقار">{propertyTypeLabel(report.propertyType)}</Row>
      </dl>

      <div role="note" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', borderRadius: '10px', padding: '12px 14px', marginTop: '16px', fontSize: '13px', lineHeight: 1.7, textAlign: 'right' }}>
        قارن هذه البيانات مع التقرير الذي بين يديك. إذا اختلف الرقم أو الدرجة أو التاريخ، فالنسخة التي معك معدّلة.
      </div>
    </div>
  );
}

function UnknownReport() {
  return (
    <div style={card}>
      <Mark />
      <h1 style={{ fontSize: '21px', fontWeight: '800', color: 'var(--danger-text)', margin: '0 0 8px' }}>التقرير غير موجود</h1>
      <p style={{ fontSize: '14px', color: 'var(--text-sub)', margin: 0, lineHeight: 1.8 }}>
        لا يوجد تقرير صادر عن تفقّد بهذا الرمز. امسح رمز QR مرة أخرى من التقرير نفسه. إذا تكررت النتيجة، فلا تعتمد على هذه النسخة.
      </p>
    </div>
  );
}

export default function VerifyReport() {
  const { token } = useParams();
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const requestKey = `${token}|${reloadKey}`;
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    verifyReport(token)
      .then((data) => { if (!ignore) setResult({ key: requestKey, data, error: null }); })
      .catch((error) => { if (!ignore) setResult({ key: requestKey, data: null, error }); });
    return () => { ignore = true; };
  }, [token, requestKey]);

  let content;
  if (loading) {
    content = <div role="status" style={{ ...card, color: 'var(--text-muted)', fontSize: '14px' }}>جارٍ التحقق من التقرير…</div>;
  } else if (result.data) {
    content = <GenuineReport report={result.data} />;
  } else if (result.error.status === 404) {
    content = <UnknownReport />;
  } else {
    // no answer at all: never say the report is fake here
    content = (
      <div role="alert" style={card}>
        <p style={{ fontSize: '14px', color: 'var(--text-sub)', margin: '0 0 18px', lineHeight: 1.8 }}>{verifyErrorMessage(result.error)}</p>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)} style={button}>إعادة المحاولة</button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <main style={{ maxWidth: '460px', margin: '0 auto', padding: '28px 16px 48px' }}>
        <div style={{ textAlign: 'center', marginBottom: '22px' }}>
          <Link to="/" aria-label="تفقّد، الصفحة الرئيسية">
            <img src="/tafaqqad-logo.svg" alt="" className="tq-logo-adaptive" style={{ height: '38px' }} />
          </Link>
          <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)', marginTop: '8px' }}>التحقق من تقرير الفحص</div>
        </div>
        {content}
      </main>
    </div>
  );
}
