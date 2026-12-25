import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listAdRequests, adminAdsErrorMessage, AD_REQUEST_TABS, AD_REQUEST_BADGES } from '../../api/ads';

// GET /admin/ad-requests: applications of maintenance companies that want to advertise.

const cell = { padding: '16px 20px', color: 'var(--text-sub)' };

export default function AdminAdRequests() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('Pending');
  const [counts, setCounts] = useState({});
  const [result, setResult] = useState({ tab: null, items: [], error: '' });
  const loading = result.tab !== tab;
  const items = loading ? [] : result.items;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let ignore = false;
    listAdRequests({ status: tab, pageSize: 100 })
      .then((data) => {
        if (ignore) return;
        setResult({ tab, items: data.items ?? [], error: '' });
        setCounts(data.counts ?? {});
      })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true });
        else setResult({ tab, items: [], error: adminAdsErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, [tab, navigate]);

  return (
    <div style={{ maxWidth: '1000px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>طلبات الإعلانات</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          راجع طلبات شركات الصيانة، واختر الأقسام التي يظهر فيها الإعلان ومدته عند الموافقة.
        </p>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {AD_REQUEST_TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
            style={{
              padding: '8px 16px', borderRadius: '20px', border: '1px solid', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
              backgroundColor: tab === t.key ? 'var(--primary-light)' : 'var(--bg-card)',
              color: tab === t.key ? 'var(--primary)' : 'var(--text-sub)',
              borderColor: tab === t.key ? 'var(--primary)' : 'var(--border-strong)',
            }}>
            {t.label} ({counts[t.key] ?? 0})
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', border: '1px solid var(--danger-border)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>{error}</div>
      )}

      <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>رقم الطلب</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>الشركة</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>البريد</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>التاريخ</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>الحالة</th>
              <th style={{ padding: '16px 20px', fontWeight: '600', textAlign: 'center' }}>إجراء</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ التحميل...</td></tr>}
            {!loading && !error && items.length === 0 && (
              <tr><td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد طلبات في هذه الحالة.</td></tr>
            )}
            {items.map((r) => {
              const badge = AD_REQUEST_BADGES[r.status] ?? AD_REQUEST_BADGES.Pending;
              const pending = r.status === 'Pending';
              return (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td dir="ltr" style={{ ...cell, fontWeight: '600', color: 'var(--text-main)', fontFamily: 'monospace', textAlign: 'right' }}>{r.referenceNo}</td>
                  <td style={{ ...cell, fontWeight: '700', color: 'var(--text-main)' }}>{r.companyName}</td>
                  <td dir="ltr" style={{ ...cell, textAlign: 'right' }}>{r.email}</td>
                  <td style={cell}>{new Date(r.submittedAt.endsWith('Z') ? r.submittedAt : `${r.submittedAt}Z`).toLocaleDateString('en-GB')}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{ padding: '4px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: '700', backgroundColor: badge.bg, color: badge.color }}>{badge.text}</span>
                  </td>
                  <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                    <Link to={`/admin/ad-request/${r.id}`}
                      style={{ backgroundColor: pending ? 'var(--primary)' : 'var(--bg-card)', color: pending ? '#ffffff' : 'var(--primary-text)', border: '1.5px solid var(--primary)', padding: '7px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', display: 'inline-block' }}>
                      {pending ? 'مراجعة' : 'عرض'}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
