// Light / dark theme of the client pages. The choice is saved in this browser; until the user picks one we follow the device.
// Office, engineer and admin pages are light only (their colours are not converted yet).

const KEY = 'tafaqqad_theme';
const EVENT = 'tafaqqad-theme-change';

// Same list as the inline script in index.html
const LIGHT_ONLY = /^\/(admin|engineer)(\/|$)|^\/company\/(dashboard|orders|prices|schedule|engineers|reviews|account|profile|info|add-engineer)(\/|$)/;

export function supportsDark(pathname) {
  return !LIGHT_ONLY.test(pathname);
}

// 'light' | 'dark': what the user chose, else what the device prefers
export function getTheme() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // storage blocked: use the device setting
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function setTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // not saved, but it still changes for this visit
  }
  window.dispatchEvent(new Event(EVENT));
}

export function onThemeChange(fn) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}

// Puts the theme on <html data-theme="...">: the CSS variables in index.css do the rest
export function applyTheme(pathname) {
  document.documentElement.dataset.theme = supportsDark(pathname) ? getTheme() : 'light';
}
