import { useEffect, useRef, useState } from 'react';
import './Reveal.css';

// Fades its content in (once) when it scrolls into view.
//   <Reveal>…</Reveal>                       slides up
//   <Reveal variant="right" delay={120}>     variant: up | down | right | left | zoom; delay in ms (for a staggered row)
//   <Reveal fill>                            use around a card inside a grid so the cards keep equal heights
// Nothing is hidden for people who prefer reduced motion, or when the browser has no IntersectionObserver.
export default function Reveal({ children, variant = 'up', delay = 0, fill = false, style }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(
    () => typeof IntersectionObserver === 'undefined'
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (shown || !ref.current) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: '0px 0px -6% 0px' }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [shown]);

  const className = `tq-reveal tq-reveal--${variant}${fill ? ' tq-reveal--fill' : ''}${shown ? ' is-visible' : ''}`;
  return (
    <div ref={ref} className={className} style={{ '--tq-delay': `${delay}ms`, ...style }}>
      {children}
    </div>
  );
}
