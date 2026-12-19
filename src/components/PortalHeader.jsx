import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { displayName, getUser, onUserChange } from '../api/client';
import { profilePath, syncSavedUser } from '../api/profile';
import Avatar from './Avatar';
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

      <Link to={profilePath(user?.role)} className="portal-header__side portal-header__me" aria-label="حسابي">
        <span className="portal-header__name">{shownName}</span>
        <Avatar user={user} name={shownName} size={38} radius="8px" background="var(--primary)" color="#ffffff" />
      </Link>
    </header>
  );
}
