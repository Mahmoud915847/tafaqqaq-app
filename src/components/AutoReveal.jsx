import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './Reveal.css';

// Gives every page (except Home, which uses <Reveal> by hand) a «new page» feel and a scroll reveal:
//   1. on every route change the window jumps back to the top;
//   2. the blocks of the page (the direct children of <main>) fade in one after another as they scroll into view,
//      with a different movement per kind of page (see FLAVORS);
//   3. blocks that appear later (data that finished loading) are revealed too.
// It only adds CSS classes (see Reveal.css) to elements React already rendered, so pages need no changes.
// To keep one block still, give it the attribute data-no-reveal.

// The movements a page cycles through, first match wins. 'portal' is a page inside the admin / office / engineer layout.
const FLAVORS = [
  { test: (p) => /^\/(login|register|verify-otp|forgot-password|forgot-password-sent|reset-password|reset-link-invalid|set-password|register-company|request-submitted)$/.test(p), variants: ['zoom'] },
  { test: (p) => p === '/companies', variants: ['down', 'up'] },
  { test: (p) => p === '/compare', variants: ['zoom', 'up'] },
  { test: (p) => p === '/book-inspection', variants: ['left', 'up'] },
  { test: (p) => p === '/bookings', variants: ['up'] },
  { test: (p) => p.startsWith('/booking/'), variants: ['right', 'up'] },
  { test: (p) => p.startsWith('/payment/'), variants: ['zoom', 'up'] },
  { test: (p) => p.startsWith('/report/'), variants: ['down', 'up'] },
  { test: (p) => p.startsWith('/admin'), variants: ['left', 'up'] },
  { test: (p) => p.startsWith('/engineer'), variants: ['right', 'up'] },
  { test: (p) => /^\/company\/(dashboard|orders|prices|schedule|engineers|reviews|info)/.test(p), variants: ['up', 'right'] },
  { test: (p) => p.startsWith('/company/'), variants: ['right', 'up', 'left'] },   // a public company page
];

const MAX_STAGGER = 6;   // the 7th block and later don't wait longer than the 6th
const STEP_MS = 70;

function blocksOf(main) {
  let parent = main;
  // portal pages: <main> holds one wrapper (title + cards); reveal what is inside it
  if (main.classList.contains('portal-main') && main.children.length === 1) parent = main.firstElementChild;
  return parent;
}

function wanted(el) {
  if (!(el instanceof HTMLElement)) return false;
  if (el.classList.contains('tq-reveal') && !el.dataset.tqAuto) return false;   // already handled by <Reveal>
  if (el.hasAttribute('data-no-reveal')) return false;
  if (['SCRIPT', 'STYLE'].includes(el.tagName)) return false;
  const position = getComputedStyle(el).position;
  return position !== 'fixed' && position !== 'absolute';
}

export default function AutoReveal() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);   // a new page starts at the top

    const skip = pathname === '/'
      || typeof IntersectionObserver === 'undefined'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const main = skip ? null : document.querySelector('#root main');
    if (!main) return undefined;

    const variants = (FLAVORS.find((f) => f.test(pathname)) ?? { variants: ['up'] }).variants;
    const container = blocksOf(main);

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });

    const tagAll = () => {
      let n = 0;
      [...container.children].filter(wanted).forEach((el) => {
        if (!el.dataset.tqAuto) {
          const variant = variants[n % variants.length];
          el.dataset.tqAuto = '1';
          el.classList.add('tq-reveal', `tq-reveal--${variant}`);
          el.style.setProperty('--tq-delay', `${Math.min(n, MAX_STAGGER) * STEP_MS}ms`);
        }
        if (!el.classList.contains('is-visible')) io.observe(el);   // observing twice is harmless
        n += 1;
      });
    };

    tagAll();
    // content that arrives later (a list that finished loading, a tab that changed)
    const mo = new MutationObserver(tagAll);
    mo.observe(container, { childList: true });

    return () => { mo.disconnect(); io.disconnect(); };
  }, [pathname]);

  return null;
}
