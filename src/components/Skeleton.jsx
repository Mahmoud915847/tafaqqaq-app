// A grey placeholder block with a soft shimmer (the animation is in index.css: .tq-skeleton).
// Build a skeleton screen from a few of these that match the shape of the real content, so the page doesn't jump
// when the data arrives.
//   <Skeleton width={120} height={14} />            a text line
//   <Skeleton width={48} height={48} radius="50%" /> an avatar
export default function Skeleton({ width = '100%', height = 14, radius = 6, style }) {
  return (
    <span
      className="tq-skeleton"
      aria-hidden="true"
      style={{ display: 'block', width, height, borderRadius: radius, flexShrink: 0, ...style }}
    />
  );
}

// Wrap a whole skeleton screen with this: screen readers hear one «loading» message instead of nothing.
export function SkeletonGroup({ label = 'جارٍ التحميل…', children, style }) {
  return (
    <div role="status" aria-busy="true" style={style}>
      <span className="tq-sr-only">{label}</span>
      {children}
    </div>
  );
}
