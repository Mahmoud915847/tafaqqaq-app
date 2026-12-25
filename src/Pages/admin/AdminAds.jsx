import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthImage from '../../components/AuthImage';
import { ammanDay, lastFeaturedDay, formatLastFeaturedDay } from '../../api/admin';
import {
  listAds, changeAdDuration, deactivateAd, adRequestImagePath, adminAdsErrorMessage, AD_STATE_TABS, AD_STATE_BADGES,
} from '../../api/ads';

// GET /admin/ads: the approved ads (running, expired, stopped) with clicks; change the last day or stop one.

const card = { backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', padding: '20px 24px' };
const smallBtn = { padding: '7px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' };

function AdCard({ ad, onChanged, onError, onUnauthorized }) {
  const [editing, setEditing] = useState(false);
  const [until, setUntil] = useState(() => lastFeaturedDay(ad.endsAt) || ammanDay(30));
  const [busy, setBusy] = useState(false);
  const badge = AD_STATE_BADGES[ad.state] ?? AD_STATE_BADGES.Active;

  const run = async (action) => {
    setBusy(true);
    try {
      await action();
      setEditing(false);
      onChanged();
    } catch (err) {
      if (err.status === 401) onUnauthorized();
      else { onError(adminAdsErrorMessage(err)); if (err.code === 'NOT_ACTIVE') onChanged(); }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={card}>
      <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div style={{ width: '120px', flexShrink: 0 }}>
          <AuthImage src={adRequestImagePath(ad.adRequestId)} alt={`إعلان ${ad.companyName}`} style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '8px' }} />
        </div>
        <div style={{ flex: 1, minWidth: '220px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
            <span style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-main)' }}>{ad.companyName}</span>
            <span style={{ padding: '3px 12px', borderRadius: '14px', fontSize: '12px', fontWeight: '700', backgroundColor: badge.bg, color: badge.color }}>{badge.text}</span>
            <span dir="ltr" style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>{ad.referenceNo}</span>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--text-sub)', lineHeight: 1.7, overflowWrap: 'anywhere' }}>{ad.description}</p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
            {ad.sections.map((s) => (
              <span key={s.id} style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary-text)', fontSize: '12px', fontWeight: '700', padding: '3px 10px', borderRadius: '10px' }}>{s.name}</span>
            ))}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            <span>آخر يوم: <strong style={{ color: 'var(--text-main)' }}>{formatLastFeaturedDay(ad.endsAt)}</strong></span>
            <span>النقرات: <strong style={{ color: 'var(--text-main)' }}>{ad.clicks}</strong> (آخر 30 يوماً: {ad.clicksLast30Days})</span>
          </div>
        </div>
      </div>

      <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border-light)' }}>
        {editing ? (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label htmlFor={`until-${ad.id}`} style={{ fontSize: '12px', color: 'var(--text-muted)' }}>آخر يوم</label>
            <input id={`until-${ad.id}`} type="date" min={ammanDay(0)} max={ammanDay(366)} value={until} onChange={(e) => setUntil(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', fontSize: '13px' }} />
            <button type="button" disabled={busy || !until} onClick={() => run(() => changeAdDuration(ad.id, until))}
              style={{ ...smallBtn, backgroundColor: '#0d6e75', color: '#ffffff', border: 'none' }}>حفظ</button>
            <button type="button" disabled={busy} onClick={() => setEditing(false)}
              style={{ ...smallBtn, backgroundColor: 'var(--bg-card)', color: 'var(--text-main)', border: '1px solid var(--border-strong)' }}>إلغاء</button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setEditing(true)}
              style={{ ...smallBtn, backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', border: '1.5px solid #0d6e75' }}>
              {ad.state === 'Active' ? 'تغيير المدة' : 'تجديد وتشغيل'}
            </button>
            {ad.state === 'Active' && (
              <button type="button" disabled={busy} onClick={() => run(() => deactivateAd(ad.id))}
                style={{ ...smallBtn, backgroundColor: 'var(--bg-card)', color: 'var(--danger-text)', border: '1.5px solid var(--danger-text)' }}>إيقاف الإعلان</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminAds() {
  const navigate = useNavigate();
  const [state, setState] = useState('Active');
  const [reloadKey, setReloadKey] = useState(0);
  const [counts, setCounts] = useState({});
  const [result, setResult] = useState({ key: null, items: [], error: '' });
  const [actionError, setActionError] = useState('');
  const requestKey = `${state}|${reloadKey}`;
  const loading = result.key !== requestKey;
  const items = loading ? [] : result.items;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let ignore = false;
    listAds({ state, pageSize: 100 })
      .then((data) => {
        if (ignore) return;
        setResult({ key: requestKey, items: data.items ?? [], error: '' });
        setCounts(data.counts ?? {});
      })
      .catch((err) => {
        if (ignore) return;
        if (err.status === 401) navigate('/login', { replace: true });
        else setResult({ key: requestKey, items: [], error: adminAdsErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, [state, requestKey, navigate]);

  return (
    <div style={{ maxWidth: '1000px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 8px' }}>الإعلانات</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: 0 }}>الإعلانات المقبولة: غيّر مدة الإعلان أو أوقفه، وتابع عدد النقرات.</p>
      </div>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {AD_STATE_TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => { setState(t.key); setActionError(''); }}
            style={{
              padding: '8px 16px', borderRadius: '20px', border: '1px solid', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
              backgroundColor: state === t.key ? 'var(--primary-light)' : 'var(--bg-card)',
              color: state === t.key ? 'var(--primary)' : 'var(--text-sub)',
              borderColor: state === t.key ? 'var(--primary)' : 'var(--border-strong)',
            }}>
            {t.label} ({counts[t.key] ?? 0})
          </button>
        ))}
      </div>

      {(error || actionError) && (
        <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', border: '1px solid var(--danger-border)', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', marginBottom: '16px' }}>{error || actionError}</div>
      )}

      {loading && <div style={{ ...card, textAlign: 'center', color: 'var(--text-muted)' }}>جارٍ التحميل...</div>}
      {!loading && !error && items.length === 0 && <div style={{ ...card, textAlign: 'center', color: 'var(--text-muted)' }}>لا توجد إعلانات في هذه الحالة.</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {items.map((ad) => (
          <AdCard key={ad.id} ad={ad}
            onChanged={() => { setActionError(''); setReloadKey((k) => k + 1); }}
            onError={setActionError}
            onUnauthorized={() => navigate('/login', { replace: true })} />
        ))}
      </div>
    </div>
  );
}
