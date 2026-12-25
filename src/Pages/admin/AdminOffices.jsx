import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  listAdminOffices, suspendOffice, reactivateOffice, featureOffice, unfeatureOffice,
  adminErrorMessage, ammanDay, FEATURE_MAX_DAYS, lastFeaturedDay, formatLastFeaturedDay,
} from '../../api/admin';

const PAGE_SIZE = 20;
const REASON_MIN = 5;     // same limits as the backend (SuspendOfficeRequest)
const REASON_MAX = 500;

const FEATURED_TAB = 'Featured';   // not a status: the offices whose paid featured period is running (any status)

const TABS = [
  { key: '', label: 'الكل' },
  { key: 'Active', label: 'نشطة' },
  { key: 'Incomplete', label: 'ملفه غير مكتمل' },
  { key: 'Suspended', label: 'موقوفة' },
  { key: FEATURED_TAB, label: 'مميزة' },
];

const BADGES = {
  Active: { text: 'نشطة', style: { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', border: '1px solid var(--success-border)' } },
  Incomplete: { text: 'ملفه غير مكتمل', style: { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', border: '1px solid var(--warning-border)' } },
  Suspended: { text: 'موقوفة', style: { backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', border: '1px solid var(--danger-border)' } },
};

const thStyle = { padding: '16px 20px', fontWeight: '600' };
const cellStyle = { padding: '16px 20px', color: 'var(--text-sub)' };
const actionStyle = { fontWeight: '700', fontSize: '13px', cursor: 'pointer', background: 'none', border: 'none' };
const outlineButton = { border: '1.5px solid var(--primary)', color: 'var(--primary)', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 16px', fontWeight: '700', fontSize: '13px', cursor: 'pointer' };
const boxStyle = { borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' };

export default function AdminOffices() {
  const navigate = useNavigate();
  const location = useLocation();

  const [status, setStatus] = useState('');
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [counts, setCounts] = useState(null);          // kept while a new tab loads
  const [featuredCount, setFeaturedCount] = useState(null);

  const [suspending, setSuspending] = useState(null);  // the office being suspended
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [featuring, setFeaturing] = useState(null);   // the office being featured
  const [until, setUntil] = useState('');              // last featured day, yyyy-MM-dd
  const [untilError, setUntilError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);          // { ok, text }

  const requestKey = JSON.stringify([status, search, page, reload]);
  const loading = result.key !== requestKey;
  const data = loading ? null : result.data;
  const loadError = loading ? null : result.error;

  useEffect(() => {
    let ignore = false;
    const featuredTab = status === FEATURED_TAB;
    listAdminOffices({ status: featuredTab ? '' : status, featured: featuredTab ? true : '', search, page, pageSize: PAGE_SIZE })
      .then((response) => {
        if (ignore) return;
        setResult({ key: requestKey, data: response, error: null });
        setCounts(response.statusCounts);
        setFeaturedCount(response.featuredCount ?? 0);
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [status, search, page, requestKey, navigate, location.pathname]);

  const countOf = (key) => {
    if (key === FEATURED_TAB) return featuredCount;
    if (!counts) return null;
    return key ? counts[key] ?? 0 : Object.values(counts).reduce((sum, n) => sum + n, 0);
  };

  const chooseTab = (key) => {
    setStatus(key);
    setPage(1);
    setSuspending(null);
    setFeaturing(null);
    setNotice(null);
  };

  const submitSearch = (e) => {
    e.preventDefault();
    setSearch(searchText.trim());
    setPage(1);
    setSuspending(null);
    setFeaturing(null);
  };

  const openSuspend = (office) => {
    setFeaturing(null);
    setSuspending(office);
    setReason('');
    setReasonError('');
    setNotice(null);
  };

  // after suspend / reactivate: new list and new counts
  const refresh = () => {
    setReload((n) => n + 1);
  };

  const fail = (err) => {
    if (err.status === 401) {
      navigate('/login', { replace: true, state: { from: location.pathname } });
      return;
    }
    setNotice({ ok: false, text: adminErrorMessage(err) });
    // what is on screen is out of date
    if (err.status === 409 || err.status === 404) {
      setSuspending(null);
      setFeaturing(null);
      refresh();
    }
  };

  const emailNote = (sent) => (sent ? ' أرسلنا بريداً إلى مدير المكتب.' : ' تعذّر إرسال البريد إلى مدير المكتب.');

  const confirmSuspend = async (e) => {
    e.preventDefault();
    const text = reason.trim();
    if (text.length < REASON_MIN || text.length > REASON_MAX) {
      setReasonError(`اكتب سبب الإيقاف (من ${REASON_MIN} إلى ${REASON_MAX} حرف).`);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await suspendOffice(suspending.id, text);
      const cancelled = response.cancelledBookings
        ? ` أُلغي ${response.cancelledBookings} طلب غير مدفوع وأُبلغ العملاء.`
        : '';
      setNotice({ ok: response.emailSent, text: `تم تعليق حساب ${suspending.name}.${cancelled}${emailNote(response.emailSent)}` });
      setSuspending(null);
      refresh();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const reactivate = async (office) => {
    setBusy(true);
    setNotice(null);
    setSuspending(null);
    try {
      const response = await reactivateOffice(office.id);
      const state = response.status === 'Active' ? 'وصار ظاهراً للعملاء' : 'لكن ملفه غير مكتمل فلا يظهر للعملاء بعد';
      setNotice({ ok: response.emailSent, text: `تمت إعادة تفعيل ${office.name}، ${state}.${emailNote(response.emailSent)}` });
      refresh();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  // Featured placement: the deal is made outside the platform, the admin only enters the last featured day
  const openFeature = (office) => {
    setSuspending(null);
    setFeaturing(office);
    setUntil(office.isFeatured ? lastFeaturedDay(office.featuredUntil) : ammanDay(30));
    setUntilError('');
    setNotice(null);
  };

  const confirmFeature = async (e) => {
    e.preventDefault();
    if (!until) {
      setUntilError('اختر آخر يوم للتمييز.');
      return;
    }
    if (until < ammanDay(0) || until > ammanDay(FEATURE_MAX_DAYS)) {
      setUntilError('اختر يوماً من اليوم وحتى سنة من الآن.');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await featureOffice(featuring.id, until);
      setNotice({ ok: true, text: `صار ${featuring.name} مميزاً حتى ${formatLastFeaturedDay(response.featuredUntil)}.` });
      setFeaturing(null);
      refresh();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const unfeature = async (office) => {
    setBusy(true);
    setNotice(null);
    setSuspending(null);
    setFeaturing(null);
    try {
      await unfeatureOffice(office.id);
      setNotice({ ok: true, text: `أُلغي تمييز ${office.name}.` });
      refresh();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div style={{ maxWidth: '1000px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>
          المكاتب
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          إدارة حسابات المكاتب: إيقافها وإعادة تفعيلها وتمييزها.
        </p>
      </div>

      {/* Tabs + search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {TABS.map((tab) => {
            const selected = status === tab.key;
            // the featured tab is not a status, so it gets the amber of the "featured" badge
            const colors = tab.key === FEATURED_TAB
              ? { backgroundColor: selected ? 'var(--warning-bg)' : 'var(--bg-card)', color: 'var(--warning-text)', borderColor: selected ? '#d97706' : 'var(--warning-border)' }
              : {
                backgroundColor: selected ? 'var(--primary-light)' : 'var(--bg-card)',
                color: selected ? 'var(--primary)' : 'var(--text-sub)',
                borderColor: selected ? 'var(--primary)' : 'var(--border-strong)',
              };
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={selected}
                onClick={() => chooseTab(tab.key)}
                style={{ padding: '8px 16px', borderRadius: '20px', border: '1px solid', fontSize: '13px', fontWeight: '700', cursor: 'pointer', ...colors }}
              >
                {tab.label}{countOf(tab.key) === null ? '' : ` (${countOf(tab.key)})`}
              </button>
            );
          })}
        </div>
        <form onSubmit={submitSearch} role="search" style={{ display: 'flex', gap: '8px' }}>
          <input type="search" autoComplete="off" aria-label="بحث عن مكتب" placeholder="الاسم أو المدينة أو رقم الترخيص" value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: '240px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '13px' }} />
          <button type="submit" style={outlineButton}>بحث</button>
        </form>
      </div>

      {notice && (
        <div role={notice.ok ? 'status' : 'alert'}
          style={{ ...boxStyle, ...(notice.ok ? { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' } : { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)' }) }}>
          {notice.text}
        </div>
      )}

      {loadError && (
        <div role="alert" style={{ ...boxStyle, backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{adminErrorMessage(loadError)}</span>
          <button type="button" onClick={() => setReload((n) => n + 1)} style={outlineButton}>إعادة المحاولة</button>
        </div>
      )}

      {/* Suspend: the reason is required and emailed to the office */}
      {suspending && (
        <form onSubmit={confirmSuspend} aria-label="تعليق المكتب"
          style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--danger-border)', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>تعليق حساب {suspending.name}</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px' }}>
            لن يظهر المكتب للعملاء حتى ترفع التعليق. السبب يُرسل إلى مدير المكتب ويُحفظ في السجل.
          </p>
          <textarea aria-label="سبب الإيقاف" rows={3} maxLength={REASON_MAX} value={reason}
            onChange={(e) => { setReason(e.target.value); setReasonError(''); }}
            style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', resize: 'vertical', fontFamily: 'inherit' }} />
          {reasonError && <div role="alert" style={{ color: 'var(--danger-text)', fontSize: '13px', marginTop: '6px' }}>{reasonError}</div>}
          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button type="submit" disabled={busy}
              style={{ backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 20px', fontWeight: '700', fontSize: '13px', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.7 : 1 }}>
              {busy ? 'جارٍ التعليق…' : 'تأكيد التعليق'}
            </button>
            <button type="button" onClick={() => setSuspending(null)} style={outlineButton}>إلغاء</button>
          </div>
        </form>
      )}

      {/* Feature: shows the office in the "featured" section of the home page until the chosen day */}
      {featuring && (
        <form onSubmit={confirmFeature} aria-label="تمييز المكتب"
          style={{ backgroundColor: 'var(--bg-card)', border: '1.5px solid var(--warning-border)', borderRadius: '12px', padding: '20px', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>
            {featuring.isFeatured ? 'تعديل تمييز' : 'تمييز'} {featuring.name}
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px' }}>
            يظهر المكتب في قسم «شركات مميزة» بالصفحة الرئيسية حتى نهاية اليوم الذي تختاره (بتوقيت الأردن).
          </p>
          <label htmlFor="feature-until" style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-sub)', marginBottom: '6px' }}>
            آخر يوم للتمييز
          </label>
          <input id="feature-until" type="date" value={until} min={ammanDay(0)} max={ammanDay(FEATURE_MAX_DAYS)}
            onChange={(e) => { setUntil(e.target.value); setUntilError(''); }}
            style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', fontSize: '14px', fontFamily: 'inherit' }} />
          {untilError && <div role="alert" style={{ color: 'var(--danger-text)', fontSize: '13px', marginTop: '6px' }}>{untilError}</div>}
          <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
            <button type="submit" disabled={busy}
              style={{ backgroundColor: '#d97706', color: '#fff', border: 'none', borderRadius: '8px', padding: '9px 20px', fontWeight: '700', fontSize: '13px', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.7 : 1 }}>
              {busy ? 'جارٍ الحفظ…' : 'تأكيد التمييز'}
            </button>
            <button type="button" onClick={() => setFeaturing(null)} style={outlineButton}>إلغاء</button>
          </div>
        </form>
      )}

      {/* Offices Table Card */}
      <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={thStyle}>المكتب</th>
              <th style={thStyle}>المدينة</th>
              <th style={thStyle}>المهندسون</th>
              <th style={thStyle}>الأسعار</th>
              <th style={thStyle}>الحالة</th>
              <th style={{ ...thStyle, textAlign: 'center' }}>إجراء</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ التحميل…</td></tr>
            )}
            {data && data.items.length === 0 && (
              <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>{status === FEATURED_TAB && !search ? 'لا توجد مكاتب مميزة حالياً.' : 'لا توجد مكاتب مطابقة.'}</td></tr>
            )}
            {data && data.items.map((office) => {
              const badge = BADGES[office.status] ?? { text: office.status, style: {} };
              return (
                <tr key={office.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '16px 20px' }}>
                    <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{office.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-faint)' }}>
                      ترخيص {office.licenseNo}{office.ownerEmail ? <> · <span dir="ltr">{office.ownerEmail}</span></> : null}
                    </div>
                  </td>
                  <td style={cellStyle}>{office.city}</td>
                  <td style={cellStyle}>{office.activeEngineers}</td>
                  <td style={cellStyle}>{office.priceCount}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{ padding: '4px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: '700', whiteSpace: 'nowrap', ...badge.style }}>
                      {badge.text}
                    </span>
                    {office.isFeatured && (
                      <div style={{ marginTop: '6px', fontSize: '12px', fontWeight: '700', color: 'var(--warning-text)' }}>
                        مميّز حتى {formatLastFeaturedDay(office.featuredUntil)}
                        {office.status !== 'Active' && ' (لا يظهر الآن لأن المكتب غير نشط)'}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                    {office.status === 'Suspended' ? (
                      <button type="button" disabled={busy} onClick={() => reactivate(office)} style={{ ...actionStyle, color: 'var(--primary)' }}>
                        إعادة التفعيل
                      </button>
                    ) : (
                      <button type="button" disabled={busy} onClick={() => openSuspend(office)} style={{ ...actionStyle, color: 'var(--danger-text)' }}>
                        تعليق الحساب
                      </button>
                    )}
                    {office.status === 'Active' && (
                      <div style={{ marginTop: '6px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
                        <button type="button" disabled={busy} onClick={() => openFeature(office)} style={{ ...actionStyle, color: 'var(--warning-text)' }}>
                          {office.isFeatured ? 'تعديل التمييز' : 'تمييز المكتب'}
                        </button>
                        {office.isFeatured && (
                          <button type="button" disabled={busy} onClick={() => unfeature(office)} style={{ ...actionStyle, color: 'var(--text-muted)' }}>
                            إلغاء التمييز
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {data && data.total > PAGE_SIZE && (
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', alignItems: 'center', padding: '14px', fontSize: '13px', color: 'var(--text-muted)' }}>
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} style={{ ...outlineButton, opacity: page <= 1 ? 0.4 : 1 }}>السابق</button>
            <span>صفحة {page} من {pages}</span>
            <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} style={{ ...outlineButton, opacity: page >= pages ? 0.4 : 1 }}>التالي</button>
          </div>
        )}
      </div>
    </div>
  );
}