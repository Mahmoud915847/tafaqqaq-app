import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getOfficePrices, updateOfficePrices, portalErrorMessage } from '../api/officePortal';
import { PROPERTY_TYPES, formatPrice, totalPrice } from '../api/offices';

// "قائمة الأسعار": one price per square metre for each property type (GET / PUT /office/prices).
// Saving replaces the whole list; an empty field means the office does not inspect that type.
// The client's starting price = price per m² × area (the server calculates it).

// Same limits as the backend (OfficePriceItem)
const MIN_PRICE = 0.05;
const MAX_PRICE = 1000;
const EXAMPLE_AREA = 100;

const toValues = (items) => Object.fromEntries(PROPERTY_TYPES.map((t) => [
  t.value, String(items.find((p) => p.propertyType === t.value)?.pricePerM2 ?? ''),
]));

// '' when the field is empty or valid; otherwise an Arabic message
function fieldProblem(text) {
  const value = text.trim();
  if (value === '') return '';
  const price = Number(value);
  if (!Number.isFinite(price) || price < MIN_PRICE || price > MAX_PRICE) {
    return `السعر يجب أن يكون رقماً بين ${MIN_PRICE} و ${MAX_PRICE}.`;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return 'استخدم خانتين عشريتين على الأكثر.';
  return '';
}

const inputStyle = {
  width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)',
  fontSize: '14px', outline: 'none', backgroundColor: 'var(--bg-card)'
};
const outlineButton = {
  color: 'var(--primary)', border: '1.5px solid var(--primary)', backgroundColor: 'var(--bg-card)', borderRadius: '8px',
  padding: '8px 18px', fontWeight: '700', fontSize: '13px', cursor: 'pointer'
};

export default function OfficePricesCard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, error: null });
  const [values, setValues] = useState(() => toValues([]));   // property type -> text in the field
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const loading = result.key !== reloadKey;
  const loadError = loading ? null : result.error;
  const ready = !loading && !loadError;

  useEffect(() => {
    let ignore = false;
    getOfficePrices()
      .then((items) => {
        if (ignore) return;
        setValues(toValues(items));
        setResult({ key: reloadKey, error: null });
      })
      .catch((err) => {
        if (ignore) return;
        // the session expired: log in again and come back here
        if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
        else setResult({ key: reloadKey, error: err });
      });
    return () => { ignore = true; };
  }, [reloadKey, navigate, location.pathname]);

  // any edit hides the old messages
  const setValue = (type) => (e) => {
    const { value } = e.target;
    setValues((current) => ({ ...current, [type]: value }));
    setSaved(false);
    setSaveError('');
  };

  const filled = PROPERTY_TYPES.filter((t) => values[t.value].trim() !== '');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved(false);
    const problem = PROPERTY_TYPES.map((t) => ({ t, text: fieldProblem(values[t.value]) })).find((x) => x.text);
    if (problem) {
      setSaveError(`${problem.t.label}: ${problem.text}`);
      return;
    }
    setSaveError('');

    const items = filled.map((t) => ({ propertyType: t.value, pricePerM2: Number(values[t.value]) }));

    setSaving(true);
    try {
      const updated = await updateOfficePrices(items);
      setValues(toValues(updated));
      setSaved(true);
    } catch (err) {
      if (err.status === 401) navigate('/login', { replace: true, state: { from: location.pathname } });
      else setSaveError(portalErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)',
      padding: '28px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
    }}>
      <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '8px' }}>
        قائمة الأسعار
      </h2>
      <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.7, margin: '0 0 20px' }}>
        حدّد سعر المتر المربع لكل نوع عقار. يحسب النظام سعر الفحص المبدئي للعميل = سعر المتر × مساحة العقار.
        اترك الحقل فارغاً للأنواع التي لا تفحصها شركتك.
      </p>

      {loading && <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>جارٍ تحميل الأسعار…</p>}

      {loadError && (
        <div role="alert" style={{ fontSize: '13px', color: 'var(--danger-text)' }}>
          <p style={{ margin: '0 0 12px' }}>{portalErrorMessage(loadError)}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)} style={outlineButton}>إعادة المحاولة</button>
        </div>
      )}

      {ready && (
        <form onSubmit={handleSave} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filled.length === 0 && (
            <p style={{ fontSize: '13px', color: 'var(--warning-text)', backgroundColor: 'var(--warning-bg)', borderRadius: '8px', padding: '10px 12px', margin: 0, lineHeight: 1.6 }}>
              لا توجد أسعار. بدون سعر واحد على الأقل يبقى ملف المكتب غير مكتمل ولا يظهر للعملاء.
            </p>
          )}

          {PROPERTY_TYPES.map((t) => {
            const text = values[t.value];
            const problem = fieldProblem(text);
            const example = text.trim() !== '' && !problem ? totalPrice(Number(text), EXAMPLE_AREA) : null;
            return (
              <div key={t.value} data-testid="price-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '12px', alignItems: 'start' }}>
                <label htmlFor={`price-${t.value}`} style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)', paddingTop: '10px' }}>
                  {t.label}
                </label>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input id={`price-${t.value}`} aria-label={`سعر المتر المربع، ${t.label}`} type="number" inputMode="decimal"
                      min={MIN_PRICE} max={MAX_PRICE} step="0.01" placeholder="مثال: 0.5" value={text} onChange={setValue(t.value)}
                      aria-invalid={Boolean(problem)} style={{ ...inputStyle, direction: 'ltr', textAlign: 'right' }} />
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>د.أ / م²</span>
                  </div>
                  {problem && <div style={{ fontSize: '12px', color: 'var(--danger-text)', marginTop: '4px' }}>{problem}</div>}
                  {example !== null && (
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      مثال: عقار مساحته {EXAMPLE_AREA} م² = {formatPrice(example)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {saveError && (
            <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px' }}>
              {saveError}
            </div>
          )}
          {saved && (
            <div role="status" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px' }}>
              تم حفظ الأسعار.
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '4px' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                backgroundColor: 'var(--primary)', color: '#ffffff', padding: '10px 24px', borderRadius: '8px',
                fontWeight: '700', fontSize: '14px', border: 'none',
                cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1
              }}
            >
              {saving ? 'جارٍ الحفظ…' : 'حفظ الأسعار'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
