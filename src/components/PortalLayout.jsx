import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import PortalHeader from './PortalHeader';
import PortalSidebar from './PortalSidebar';
import './PortalLayout.css';

// Header + fixed right sidebar, used by the admin, office and engineer portals.
// The page itself is rendered in <Outlet />.
//   label    : account type in the header
//   name     : header name (defaults to the logged-in user)
//   sections : sidebar items, see PortalSidebar
//   bottom   : items above "تسجيل الخروج"
export default function PortalLayout({ label, name, sections, bottom }) {
  const [menuOpen, setMenuOpen] = useState(false);   // drawer, narrow screens
  const [collapsed, setCollapsed] = useState(() => {   // sidebar hidden, wide screens (remembered)
    try { return localStorage.getItem('tafaqqad_sidebar') === 'closed'; } catch { return false; }
  });

  // the page behind the open drawer doesn't scroll
  useEffect(() => {
    if (!menuOpen) return undefined;
    // html is the page's scroller (responsive.css), so lock it as well as the body
    const root = document.documentElement;
    const was = [root.style.overflow, document.body.style.overflow];
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => { root.style.overflow = was[0]; document.body.style.overflow = was[1]; };
  }, [menuOpen]);

  const toggleMenu = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setMenuOpen((open) => !open);
      return;
    }
    setCollapsed((was) => {
      try { localStorage.setItem('tafaqqad_sidebar', was ? 'open' : 'closed'); } catch { /* not saved */ }
      return !was;
    });
  };

  return (
    <div className={`portal-layout${collapsed ? ' portal-layout--collapsed' : ''}`}>
      <PortalHeader label={label} name={name} menuOpen={menuOpen || !collapsed} onMenu={toggleMenu} />

      <PortalSidebar sections={sections} bottom={bottom} open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      {menuOpen && <div className="portal-backdrop" onClick={() => setMenuOpen(false)} />}

      <main className="portal-main">
        <Outlet />
      </main>
    </div>
  );
}
