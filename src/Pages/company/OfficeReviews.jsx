import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OfficePage from '../../components/OfficePage';
import ReviewList from '../../components/ReviewList';
import { getMyOfficeReviews } from '../../api/reviews';

// GET /office/reviews: what clients wrote about this office (read-only).
// To report an abusive comment the office sends the review number to the admin.

function ReviewNumber({ id }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(id).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '10px', fontSize: '11px', color: 'var(--text-faint)' }}>
      <span>رقم التقييم:</span>
      <span dir="ltr" style={{ fontFamily: 'monospace' }}>{id}</span>
      <button type="button" onClick={copy}
        style={{ border: 'none', background: 'none', color: 'var(--primary-text)', fontSize: '11px', fontWeight: '700', cursor: 'pointer', padding: 0 }}>
        {copied ? 'تم النسخ' : 'نسخ'}
      </button>
    </div>
  );
}

export default function OfficeReviews() {
  const navigate = useNavigate();
  const location = useLocation();

  // the session expired: log in again and come back here
  const fetchPage = useCallback((page) => getMyOfficeReviews({ page }).catch((err) => {
    if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
    throw err;
  }), [navigate, location.pathname]);

  return (
    <OfficePage title="آراء العملاء" width="760px">
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.8, margin: '0 0 20px' }}>
        هذه الآراء تظهر للجميع كما هي. إذا احتوى تعليق على إساءة، أرسل «رقم التقييم» إلى إدارة المنصة لمراجعته.
      </p>
      <ReviewList fetchPage={fetchPage} emptyText="لا توجد آراء بعد. ستظهر هنا بعد أن يقيّم العملاء فحوصاتهم المكتملة."
        renderExtra={(r) => <ReviewNumber id={r.id} />} />
    </OfficePage>
  );
}
