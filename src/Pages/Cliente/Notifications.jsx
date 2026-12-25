import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import LoadError from '../../components/LoadError';
import Skeleton, { SkeletonGroup } from '../../components/Skeleton';
import { NotificationItem } from '../../components/NotificationBell';
import { useNotifications } from '../../hooks/useNotifications';
import { myBookingsErrorMessage } from '../../api/bookings';

// «كل الإشعارات»: everything the notifications are made from (all the client's bookings), newest and most urgent first.
export default function Notifications() {
  const n = useNotifications();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />
      <main style={{ flex: 1, width: '100%', maxWidth: '760px', margin: '0 auto', padding: '40px 24px 56px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '30px', fontWeight: '800', color: 'var(--text-main)', margin: 0 }}>الإشعارات</h1>
          {n.unseen > 0 && (
            <button type="button" onClick={n.markAllSeen}
              style={{ padding: '8px 18px', borderRadius: '8px', border: '1.5px solid #0d6e75', backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
              تحديد الكل كمقروء ({n.unseen})
            </button>
          )}
        </div>

        {n.loading && (
          <SkeletonGroup style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '8px 0' }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)' }}>
                <Skeleton width={170} height={14} style={{ marginBottom: '8px' }} />
                <Skeleton width="70%" height={12} />
              </div>
            ))}
          </SkeletonGroup>
        )}
        {n.error && <LoadError message={myBookingsErrorMessage(n.error)} onRetry={n.reload} />}

        {n.items && n.items.length === 0 && (
          <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            <div style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>لا توجد إشعارات بعد</div>
            ستظهر هنا تحديثات حجوزاتك.
            <div style={{ marginTop: '16px' }}>
              <Link to="/companies" className="tq-btn-outline" style={{ display: 'inline-block', padding: '9px 20px', borderRadius: '8px', fontSize: '13px', fontWeight: '700' }}>تصفّح الشركات</Link>
            </div>
          </div>
        )}

        {n.items && n.items.length > 0 && (
          <div className="tq-notif__page" style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
            {n.items.map((item) => (
              <NotificationItem key={item.key} notification={item} isNew={!n.isSeen(item.key)} onOpen={() => n.markSeen(item.key)} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
