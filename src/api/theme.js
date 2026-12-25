// Light / dark theme of the client pages. The choice is saved in this browser; until the user picks one we follow the device.

const KEY = 'tafaqqad_theme';
const EVENT = 'tafaqqad-theme-change';

// Every page supports dark mode now (kept as a function so callers don't change)
export function supportsDark() {
  return true;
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
