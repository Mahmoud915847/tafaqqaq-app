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

// ---------- bento grid: the money at a glance (all numbers come from GET /admin/commission) ----------

const bento = { ...card, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 };
const bentoLabel = { fontSize: '13px', fontWeight: '600', color: 'var(--text-muted)' };
const bentoValue = { fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', lineHeight: 1.2 };
const bentoHint = { fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.7 };

// Arabic count word: 1 حجز، 2 حجزان، 3-10 حجوزات، 11+ حجزاً
function bookingsText(n) {
  if (n === 1) return 'حجز واحد';
  if (n === 2) return 'حجزان';
  return n <= 10 ? `${n} حجوزات` : `${n} حجزاً`;
}

function MoneyBento({ data }) {
  const offices = [...data.offices].sort((a, b) => b.commission - a.commission);
  const top = offices.slice(0, 4);
  const maxCommission = Math.max(1, ...top.map((o) => o.commission));
  const bookings = offices.reduce((sum, o) => sum + o.bookings, 0);
  const officeNet = offices.reduce((sum, o) => sum + o.officeNet, 0);
  const percent = Math.min(100, Math.max(0, Number(data.currentPercent) || 0));
  const R = 34;
  const C = 2 * Math.PI * R;

  return (
    <div className="tq-bento" style={{ marginBottom: '20px' }}>
      {/* 1: the big one */}
      <div className="tq-bento__big" style={{ ...bento, gap: '10px' }}>
        <div style={bentoLabel}>العمولة المستحقة</div>
        <div style={{ ...bentoValue, fontSize: '36px', color: 'var(--primary-text)' }}>{formatPrice(data.earned.commission)}</div>
        <div style={bentoHint}>من {formatPrice(data.earned.collected)} دفعها العملاء • {bookingsText(bookings)}</div>
        {top.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto', paddingTop: '10px' }}>
            {top.map((o) => (
              <div key={o.officeId}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-sub)', marginBottom: '3px', gap: '8px' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.officeName}</span>
                  <span style={{ fontWeight: '700', color: 'var(--text-main)', whiteSpace: 'nowrap' }}>{formatPrice(o.commission)}</span>
                </div>
                <div style={{ height: '8px', borderRadius: '4px', backgroundColor: 'var(--bg-muted)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.max(4, (o.commission / maxCommission) * 100)}%`, height: '100%', borderRadius: '4px', backgroundColor: 'var(--primary)' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2: pending */}
      <div style={bento}>
        <div style={bentoLabel}>عمولة معلّقة</div>
        <div style={{ ...bentoValue, color: 'var(--warning-text)' }}>{formatPrice(data.pending.commission)}</div>
        <div style={bentoHint}>حجوزات مدفوعة لم يصدر تقريرها بعد، ولا تتأثر بالفترة المختارة</div>
      </div>

      {/* 3: the current percent as a ring */}
      <div style={{ ...bento, alignItems: 'center', textAlign: 'center' }}>
        <div style={bentoLabel}>النسبة الحالية</div>
        <svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label={`${percent}%`}>
          <circle cx="44" cy="44" r={R} fill="none" stroke="var(--bg-muted)" strokeWidth="9" />
          <circle cx="44" cy="44" r={R} fill="none" stroke="var(--primary)" strokeWidth="9" strokeLinecap="round"
            strokeDasharray={`${(percent / 100) * C} ${C}`} transform="rotate(-90 44 44)" />
          <text x="44" y="50" textAnchor="middle" fontSize="18" fontWeight="800" fill="var(--text-main)">{percent}%</text>
        </svg>
        <div style={bentoHint}>تُخصم من حصة المكتب، ولا تزيد السعر على العميل</div>
      </div>

      {/* 4: what the clients paid, split into the platform and the offices */}
      <div className="tq-bento__wide" style={bento}>
        <div style={bentoLabel}>توزيع ما دفعه العملاء</div>
        <div style={{ display: 'flex', height: '14px', borderRadius: '7px', overflow: 'hidden', backgroundColor: 'var(--bg-muted)', margin: '6px 0' }}>
          {data.earned.collected > 0 && (
            <>
              <div style={{ width: `${(data.earned.commission / data.earned.collected) * 100}%`, backgroundColor: 'var(--primary)' }} />
              <div style={{ flex: 1, backgroundColor: 'var(--info-text)', opacity: 0.55 }} />
            </>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', fontSize: '13px' }}>
          <span style={{ color: 'var(--text-sub)' }}><b style={{ color: 'var(--primary-text)' }}>■</b> المنصة <b style={{ color: 'var(--text-main)' }}>{formatPrice(data.earned.commission)}</b></span>
          <span style={{ color: 'var(--text-sub)' }}><b style={{ color: 'var(--info-text)' }}>■</b> المكاتب <b style={{ color: 'var(--text-main)' }}>{formatPrice(officeNet)}</b></span>
        </div>
      </div>

      {/* 5: top office */}
      <div className="tq-bento__full" style={bento}>
        <div style={bentoLabel}>أعلى مكتب عمولة</div>
        <div style={{ ...bentoValue, fontSize: '20px', overflowWrap: 'anywhere' }}>{top[0]?.officeName ?? '—'}</div>
        <div style={bentoHint}>{top[0] ? `${formatPrice(top[0].commission)} من ${bookingsText(top[0].bookings)}` : 'لا توجد عمولة بعد'}</div>
      </div>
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
          <MoneyBento data={data} />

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
