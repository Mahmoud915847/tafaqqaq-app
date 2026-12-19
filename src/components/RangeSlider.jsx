import './FilterControls.css';

// A slider with a filled track: the lowest value is on the left, the highest on the right.
//   <RangeSlider label="السعر" min={0.1} max={5} step={0.1} value={price} onChange={setPrice} valueText="2 د.أ" />
export default function RangeSlider({ label, min, max, step, value, onChange, valueText }) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <input
      type="range"
      className="tq-range"
      aria-label={label}
      aria-valuetext={valueText}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ '--tq-fill': `${fill}%` }}
    />
  );
}
