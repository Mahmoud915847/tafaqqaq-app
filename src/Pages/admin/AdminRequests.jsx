import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';

const TABS = [
  { key: 'Pending', label: 'قيد المراجعة' },
  { key: 'InfoRequested', label: 'معلومات مطلوبة' },
  { key: 'Approved', label: 'مقبولة' },
  { key: 'Rejected', label: 'مرفوضة' },
];

const BADGES = {
  Pending: { text: 'قيد المراجعة', style: { backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', border: '1px solid var(--warning-border)' } },
  InfoRequested: { text: 'معلومات مطلوبة', style: { backgroundColor: 'var(--info-bg)', color: 'var(--info-text)', border: '1px solid var(--info-bg)' } },
  Approved: { text: 'مقبولة', style: { backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', border: '1px solid var(--success-border)' } },
  Rejected: { text: 'مرفوضة', style: { backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', border: '1px solid var(--danger-border)' } },
};

const cellStyle = { padding: '16px 20px', color: 'var(--text-sub)' };

export default function AdminRequests() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('Pending');
  const [counts, setCounts] = useState({});
  const [result, setResult] = useState({ tab: null, items: [], error: '' });

  // loading until the answer for the chosen tab arrives
  const loading = result.tab !== activeTab;
  const items = loading ? [] : result.items;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let cancelled = false;
    const fail = (text) => setResult({ tab: activeTab, items: [], error: text });

    api(`/admin/office-requests?status=${activeTab}&pageSize=100`)
      .then((data) => {
        if (cancelled) return;
        setResult({ tab: activeTab, items: data.items ?? [], error: '' });
        setCounts(data.counts ?? {});
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.status === 401) navigate('/login', { replace: true });
        else if (err.status === 0) fail(err.message);
        else fail('تعذّر تحميل الطلبات. حاول مرة أخرى.');
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab, navigate]);

  return (
    <div style={{ maxWidth: '1000px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>طلبات إنشاء حسابات المكاتب</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>
          راجع الطلبات الواردة من الصفحة العامة، وأنشئ حساب المكتب عند الموافقة.
        </p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: '1px solid',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              backgroundColor: activeTab === tab.key ? 'var(--primary-light)' : 'var(--bg-card)',
              color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-sub)',
              borderColor: activeTab === tab.key ? 'var(--primary)' : 'var(--border-strong)',
            }}
          >
            {tab.label} ({counts[tab.key] ?? 0})
          </button>
        ))}
      </div>

      {error && (
        <div style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', border: '1px solid var(--danger-border)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '14px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>رقم الطلب</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>المكتب</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>المدينة</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>رقم الترخيص</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>التاريخ</th>
              <th style={{ padding: '16px 20px', fontWeight: '600' }}>الحالة</th>
              <th style={{ padding: '16px 20px', fontWeight: '600', textAlign: 'center' }}>إجراء</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ التحميل...</td></tr>
            )}
            {!loading && !error && items.length === 0 && (
              <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد طلبات في هذه الحالة.</td></tr>
            )}
            {!loading && items.map((req) => {
              const badge = BADGES[req.status] ?? BADGES.Pending;
              const needsReview = req.status === 'Pending' || req.status === 'InfoRequested';
              return (
                <tr key={req.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td style={{ ...cellStyle, fontWeight: '600', color: 'var(--text-main)', fontFamily: 'monospace' }}>{req.referenceNo}</td>
                  <td style={{ ...cellStyle, fontWeight: '700', color: 'var(--text-main)' }}>
                    {req.officeName}
                    {req.isReapplication && (
                      <span style={{ marginRight: '8px', backgroundColor: 'var(--bg-muted)', color: 'var(--text-sub)', fontSize: '11px', padding: '2px 8px', borderRadius: '10px' }}>
                        طلب مُعاد
                      </span>
                    )}
                  </td>
                  <td style={cellStyle}>{req.city}</td>
                  <td style={cellStyle}>{req.licenseNo}</td>
                  <td style={cellStyle}>{new Date(req.submittedAt).toLocaleDateString('en-GB')}</td>
                  <td style={{ padding: '16px 20px' }}>
                    <span style={{ padding: '4px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: '700', ...badge.style }}>{badge.text}</span>
                  </td>
                  <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                    <Link
                      to={`/admin/request/${req.id}`}
                      style={{
                        backgroundColor: needsReview ? 'var(--primary)' : 'var(--bg-card)',
                        color: needsReview ? '#ffffff' : 'var(--primary)',
                        border: '1.5px solid var(--primary)',
                        padding: '7px 18px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: '700',
                        textDecoration: 'none',
                        display: 'inline-block',
                      }}
                    >
                      {needsReview ? 'مراجعة' : 'عرض'}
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