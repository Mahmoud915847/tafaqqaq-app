import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { clearSession, getUser } from '../api/client';
import { getOfficeDashboard, getOfficeProfile, missingStepLabel } from '../api/officePortal';
import ConfirmDialog from './ConfirmDialog';

// The sidebar of every portal. It is placed and styled by PortalLayout (PortalLayout.css).
//   sections: [{ heading?, links: [{ label, path, icon, also? }] }]
//   bottom  : [{ label, path, icon }] shown above "تسجيل الخروج"
//   also    : another path prefix that highlights the item (for example a details page)

const Icon = ({ children }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const ICONS = {
  dashboard: <Icon><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></Icon>,
  orders: <Icon><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17M11 6h10M11 12h10M11 18h10" /></Icon>,
  prices: <Icon><path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" /><circle cx="7.5" cy="7.5" r="1" /></Icon>,
  schedule: <Icon><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></Icon>,
  people: <Icon><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></Icon>,
  office: <Icon><path d="M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 21v-7a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v7" /></Icon>,
  requests: <Icon><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z" /></Icon>,
  log: <Icon><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l4 2" /></Icon>,
  report: <Icon><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z" /><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h8M8 17h5" /></Icon>,
  star: <Icon><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></Icon>,
  user: <Icon><circle cx="12" cy="8" r="4" /><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" /></Icon>,
  logout: <Icon><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Icon>,
};

export default function PortalSidebar({ sections, bottom = [], open, onNavigate }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [missing, setMissing] = useState([]);   // steps the office still has to finish before clients can see it

  // An office manager is warned about the steps still missing (seal, engineer, prices...) before signing out
  const askLogout = async () => {
    setMissing([]);
    if (getUser()?.role === 'Office') {
      try {
        const [dashboard, profile] = await Promise.all([getOfficeDashboard(), getOfficeProfile()]);
        if (!dashboard.isLive && dashboard.status !== 'Suspended') {
          const todo = (dashboard.checklist ?? []).filter((c) => !c.done).map((c) => c.label);
          const hasSealStep = (dashboard.checklist ?? []).some((c) => c.key === 'SEAL');
          if (!hasSealStep && profile.completeness?.hasSeal === false) todo.push(missingStepLabel('SEAL'));
          setMissing(todo);
        }
      } catch {
        // no warning if the profile can't be read: the normal question is shown
      }
    }
    setConfirmLogout(true);
  };

  const logout = () => {
    setConfirmLogout(false);
    onNavigate?.();
    clearSession();
    navigate('/login');
  };

  const item = ({ label, path, icon, also }) => (
    <NavLink key={path} to={path} onClick={onNavigate}
      className={({ isActive }) => `portal-link${isActive || (also && pathname.startsWith(also)) ? ' active' : ''}`}>
      {ICONS[icon]}
      <span>{label}</span>
    </NavLink>
  );

  return (
    <aside className={`portal-sidebar${open ? ' portal-sidebar--open' : ''}`}>
      <nav className="portal-sidebar__group" aria-label="أقسام الحساب">
        {sections.map((section) => (
          <div key={section.links[0].path} className="portal-sidebar__group">
            {section.heading && <div className="portal-sidebar__heading">{section.heading}</div>}
            {section.links.map(item)}
          </div>
        ))}
      </nav>

      <div className="portal-sidebar__spacer" />

      <div className="portal-sidebar__group portal-sidebar__bottom">
        {bottom.map(item)}
        <button type="button" onClick={askLogout} className="portal-link portal-link--logout" style={{ width: '100%', textAlign: 'start' }}>
          {ICONS.logout}
          <span>تسجيل الخروج</span>
        </button>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="تسجيل الخروج"
        message={missing.length > 0
          ? `ما زال مكتبك غير ظاهر للعملاء، بقيت هذه الخطوات:\n${missing.map((label) => `• ${label}`).join('\n')}\n\nهل تريد تسجيل الخروج الآن؟`
          : 'هل أنت متأكد أنك تريد تسجيل الخروج من حسابك؟'}
        confirmLabel="تسجيل الخروج"
        cancelLabel="البقاء"
        extraLabel={missing.length > 0 ? 'الذهاب إلى لوحة التحكم' : undefined}
        onExtra={() => { setConfirmLogout(false); onNavigate?.(); navigate('/company/dashboard'); }}
        onConfirm={logout}
        onCancel={() => setConfirmLogout(false)}
      />
    </aside>
  );
}
