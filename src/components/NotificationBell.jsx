import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';
import './NotificationBell.css';

const BellIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

// One notification as a link to its booking. new = the client hasn't looked at it yet.
export function NotificationItem({ notification, isNew, onOpen }) {
  return (
    <Link to={notification.link} className={`tq-notif__item${isNew ? ' is-new' : ''}`} onClick={onOpen}>
      <span className="tq-notif__dot" aria-hidden="true" />
      <span className="tq-notif__body">
        <strong>{notification.title}</strong>
        <span>{notification.text}</span>
        {notification.dateText && <span className="tq-notif__date">{notification.dateText}</span>}
      </span>
      {isNew && <span className="tq-sr-only">جديد</span>}
    </Link>
  );
}

// The bell in the navbar: a number of new notifications and a menu with the latest ones.
// props: open, onToggle(), onClose()  (the navbar decides which menu is open)
const SHOWN = 5;

export default function NotificationBell({ open, onToggle, onClose }) {
  const n = useNotifications();
  const ref = useRef(null);

  // close on a click outside or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const latest = n.items?.slice(0, SHOWN) ?? [];
  const label = n.unseen > 0 ? `الإشعارات، ${n.unseen} جديد` : 'الإشعارات';

  return (
    <div className="tq-notif" ref={ref}>
      <button type="button" className="tq-notif__btn" onClick={onToggle} aria-haspopup="menu" aria-expanded={open} aria-label={label}>
        <BellIcon />
        {n.unseen > 0 && <span className="tq-notif__badge" aria-hidden="true">{n.unseen > 9 ? '9+' : n.unseen}</span>}
      </button>

      {open && (
        <div className="tq-notif__menu" role="menu">
          <div className="tq-notif__head">
            <strong>الإشعارات</strong>
            {n.unseen > 0 && (
              <button type="button" className="tq-notif__link" onClick={n.markAllSeen}>تحديد الكل كمقروء</button>
            )}
          </div>

          <div className="tq-notif__list">
            {n.loading && <div className="tq-notif__empty" role="status">جارٍ التحميل…</div>}
            {n.error && (
              <div className="tq-notif__empty" role="alert">
                تعذّر تحميل الإشعارات.{' '}
                <button type="button" className="tq-notif__link" onClick={n.reload}>إعادة المحاولة</button>
              </div>
            )}
            {!n.loading && !n.error && latest.length === 0 && <div className="tq-notif__empty">لا توجد إشعارات بعد.</div>}
            {latest.map((item) => (
              <NotificationItem key={item.key} notification={item} isNew={!n.isSeen(item.key)}
                onOpen={() => { n.markSeen(item.key); onClose(); }} />
            ))}
          </div>

          <Link to="/notifications" role="menuitem" className="tq-notif__all" onClick={onClose}>عرض كل الإشعارات</Link>
        </div>
      )}
    </div>
  );
}
