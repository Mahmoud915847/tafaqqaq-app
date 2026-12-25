import React from 'react';
import { Link } from 'react-router-dom';
import { Stars } from '../../components/ReviewCard';
import LoadError from '../../components/LoadError';
import Skeleton, { SkeletonGroup } from '../../components/Skeleton';
import { useLoad } from '../../hooks/useLoad';
import { listMyReviews, formatProfileDate, profileErrorMessage } from '../../api/profile';
import { card, emptyBox } from './profileStyles';

// «تقييماتي»: every rating the client has given, newest first.
export default function ProfileReviews() {
  const { data, error, loading, reload } = useLoad(listMyReviews);

  if (loading) {
    return (
      <SkeletonGroup style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...card, padding: '20px 24px' }}>
            <Skeleton width={180} height={16} style={{ marginBottom: '12px' }} />
            <Skeleton width={110} height={14} style={{ marginBottom: '12px' }} />
            <Skeleton width="80%" height={12} />
          </div>
        ))}
      </SkeletonGroup>
    );
  }
  if (error) return <LoadError message={profileErrorMessage(error)} onRetry={reload} />;

  if (data.length === 0) {
    return (
      <div style={emptyBox}>
        <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>لم تقيّم أي شركة بعد</div>
        بعد اكتمال فحصك تستطيع تقييم الشركة من صفحة الحجز.
        <div style={{ marginTop: '16px' }}>
          <Link to="/bookings" className="tq-btn-outline" style={{ display: 'inline-block', padding: '9px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: '700' }}>حجوزاتي</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {data.map((r) => (
        <div key={r.id} style={{ ...card, padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <Link to={`/company/${r.officeId}`} style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)' }}>{r.officeName}</Link>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{formatProfileDate(r.createdAt)}</span>
          </div>
          <Stars value={r.rating} size={18} />
          {r.comment
            ? <p style={{ margin: '10px 0 0', fontSize: '14px', color: 'var(--text-sub)', lineHeight: 1.8 }}>{r.comment}</p>
            : <p style={{ margin: '10px 0 0', fontSize: '13px', color: 'var(--text-faint)' }}>بدون تعليق</p>}
          <Link to={`/booking/${r.bookingId}`} style={{ display: 'inline-block', marginTop: '10px', fontSize: '12px', fontWeight: '700', color: 'var(--primary-text)' }}>عرض الحجز</Link>
        </div>
      ))}
    </div>
  );
}
