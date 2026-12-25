import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getUser } from '../../api/client';
import { propertyTypeLabel } from '../../api/offices';
import LocationView from '../../components/LocationView';
import { formatAppointment, bookingNumber } from '../../api/bookings';
import {
  ENGINEER_TABS, listInspections, startInspection, inspectionsLoadErrorMessage, startErrorMessage,
} from '../../api/engineerInspections';

// GET /engineer/inspections, POST /engineer/inspections/{id}/start

const PAGE_SIZE = 10;

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' };

const pagerButton = (disabled) => ({
  padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)',
  color: disabled ? 'var(--text-faint)' : 'var(--primary-text)', fontSize: '13px', fontWeight: '700',
  cursor: disabled ? 'not-allowed' : 'pointer'
});

// the badge of one inspection, from the API fields
function badgeOf(item) {
  if (item.status === 'Completed') return { text: 'مكتمل', style: { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' } };
  if (item.status === 'InProgress') {
    return item.reportStatus === 'Draft'
      ? { text: 'مسودة التقرير', style: { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)' } }
      : { text: 'بانتظار التقرير', style: { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)' } };
  }
  if (item.isToday) return { text: 'اليوم', style: { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' } };
  return { text: 'موعد قادم', style: { backgroundColor: 'var(--info-bg)', color: 'var(--info-text)' } };
}

const primaryButton = {
  backgroundColor: 'var(--primary)', color: '#ffffff', padding: '10px 22px', borderRadius: '8px', fontSize: '14px',
  fontWeight: '700', textDecoration: 'none', boxShadow: 'var(--shadow-md)', border: 'none'
};

export default function EngineerInspections() {
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState('upcoming');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: null });
  const [lastData, setLastData] = useState(null);

  const [startingId, setStartingId] = useState(null);
  const [startError, setStartError] = useState('');

  const requestKey = JSON.stringify({ tab, page, reloadKey });
  const loading = result.key !== requestKey;

  useEffect(() => {
    let ignore = false;
    const { tab: t, page: p } = JSON.parse(requestKey);
    listInspections({ tab: t, page: p, pageSize: PAGE_SIZE })
      .then((res) => {
        if (ignore) return;
        setResult({ key: requestKey, data: res, error: null });
        setLastData(res);
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: requestKey, data: null, error: err });
      });
    return () => { ignore = true; };
  }, [requestKey, navigate, location.pathname]);

  const data = loading ? lastData : result.data;
  const error = loading ? null : result.error;
  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const stats = [
    { label: 'قادمة', value: data?.counts?.upcoming },
    { label: 'بانتظار التقرير', value: data?.counts?.['in-progress'] },
    { label: 'مكتملة', value: data?.counts?.completed },
  ];

  const chooseTab = (key) => {
    setTab(key);
    setPage(1);
    setStartError('');
  };

  // start the inspection, then open its report
  const start = async (item) => {
    setStartingId(item.id);
    setStartError('');
    try {
      await startInspection(item.id);
      navigate(`/engineer/write-report/${item.id}`);
    } catch (err) {
      if (err.status === 401) {
        navigate('/login', { replace: true, state: { from: location.pathname } });
        return;
      }
      setStartError(startErrorMessage(err, item));
      if (err.status === 409) setReloadKey((k) => k + 1);   // show the real state of the list
      setStartingId(null);
    }
  };

  return (
    <div style={{ maxWidth: '960px' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>
          فحوصاتي
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          أهلاً {getUser()?.fullName}، هذه الفحوصات المسندة لك من المكتب.
        </p>
      </div>

      {/* Stat Counters (from the API counts) */}
      <div className="tq-r-many" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '32px' }}>
        {stats.map((s) => (
          <div key={s.label} style={{ ...card, padding: '24px', textAlign: 'center' }}>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: '600' }}>
              {s.label}
            </div>
            <div style={{ fontSize: '36px', fontWeight: '800', color: 'var(--text-main)' }}>
              {s.value ?? '—'}
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {ENGINEER_TABS.map((t) => {
          const isSelected = tab === t.key;
          const count = data?.counts?.[t.key];
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => chooseTab(t.key)}
              style={{
                padding: '6px 16px', borderRadius: '20px', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
                backgroundColor: isSelected ? 'var(--success-bg)' : 'var(--primary-light)', color: isSelected ? 'var(--success-text)' : 'var(--primary-text)'
              }}
            >
              {t.label}{count !== undefined ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>

      {startError && (
        <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '12px 16px', fontSize: '14px', marginBottom: '16px' }}>
          {startError}
        </div>
      )}

      {error && (
        <div role="alert" style={{ ...card, border: '1px solid var(--danger-border)', padding: '24px', color: 'var(--danger-text)', fontSize: '14px' }}>
          <p style={{ margin: '0 0 12px' }}>{inspectionsLoadErrorMessage(error)}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            style={{ color: 'var(--primary-text)', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', borderRadius: '8px', padding: '8px 18px', fontWeight: '700', cursor: 'pointer' }}
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {!error && !data && (
        <div style={{ ...card, padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
          جارٍ تحميل فحوصاتك…
        </div>
      )}

      {!error && data && items.length === 0 && (
        <div style={{ ...card, padding: '40px 24px', textAlign: 'center', color: 'var(--text-sub)', fontSize: '15px', opacity: loading ? 0.6 : 1 }}>
          لا توجد فحوصات في هذا التصنيف.
        </div>
      )}

      {/* Inspection Cards List */}
      {!error && items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', opacity: loading ? 0.6 : 1, transition: 'opacity 0.15s' }}>
          {items.map((item) => {
            const badge = badgeOf(item);
            const starting = startingId === item.id;
            return (
              <div
                key={item.id}
                style={{ ...card, padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}
              >
                {/* Info (Right side in RTL) */}
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>
                    {propertyTypeLabel(item.propertyType)}، {item.address}
                    <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-faint)', marginInlineStart: '10px' }}>
                      #{bookingNumber(item.id)}
                    </span>
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>
                    {formatAppointment(item)} · {item.clientName}
                    {item.clientPhone ? ` (${item.clientPhone})` : ''} · {propertyTypeLabel(item.propertyType)} {item.areaM2} م²
                  </p>
                  <div style={{ marginTop: '10px' }}>
                    <LocationView compact lat={item.lat} lng={item.lng} locationUrl={item.locationUrl} />
                  </div>
                </div>

                {/* Actions / Badges (Left side in RTL) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {item.canStart && (
                    <button
                      type="button"
                      disabled={startingId !== null}
                      onClick={() => start(item)}
                      style={{ ...primaryButton, opacity: startingId !== null && !starting ? 0.6 : 1, cursor: startingId !== null ? 'not-allowed' : 'pointer' }}
                    >
                      {starting ? 'جارٍ البدء…' : 'ابدأ الفحص'}
                    </button>
                  )}

                  {item.status === 'InProgress' && (
                    <Link to={`/engineer/write-report/${item.id}`} style={primaryButton}>
                      {item.reportStatus === 'Draft' ? 'أكمل التقرير' : 'ابدأ التقرير'}
                    </Link>
                  )}

                  {item.status === 'Paid' && !item.canStart && (
                    <span style={{ fontSize: '12px', color: 'var(--text-faint)' }}>يمكن البدء يوم الفحص</span>
                  )}

                  <span style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '700', ...badge.style }}>
                    {badge.text}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Paging */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} style={pagerButton(page <= 1 || loading)}>
                السابق
              </button>
              <span style={{ fontSize: '13px', color: 'var(--text-sub)', fontWeight: '600' }}>صفحة {page} من {totalPages}</span>
              <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} style={pagerButton(page >= totalPages || loading)}>
                التالي
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
