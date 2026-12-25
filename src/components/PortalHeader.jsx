import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { displayName, getUser, onUserChange } from '../api/client';
import { profilePath, syncSavedUser } from '../api/profile';
import Avatar from './Avatar';
import { useTheme } from '../hooks/useTheme';
import './PortalHeader.css';

// The top bar of the admin, office and engineer portals: logo + account type on the right,
// account name + first letter on the left.
//   label : "حساب أدمن" / "حساب شركة" / "حساب مهندس"
//   name  : defaults to the logged-in user's name (the office portal passes the office name)
//   onMenu: only for a layout whose sidebar is a drawer on narrow screens
export default function PortalHeader({ label, name, onMenu, menuOpen }) {
  const [user, setUser] = useState(getUser());
  useEffect(() => onUserChange(() => setUser(getUser())), []);   // the profile page changed the name or the photo
  useEffect(() => { syncSavedUser().catch(() => {}); }, []);      // the photo may have been added on another device
  const shownName = name ?? displayName(user);
  const { theme, toggle: toggleTheme } = useTheme();

  return (
    <header className={`portal-header${onMenu ? ' portal-header--menu' : ''}`}>
      <div className="portal-header__side">
        {onMenu && (
          <button type="button" className="portal-header__menu" aria-label="القائمة" aria-expanded={menuOpen} onClick={onMenu}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <Link to="/" className="portal-header__logo">
          <img src="/tafaqqad-logo.svg" alt="تفقّد" />
        </Link>
        <span className="portal-header__pill">{label}</span>
      </div>

      <div className="portal-header__side">
        <button type="button" className="portal-header__theme" onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
          title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {theme === 'dark'
              ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
              : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
          </svg>
        </button>
        <Link to={profilePath(user?.role)} className="portal-header__side portal-header__me" aria-label="حسابي">
          <span className="portal-header__name">{shownName}</span>
          <Avatar user={user} name={shownName} size={38} radius="8px" background="var(--primary)" color="#ffffff" />
        </Link>
      </div>
    </header>
  );
}
