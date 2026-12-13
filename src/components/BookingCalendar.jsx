import { useState } from 'react';

// A month calendar for choosing the inspection day.
// dates: [{ value: 'yyyy-MM-dd', label }] the days the client may choose (from bookableDates)
// fullDates: days the office is fully booked (shown crossed out, not selectable)
// value: the chosen 'yyyy-MM-dd' or ''   onChange(value)
// Dates are plain calendar dates (Jordan), so everything here is done in UTC to avoid time-zone shifts.

const DAY_HEADERS = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];   // the week starts on Saturday
const monthName = new Intl.DateTimeFormat('ar-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const parse = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
};
const monthIndex = ({ y, m }) => y * 12 + (m - 1);
const pad = (n) => String(n).padStart(2, '0');

const arrowStyle = (disabled) => ({
  width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff',
  color: '#0d6e75', fontSize: '18px', fontWeight: '800', lineHeight: 1,
  cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.35 : 1,
});

export default function BookingCalendar({ dates, fullDates = [], value, onChange }) {
  const first = dates[0] ? parse(dates[0].value) : null;
  const last = dates.length ? parse(dates[dates.length - 1].value) : null;

  // the month on screen: the chosen day's month, else the first month with a bookable day
  const [view, setView] = useState(() => (value ? parse(value) : first));

  if (!first || !last) {
    return (
      <div style={{ padding: '14px', borderRadius: '10px', backgroundColor: '#f8fafc', color: '#64748b', fontSize: '13px', textAlign: 'center' }}>
        لا توجد أيام متاحة للحجز حالياً.
      </div>
    );
  }

  const shown = view ?? first;
  const minMonth = monthIndex(first);
  const maxMonth = monthIndex(last);
  const current = monthIndex(shown);
  const goTo = (index) => setView({ y: Math.floor(index / 12), m: (index % 12) + 1, d: 1 });

  const available = new Set(dates.map((d) => d.value));
  const full = new Set(fullDates);

  const daysInMonth = new Date(Date.UTC(shown.y, shown.m, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(shown.y, shown.m - 1, 1)).getUTCDay() + 1) % 7;   // Saturday = 0
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div style={{ border: '1px solid #cbd5e1', borderRadius: '12px', padding: '14px', backgroundColor: '#ffffff', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <button type="button" aria-label="الشهر السابق" disabled={current <= minMonth} onClick={() => goTo(current - 1)}
          style={arrowStyle(current <= minMonth)}>›</button>
        <div aria-live="polite" style={{ fontSize: '15px', fontWeight: '800', color: '#0c232f' }}>
          {monthName.format(new Date(Date.UTC(shown.y, shown.m - 1, 1)))}
        </div>
        <button type="button" aria-label="الشهر التالي" disabled={current >= maxMonth} onClick={() => goTo(current + 1)}
          style={arrowStyle(current >= maxMonth)}>‹</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }}>
        {DAY_HEADERS.map((h) => (
          <div key={h} style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', padding: '4px 0' }}>{h}</div>
        ))}

        {cells.map((day, i) => {
          if (day === null) return <div key={`blank-${i}`} />;
          const iso = `${shown.y}-${pad(shown.m)}-${pad(day)}`;
          const isFull = full.has(iso);
          const isOpen = available.has(iso) && !isFull;
          const selected = iso === value;
          const label = dates.find((d) => d.value === iso)?.label;
          return (
            <button key={iso} type="button" disabled={!isOpen} onClick={() => onChange(iso)}
              aria-pressed={selected} aria-label={label ? `${label}${isFull ? ' (محجوز بالكامل)' : ''}` : String(day)}
              title={isFull ? 'محجوز بالكامل' : undefined}
              style={{
                height: '38px', borderRadius: '8px', fontSize: '13px', fontWeight: selected ? '800' : '600', fontFamily: 'inherit',
                border: selected ? '1.5px solid #0d6e75' : '1px solid transparent',
                backgroundColor: selected ? '#0d6e75' : isOpen ? '#e6f4f5' : 'transparent',
                color: selected ? '#ffffff' : isOpen ? '#0d6e75' : '#cbd5e1',
                textDecoration: isFull ? 'line-through' : 'none',
                cursor: isOpen ? 'pointer' : 'not-allowed',
              }}>
              {day}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '12px', fontSize: '11px', color: '#64748b' }}>
        <span><span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '3px', backgroundColor: '#e6f4f5', border: '1px solid #0d6e75', marginInlineEnd: '5px' }} />يوم متاح</span>
        <span><span style={{ display: 'inline-block', width: '10px', height: '10px', borderRadius: '3px', backgroundColor: '#0d6e75', marginInlineEnd: '5px' }} />اليوم المختار</span>
        <span style={{ color: '#94a3b8' }}>الأيام الرمادية غير متاحة (إجازة الشركة أو خارج المدة)</span>
      </div>
    </div>
  );
}
