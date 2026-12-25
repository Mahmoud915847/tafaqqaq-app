import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearSession, displayName, getToken, getUser, onUserChange } from '../api/client';
import { profilePath, ROLE_LABEL, syncSavedUser } from '../api/profile';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';
import { useTheme } from '../hooks/useTheme';
import ConfirmDialog from './ConfirmDialog';
import { useCompare } from '../hooks/useCompare';
import './Navbar.css';

// Dashboard link for the non-client roles
const HOME_BY_ROLE = {
  Admin: { path: '/admin/requests', label: 'لوحة الأدمن' },
  Office: { path: '/company/dashboard', label: 'لوحة المكتب' },
  Engineer: { path: '/engineer/inspections', label: 'مهامي' },
};

const MoonIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);
const SunIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const BuildingIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5A1.5 1.5 0 0 1 20 11.5V21M2.5 21h19M8 8h3M8 12h3M8 16h3"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const MenuIcon = ({ open }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {open
      ? <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      : <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
  </svg>
);

export default function Navbar() {
  const compare = useCompare();
  const location = useLocation();
  const navigate = useNavigate();
  const [user, setUser] = useState(getUser());
  const [menuOpen, setMenuOpen] = useState(false); // mobile menu

  // the page behind the open mobile menu doesn't scroll
  useEffect(() => {
    if (!menuOpen) return undefined;
    // html is the page's scroller (responsive.css), so lock it as well as the body
    const root = document.documentElement;
    const was = [root.style.overflow, document.body.style.overflow];
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => { root.style.overflow = was[0]; document.body.style.overflow = was[1]; };
  }, [menuOpen]);
  const [userOpen, setUserOpen] = useState(false); // user dropdown
  const [bellOpen, setBellOpen] = useState(false); // notifications menu
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);     // slid up out of view while the page is scrolled down
  const userRef = useRef(null);

  // The profile page changed the name or the photo
  useEffect(() => onUserChange(() => setUser(getUser())), []);

  // Check the saved token once. A bad or expired token logs the user out (api() clears the session on 401).
  useEffect(() => {
    if (!getToken()) return;
    syncSavedUser().catch((err) => {
      if (err.status === 401) setUser(null);
    });
  }, []);

  // Soft shadow once the page is scrolled; the bar hides when scrolling down and comes back when scrolling up
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 4);
      if (Math.abs(y - lastY) < 6) return;   // ignore tiny movements
      setHidden(y > lastY && y > 90);
      lastY = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the menus when the page changes (adjusted while rendering, no effect needed)
  const [menuPath, setMenuPath] = useState(location.pathname);
  if (menuPath !== location.pathname) {
    setMenuPath(location.pathname);
    setMenuOpen(false);
    setUserOpen(false);
    setBellOpen(false);
  }

  // Close the user dropdown when clicking outside it or pressing Escape
  useEffect(() => {
    if (!userOpen) return;
    const onClick = (e) => { if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setUserOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [userOpen]);

  const { theme, toggle: toggleTheme, available: themeAvailable } = useTheme();

  const closeBell = useCallback(() => setBellOpen(false), []);

  const [confirmLogout, setConfirmLogout] = useState(false);

  const handleLogout = () => {
    setConfirmLogout(false);
    clearSession();
    setUser(null);
    setUserOpen(false);
    navigate('/');
  };

  const isActive = (link) => {
    if (link.to === '/') return location.pathname === '/';
    return location.pathname.startsWith(link.to) || (link.also && location.pathname.startsWith(link.also));
  };

  const roleHome = user ? HOME_BY_ROLE[user.role] : null;
  const links = [
    { to: '/', label: 'الرئيسية' },
    { to: '/companies', label: 'الشركات' },
        { to: '/compare', label: 'قارن', badge: compare.count },
    ...(!user || user.role === 'Client' ? [{ to: '/bookings', label: 'حجوزاتي', also: '/booking/' }] : []),
    ...(user?.role === 'Client' ? [{ to: '/my-properties', label: 'عقاراتي' }] : []),
    ...(roleHome ? [{ to: roleHome.path, label: roleHome.label }] : []),
  ];

  return (
    <header
      className={`tq-nav${scrolled ? ' is-scrolled' : ''}${hidden && !menuOpen && !userOpen && !bellOpen ? ' is-hidden' : ''}`}
      onFocusCapture={() => setHidden(false)}
    >
      <div className="tq-nav__inner">
        {/* Mobile menu button: on the far right, before the logo */}
        <button
          type="button"
          className="tq-nav__burger"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
        >
          <MenuIcon open={menuOpen} />
        </button>

        {/* Logo (right side, RTL) */}
        <Link to="/" className="tq-nav__brand" aria-label="تفقد - الصفحة الرئيسية">
          <img src="/tafaqqad-logo.svg" alt="تفقد" />
        </Link>

        {/* Main links (on mobile this becomes the dropdown panel) */}
        <nav className={`tq-nav__links${menuOpen ? ' is-open' : ''}`} aria-label="القائمة الرئيسية">
          {links.map((link) => {
            const active = isActive(link);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`tq-nav__link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {link.label}
                {link.badge > 0 && <span className="tq-nav__badge">{link.badge}</span>}
              </Link>
            );
          })}
          {!user && (
            <Link to="/register-company" className="tq-nav__link tq-nav__mobile-only">
              للمكاتب الهندسية
            </Link>
          )}
        </nav>

        {/* Actions (left side) */}
        <div className="tq-nav__actions">
          {user ? (
            <>
            {/* clients: the big «حجز» button and the notifications bell (the page is right to left, so the avatar ends up on the left) */}
            {user.role === 'Client' && (
              <>
                <Link to="/bookings" className="tq-btn tq-btn--primary tq-nav__book">حجز</Link>
                <NotificationBell
                  open={bellOpen}
                  onToggle={() => { setBellOpen((o) => !o); setUserOpen(false); }}
                  onClose={closeBell}
                />
              </>
            )}

            <div className="tq-user" ref={userRef}>
              <button
                type="button"
                className="tq-user__chip"
                onClick={() => { setUserOpen((o) => !o); setBellOpen(false); }}
                aria-haspopup="menu"
                aria-expanded={userOpen}
                aria-label={`حسابي: ${displayName(user)}`}
                title={displayName(user)}
              >
                <Avatar user={user} size={40} />
              </button>

              {userOpen && (
                <div className="tq-user__menu" role="menu">
                  <div className="tq-user__head">
                    <strong>{displayName(user)}</strong>
                    <span className="tq-user__email">{user.email}</span>
                    <span className="tq-user__role">{ROLE_LABEL[user.role] ?? user.role}</span>
                  </div>
                  <Link to={profilePath(user.role)} role="menuitem" className="tq-user__item">ملفي الشخصي</Link>
                  {roleHome ? (
                    <Link to={roleHome.path} role="menuitem" className="tq-user__item">{roleHome.label}</Link>
                  ) : (
                    <Link to="/bookings" role="menuitem" className="tq-user__item">حجوزاتي</Link>
                  )}
                  {themeAvailable && (
                    <button type="button" role="menuitemcheckbox" aria-checked={theme === 'dark'} className="tq-user__item tq-user__switch" onClick={toggleTheme}>
                      <span className="tq-user__switch-label">
                        {theme === 'dark' ? <MoonIcon /> : <SunIcon />}
                        الوضع الداكن
                      </span>
                      <span className="tq-switch" aria-hidden="true"><span className="tq-switch__knob" /></span>
                    </button>
                  )}
                  <button type="button" role="menuitem" className="tq-user__item is-danger" onClick={() => { setUserOpen(false); setConfirmLogout(true); }}>
                    تسجيل الخروج
                  </button>
                </div>
              )}
            </div>
            </>
          ) : (
            <>
              <Link to="/register-company" className="tq-nav__office">
                <BuildingIcon />
                للمكاتب الهندسية
              </Link>
              <span className="tq-nav__divider" aria-hidden="true" />
              <Link to="/login" className="tq-btn tq-btn--outline">دخول</Link>
              <Link to="/register" className="tq-btn tq-btn--primary">إنشاء حساب</Link>
            </>
          )}

          {themeAvailable && !user && (
            <button type="button" className="tq-theme-btn" onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
              title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}>
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          )}

        </div>
      </div>
      <ConfirmDialog
        open={confirmLogout}
        title="تسجيل الخروج"
        message="هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟"
        confirmLabel="تسجيل الخروج"
        cancelLabel="البقاء"
        onConfirm={handleLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </header>
  );
}
