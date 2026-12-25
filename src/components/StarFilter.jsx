import { useState } from 'react';
import './FilterControls.css';

const STAR_PATH = 'M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96z';

// «3 نجوم فأكثر»
function caption(n) {
  if (!n) return 'كل التقييمات';
  if (n === 1) return 'نجمة واحدة فأكثر';
  if (n === 2) return 'نجمتان فأكثر';
  return `${n} نجوم فأكثر`;
}

// The minimum rating as clickable stars, 1 on the left to 5 on the right: click the 4th star for «4 stars and above»,
// click it again to clear.
//   <StarFilter value="4" onChange={(v) => …} />     value / onChange use '' for «any rating»
export default function StarFilter({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const selected = Number(value) || 0;
  const shown = hover || selected;   // the stars that look filled

  return (
    <div>
      <div role="radiogroup" aria-label="التقييم الأدنى" style={{ display: 'flex', gap: '2px', direction: 'ltr', justifyContent: 'flex-end' }} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={selected === n}
            aria-label={caption(n)}
            className="tq-star"
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(selected === n ? '' : String(n))}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={STAR_PATH}
                fill={n <= shown ? '#f59e0b' : '#e2e8f0'}
                stroke={n <= shown ? '#d97706' : '#cbd5e1'}
                strokeWidth="1"
                strokeLinejoin="round"
                style={{ transition: 'fill 0.15s ease, stroke 0.15s ease' }}
              />
            </svg>
          </button>
        ))}
      </div>
      <div style={{ marginTop: '6px', fontSize: '12px', fontWeight: '700', color: selected ? 'var(--warning-text)' : 'var(--text-muted)' }}>
        {caption(hover || selected)}
      </div>
    </div>
  );
}
