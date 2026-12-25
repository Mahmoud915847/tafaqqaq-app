import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import OfficeAvatar from '../../components/OfficeAvatar';
import LoadError from '../../components/LoadError';
import Skeleton, { SkeletonGroup } from '../../components/Skeleton';
import { useLoad } from '../../hooks/useLoad';
import { listFavorites, removeFavorite, profileErrorMessage } from '../../api/profile';
import { card, emptyBox, errorBox } from './profileStyles';

// «شركاتي المفضلة»: the offices marked with a heart on the Companies page.
export default function ProfileFavorites() {
  const navigate = useNavigate();
  const { data, error, loading, reload, setData } = useLoad(listFavorites);
  const [actionError, setActionError] = useState('');

  const remove = async (office) => {
    setActionError('');
    const before = data;
    setData((list) => list.filter((o) => o.id !== office.id));   // gone at once
    try {
      await removeFavorite(office.id);
    } catch (err) {
      setData(before);
      setActionError(profileErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <SkeletonGroup style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...card, padding: '18px 24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <Skeleton width={48} height={48} radius={12} />
            <div style={{ flex: 1 }}>
              <Skeleton width={170} height={16} style={{ marginBottom: '8px' }} />
              <Skeleton width={110} height={12} />
            </div>
          </div>
        ))}
      </SkeletonGroup>
    );
  }
  if (error) return <LoadError message={profileErrorMessage(error)} onRetry={reload} />;

  if (data.length === 0) {
    return (
      <div style={emptyBox}>
        <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>لا توجد شركات مفضلة بعد</div>
        اضغط على القلب في صفحة الشركات لتحفظ الشركة هنا.
        <div style={{ marginTop: '16px' }}>
          <Link to="/companies" className="tq-btn-outline" style={{ display: 'inline-block', padding: '9px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: '700' }}>تصفّح الشركات</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {actionError && <div role="alert" style={errorBox}>{actionError}</div>}
      {data.map((c) => (
        <div key={c.id} style={{ ...card, padding: '16px 22px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <OfficeAvatar office={c} />
          <div style={{ flex: 1, minWidth: '160px' }}>
            <Link to={`/company/${c.id}`} style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)' }}>{c.name}</Link>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
              {c.city} • {c.ratingCount > 0 ? `★ ${Number(c.ratingAvg).toFixed(1)} (${c.ratingCount} تقييم)` : 'جديد · لا تقييمات بعد'}
            </div>
          </div>
          {c.isAvailable ? (
            <button type="button" onClick={() => navigate(`/book-inspection?company=${c.id}`)}
              style={{ padding: '8px 18px', borderRadius: '8px', backgroundColor: '#0d6e75', color: '#ffffff', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
              احجز فحص
            </button>
          ) : (
            <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--warning-text)', backgroundColor: 'var(--warning-bg)', padding: '4px 10px', borderRadius: '10px' }}>غير متاحة حالياً</span>
          )}
          <button type="button" onClick={() => remove(c)} aria-label={`إزالة ${c.name} من المفضلة`}
            style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--danger-border)', backgroundColor: 'var(--bg-card)', color: 'var(--danger-text)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
            إزالة ♥
          </button>
        </div>
      ))}
    </div>
  );
}
