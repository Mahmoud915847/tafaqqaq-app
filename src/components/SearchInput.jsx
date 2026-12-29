import './FilterControls.css';

// A search box with a magnifier and a clear button.
//   <SearchInput value={text} onChange={setText} placeholder="ابحث باسم الشركة…" />
export default function SearchInput({ value, onChange, placeholder, label }) {
  return (
    <div className="tq-search">
      <svg className="tq-search__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="text"
        autoComplete="off"
        className="tq-search__input"
        aria-label={label ?? placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Escape') onChange(''); }}
      />
      {value && (
        <button type="button" className="tq-search__clear" aria-label="مسح البحث" onClick={() => onChange('')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}
