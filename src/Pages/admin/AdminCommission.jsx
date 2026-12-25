import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import OfficePage from '../../components/OfficePage';
import { getCommission, adminErrorMessage } from '../../api/admin';
import { formatPrice } from '../../api/offices';

// "عمولة المنصة" (GET /admin/commission): what the platform earned, what is still pending, and the share of each office

const NO_PERIOD = { from: '', to: '' };

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-color)', padding: '24px 28px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' };
const labelStyle = { display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' };
const inputStyle = { padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px', backgroundColor: 'var(--bg-card)' };
const smallButton = { border: '1.5px solid var(--primary)', color: 'var(--primary)', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 16px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' };
const cell = { padding: '12px 8px', textAlign: 'right', whiteSpace: 'nowrap' };

function Stat({ label, value, hint }) {
  return (
    <div style={card}>
      <div style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', margin: '6px 0 4px' }}>{value}</div>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.7 }}>{hint}</div>
    </div>
  );
}

export default function AdminCommission() {
  const navigate = useNavigate();
  const location = useLocation();

  const [draft, setDraft] = useState(NO_PERIOD);       // what is typed
  const [period, setPeriod] = useState(NO_PERIOD);     // what is applied
  const [reload, setReload] = useState(0);
  const [formError, setFormError] = useState('');
  const [result, setResult] = useState({ key: null, data: null, error: null });

  const requestKey = JSON.stringify([period, reload]);
  const loading = result.key !== requestKey;
  const data = loading ? null : result.data;
  const error = loading ? null : result.error;

  useEffect(() => {
    let ignore = false;
    getCommission(period)
      .then((response) => { if (!ignore) setResult({ key: requestKey, data: response, error: null }); })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [period, requestKey, navigate, location.pathname]);

  const set = (field) => (e) => {
    const { value } = e.target;
    setFormError('');
    setDraft((d) => ({ ...d, [field]: value }));
  };

  const apply = (e) => {
    e.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      setFormError('تاريخ البداية يجب أن يسبق تاريخ النهاية.');
      return;
    }
    setPeriod(draft);
  };

  const clear = () => {
    setDraft(NO_PERIOD);
    setPeriod(NO_PERIOD);
    setFormError('');
  };

  return (
    <OfficePage title="عمولة المنصة" width="1000px">
      <form onSubmit={apply} aria-label="تحديد الفترة" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '20px' }}>
        <label style={labelStyle}>
          من تاريخ
          <input name="from" type="date" value={draft.from} onChange={set('from')} style={inputStyle} />
        </label>
        <label style={labelStyle}>
          إلى تاريخ
          <input name="to" type="date" value={draft.to} onChange={set('to')} style={inputStyle} />
        </label>
        <button type="submit" style={{ ...smallButton, backgroundColor: 'var(--primary)', color: '#fff' }}>تطبيق</button>
        <button type="button" onClick={clear} style={smallButton}>مسح</button>
      </form>

      {formError && <div role="alert" style={{ color: 'var(--danger-text)', fontSize: '13px', marginBottom: '12px' }}>{formError}</div>}
      {loading && <p role="status" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>جارٍ تحميل العمولة…</p>}

      {error && (
        <div role="alert" style={{ ...card, fontSize: '13px', color: 'var(--danger-text)' }}>
          <p style={{ marginBottom: '10px' }}>{adminErrorMessage(error)}</p>
          <button type="button" onClick={() => setReload((n) => n + 1)} style={smallButton}>إعادة المحاولة</button>
        </div>
      )}

      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
            <Stat label="العمولة المستحقة" value={formatPrice(data.earned.commission)}
              hint={`من ${formatPrice(data.earned.collected)} دفعها العملاء`} />
            <Stat label="عمولة معلّقة" value={formatPrice(data.pending.commission)}
              hint="حجوزات مدفوعة لم يصدر تقريرها بعد، ولا تتأثر بالفترة المختارة" />
            <Stat label="النسبة الحالية" value={`${data.currentPercent}%`}
              hint="تُخصم من حصة المكتب، ولا تزيد السعر على العميل" />
          </div>

          <div style={card}>
            <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 12px' }}>العمولة المستحقة حسب المكتب</h2>
            {data.offices.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0 }}>
                لا توجد عمولة مستحقة{period.from || period.to ? ' في هذه الفترة' : ' بعد'}. تُستحق العمولة عند إصدار التقرير.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                      {['المكتب', 'الحجوزات', 'المدفوع', 'العمولة', 'صافي المكتب'].map((h) => <th key={h} scope="col" style={cell}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {data.offices.map((o) => (
                      <tr key={o.officeId} style={{ borderTop: '1px solid var(--border-light)', color: 'var(--text-main)' }}>
                        <td style={{ ...cell, fontWeight: '700', whiteSpace: 'normal' }}>{o.officeName}</td>
                        <td style={cell}>{o.bookings}</td>
                        <td style={cell}>{formatPrice(o.collected)}</td>
                        <td style={{ ...cell, fontWeight: '700', color: 'var(--primary-text)' }}>{formatPrice(o.commission)}</td>
                        <td style={cell}>{formatPrice(o.officeNet)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </OfficePage>
  );
}
