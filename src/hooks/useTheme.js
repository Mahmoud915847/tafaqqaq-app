import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { applyTheme, getTheme, onThemeChange, setTheme, supportsDark } from '../api/theme';

// Keeps <html data-theme> in step with the saved choice and the current page. Render it once inside the router.
export function ThemeSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    applyTheme(pathname);
    return onThemeChange(() => applyTheme(pathname));
  }, [pathname]);
  return null;
}

// For the toggle button:  const { theme, toggle, available } = useTheme();
export function useTheme() {
  const { pathname } = useLocation();
  const [theme, setCurrent] = useState(getTheme);
  useEffect(() => onThemeChange(() => setCurrent(getTheme())), []);
  return {
    theme,
    available: supportsDark(pathname),
    toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
  };
}
