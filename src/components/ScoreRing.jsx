import { useEffect, useState } from 'react';

// The score circle of the example report on the Home page. It fills slowly and counts up the first time
// the site is opened; coming back to Home later shows it full at once.

const RADIUS = 32;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const DURATION = 2600;      // ms
const START_DELAY = 500;    // ms, after the card has slid in

let played = false;         // kept until the page is reloaded

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function ScoreRing({ score }) {
  const [value, setValue] = useState(() => (played || reducedMotion() ? score : 0));

  useEffect(() => {
    if (played || reducedMotion()) return undefined;
    let frame = 0;
    let start = null;
    const step = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start) / DURATION);
      setValue(score * (1 - (1 - t) ** 3));      // fast at first, slows down at the end
      if (t < 1) frame = requestAnimationFrame(step);
      else played = true;
    };
    const timer = setTimeout(() => { frame = requestAnimationFrame(step); }, START_DELAY);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [score]);

  return (
    <div role="img" aria-label={`${score} من 100`} style={{ position: 'relative', width: '74px', height: '74px', flexShrink: 0 }}>
      <svg width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
        <circle cx="37" cy="37" r={RADIUS} fill="none" stroke="var(--border-color)" strokeWidth="5" />
        {value > 0 && (
          <circle
            cx="37"
            cy="37"
            r={RADIUS}
            fill="none"
            stroke="#10b981"
            strokeWidth="5"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - value / 100)}
            strokeLinecap="round"
            transform="rotate(-90 37 37)"
          />
        )}
      </svg>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-main)', lineHeight: 1 }}>{Math.round(value)}</span>
        <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>من 100</span>
      </div>
    </div>
  );
}
