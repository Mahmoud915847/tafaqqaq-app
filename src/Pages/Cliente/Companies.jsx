import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import {
  listOffices, formatPricePerM2, officeErrorMessage,
  PROPERTY_TYPES, SORT_OPTIONS,
} from '../../api/offices';
import { useCompare, MAX_COMPARE, MIN_COMPARE } from '../../hooks/useCompare';
import OfficeAvatar from '../../components/OfficeAvatar';
import Skeleton, { SkeletonGroup } from '../../components/Skeleton';
import LoadError from '../../components/LoadError';
import Dropdown from '../../components/Dropdown';
import RangeSlider from '../../components/RangeSlider';
import StarFilter from '../../components/StarFilter';
import SearchInput from '../../components/SearchInput';
import { useFavorites } from '../../hooks/useFavorites';
import { getUser } from '../../api/client';
import { profileErrorMessage } from '../../api/profile';

const PAGE_SIZE = 10;

const DEFAULT_FILTERS = {
  city: '',          // '' = all cities
  propertyType: '',  // '' = all types
  maxPricePerM2: '', // '' = any price
  minRating: '',     // '' = any rating
  search: '',        // part of the office name
  sort: 'rating',
};

// The price slider (JOD per m²). The far end of the slider means «any price».
const PRICE_MIN = 0.1;
const PRICE_MAX = 5;
const PRICE_STEP = 0.1;

const TYPE_CHIPS = [{ value: '', label: 'الكل' }, ...PROPERTY_TYPES];

const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '6px' };

// Placeholder shaped like one company card (same order as the real card), shown on the first load
function CompanyCardSkeleton() {
  return (
    <div style={{
      backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '18px 24px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px',
    }}>
      <div style={{ display: 'flex', gap: '12px' }}>
        <Skeleton width={110} height={36} radius={8} />
        <Skeleton width={80} height={36} radius={8} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
        <Skeleton width={50} height={10} />
        <Skeleton width={90} height={20} />
      </div>
      <Skeleton width={100} height={14} />
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <Skeleton width={150} height={16} />
          <Skeleton width={210} height={11} />
        </div>
        <Skeleton width={44} height={44} radius={10} />
      </div>
    </div>
  );
}

const pagerButton = (disabled) => ({
  padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-strong)', backgroundColor: 'var(--bg-card)',
  color: disabled ? 'var(--text-faint)' : 'var(--primary-text)', fontSize: '13px', fontWeight: '700',
  cursor: disabled ? 'not-allowed' : 'pointer'
});

export default function Companies() {
  const navigate = useNavigate();
  const savedPropertyId = useSearchParams()[0].get('property');   // «احجز فحص لنفس العقار» from عقاراتي
  const compare = useCompare();
  const favorites = useFavorites();
  const role = getUser()?.role;                  // undefined = not logged in; only clients can have favourites
  const [favMsg, setFavMsg] = useState('');

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: '' }); // last answer from the API
  const [lastData, setLastData] = useState(null);   // kept while the next page loads (no flicker)
  const [compareMsg, setCompareMsg] = useState('');
  // what the user sees in the search box and on the slider; the API is asked a moment after they stop typing / sliding
  const [searchText, setSearchText] = useState('');
  const [priceValue, setPriceValue] = useState(PRICE_MAX);

  // One key per request: when it differs from the last answer's key, we are loading
  const requestKey = JSON.stringify({ filters, page, reloadKey });
  const loading = result.key !== requestKey;

  // search box -> filter, after a short pause so the API isn't asked on every key
  useEffect(() => {
    const next = searchText.trim();
    if (next === filters.search) return undefined;
    const timer = setTimeout(() => { setFilters((f) => ({ ...f, search: next })); setPage(1); }, 350);
    return () => clearTimeout(timer);
  }, [searchText, filters.search]);

  // slider -> filter, same idea (the far end = no price limit)
  useEffect(() => {
    const next = priceValue >= PRICE_MAX ? '' : String(priceValue);
    if (next === filters.maxPricePerM2) return undefined;
    const timer = setTimeout(() => { setFilters((f) => ({ ...f, maxPricePerM2: next })); setPage(1); }, 350);
    return () => clearTimeout(timer);
  }, [priceValue, filters.maxPricePerM2]);

  // Load the list whenever the filters or the page change
  useEffect(() => {
    let ignore = false;                         // drop answers that arrive after a newer request
    const { filters: f, page: p } = JSON.parse(requestKey);
    listOffices({ ...f, page: p, pageSize: PAGE_SIZE })
      .then((res) => {
        if (ignore) return;
        setResult({ key: requestKey, data: res, error: '' });
        setLastData(res);
      })
      .catch((err) => { if (!ignore) setResult({ key: requestKey, data: null, error: officeErrorMessage(err) }); });
    return () => { ignore = true; };
  }, [requestKey]);

  const data = loading ? lastData : result.data;
  const error = loading ? '' : result.error;

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);                                 // new filters start from the first page
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchText('');
    setPriceValue(PRICE_MAX);
    setPage(1);
  };

  const toggleFavorite = async (id) => {
    if (!role) {                                 // a heart needs an account: log in, then come back here
      navigate('/login', { state: { from: '/companies' } });
      return;
    }
    setFavMsg('');
    const err = await favorites.toggle(id);
    if (err) setFavMsg(profileErrorMessage(err));
  };

  const toggleCompare = (id) => {
    const ok = compare.toggle(id);
    setCompareMsg(ok ? '' : `يمكنك مقارنة ${MAX_COMPARE} شركات كحد أقصى في وقت واحد.`);
  };

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const cities = data?.cities ?? [];
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar/>

      <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '36px 24px 80px', width: '100%', flex: 1 }}>
        {savedPropertyId && (
          <div role="status" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info-text)', borderRadius: '10px', padding: '12px 16px', fontSize: '13px', fontWeight: '700', marginBottom: '20px' }}>
            اختر الشركة التي تريد أن تفحص عقارك المحفوظ، وبنستخدم بياناته بالحجز.
          </div>
        )}

        {/* Header row matching 02 Offices.png */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '28px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>
              الشركات الهندسية
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>
              {data ? `${total} شركة موثّقة تطابق بحثك` : loading && !error ? <Skeleton width={180} height={14} style={{ marginTop: '4px' }} /> : null}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>ترتيب حسب:</span>
            <div style={{ width: '190px' }}>
              <Dropdown label="ترتيب حسب" value={filters.sort} onChange={(v) => setFilter('sort', v)} options={SORT_OPTIONS} />
            </div>
          </div>
        </div>

        {/* Search by office name */}
        <div style={{ marginBottom: '24px' }}>
          <SearchInput value={searchText} onChange={setSearchText} placeholder="ابحث باسم الشركة…" label="ابحث باسم الشركة" />
        </div>

        {/* 2-Column Grid: Filter on right (280px), Companies List on left (1fr) */}
        <div className="tq-r-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '28px', alignItems: 'stretch' }}>
          {/* Companies List (Left in RTL, Child 1) */}
          {/* The list scrolls inside a box as tall as the filter card, so it never makes the page longer */}
          <div className="tq-r-listbox" style={{ position: 'relative', minHeight: '420px' }}>
          <div className="tq-r-listinner" style={{ position: 'absolute', inset: 0, overflowY: 'auto', paddingInlineEnd: '4px', display: 'flex', flexDirection: 'column', gap: '14px', opacity: loading && data ? 0.6 : 1, transition: 'opacity 0.15s' }}>
            {favMsg && (
              <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', fontWeight: '600' }}>
                {favMsg}
              </div>
            )}
            {compareMsg && (
              <div style={{ backgroundColor: 'var(--warning-bg)', border: '1px solid var(--warning-border)', color: 'var(--warning-text)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px' }}>
                {compareMsg}
              </div>
            )}

            {/* Error */}
            {error && (
              <LoadError title="تعذّر تحميل الشركات" message={error} onRetry={() => setReloadKey((k) => k + 1)} />
            )}

            {/* First load */}
            {!error && loading && !data && (
              <SkeletonGroup label="جارٍ تحميل الشركات…" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {Array.from({ length: 5 }, (_, i) => <CompanyCardSkeleton key={i} />)}
              </SkeletonGroup>
            )}

            {/* Empty */}
            {!error && data && items.length === 0 && (
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '6px' }}>
                  لا توجد شركات تطابق بحثك
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 16px' }}>
                  جرّب تغيير المدينة أو السعر أو التقييم.
                </p>
                {hasFilters && (
                  <button type="button" onClick={resetFilters}
                    style={{ padding: '8px 20px', borderRadius: '8px', backgroundColor: '#0d6e75', color: '#ffffff', fontSize: '13px', fontWeight: '700', cursor: 'pointer', border: 'none' }}>
                    مسح الفلاتر
                  </button>
                )}
              </div>
            )}

            {!error && items.map((c) => {
              const isCompared = compare.has(c.id);

              return (
                <div
                  key={c.id}
                  className="tq-r-card"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderRadius: '14px',
                    border: '1px solid var(--border-color)',
                    padding: '18px 24px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                >
                  {/* Action Buttons on Left */}
                  <div className="tq-r-card-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {(!role || favorites.enabled) && (
                      <button
                        type="button"
                        onClick={() => toggleFavorite(c.id)}
                        aria-pressed={favorites.has(c.id)}
                        aria-label={favorites.has(c.id) ? `إزالة ${c.name} من المفضلة` : `إضافة ${c.name} إلى المفضلة`}
                        title={favorites.has(c.id) ? 'إزالة من المفضلة' : 'أضف للمفضلة'}
                        style={{
                          width: '38px', height: '38px', borderRadius: '50%', border: '1.5px solid',
                          borderColor: favorites.has(c.id) ? 'var(--danger-border)' : 'var(--border-color)',
                          backgroundColor: favorites.has(c.id) ? 'var(--danger-bg)' : 'var(--bg-card)',
                          color: favorites.has(c.id) ? '#e11d48' : 'var(--text-faint)',
                          fontSize: '18px', lineHeight: 1, cursor: 'pointer', transition: 'all 0.15s ease'
                        }}
                      >
                        {favorites.has(c.id) ? '♥' : '♡'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCompare(c.id)}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        border: '1.5px solid #0d6e75',
                        backgroundColor: isCompared ? 'var(--primary-light)' : 'var(--bg-card)',
                        color: 'var(--primary-text)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {isCompared ? 'تمت الإضافة ✓' : 'أضف للمقارنة'}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/book-inspection?company=${c.id}${savedPropertyId ? `&property=${encodeURIComponent(savedPropertyId)}` : ''}`)}
                      style={{
                        padding: '8px 20px',
                        borderRadius: '8px',
                        backgroundColor: '#0d6e75',
                        color: '#ffffff',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      احجز فحص
                    </button>
                  </div>

                  {/* Price */}
                  <div className="tq-r-card-price" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ابتداءً من</div>
                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--primary-text)', whiteSpace: 'nowrap' }}>
                      {formatPricePerM2(c.startingPricePerM2)}
                    </div>
                  </div>

                  {/* Rating */}
                  <div className="tq-r-card-rating" style={{ fontSize: '13px', fontWeight: '700', color: c.ratingCount > 0 ? 'var(--warning-text)' : 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {c.ratingCount > 0 ? (
                      <>
                        <span>★</span>
                        <span>{Number(c.ratingAvg).toFixed(1)} ({c.ratingCount} تقييم)</span>
                      </>
                    ) : (
                      <span>جديد · لا تقييمات بعد</span>
                    )}
                  </div>

                  {/* Company Info & Avatar on Right */}
                  <div className="tq-r-card-info" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
                        <span style={{
                          backgroundColor: 'var(--success-bg)',
                          color: 'var(--success-text)',
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '2px 8px',
                          borderRadius: '10px'
                        }}>
                          موثّقة
                        </span>
                        <Link to={`/company/${c.id}`} style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)' }}>
                          {c.name}
                        </Link>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        {c.engineerCount} مهندس • {c.dailyCapacity} فحوصات يومياً • {c.city}
                      </div>
                    </div>

                    <OfficeAvatar office={c} />
                  </div>
                </div>
              );
            })}

            {/* Paging */}
            {!error && totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
                <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} style={pagerButton(page <= 1 || loading)}>
                  السابق
                </button>
                <span style={{ fontSize: '13px', color: 'var(--text-sub)', fontWeight: '600' }}>
                  صفحة {page} من {totalPages}
                </span>
                <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)} style={pagerButton(page >= totalPages || loading)}>
                  التالي
                </button>
              </div>
            )}
          </div>
          </div>

          {/* Filters Card (Right in RTL, Child 2) */}
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: '16px',
            border: '1px solid var(--border-color)',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: '800', margin: 0, color: 'var(--text-main)' }}>
                تصفية النتائج
              </h2>
              {hasFilters && (
                <button type="button" onClick={resetFilters}
                  style={{ background: 'none', border: 'none', color: 'var(--primary-text)', fontSize: '12px', fontWeight: '700', cursor: 'pointer', padding: 0 }}>
                  مسح الكل
                </button>
              )}
            </div>

            {/* City (from the API) */}
            <div style={{ marginBottom: '18px' }}>
              <label style={labelStyle}>المدينة</label>
              <Dropdown
                label="المدينة"
                value={filters.city}
                onChange={(v) => setFilter('city', v)}
                options={[{ value: '', label: 'كل المدن' }, ...cities.map((city) => ({ value: city, label: city }))]}
              />
            </div>

            {/* Property Type */}
            <div style={{ marginBottom: '18px' }}>
              <label style={labelStyle}>نوع العقار</label>
              <div role="group" aria-label="نوع العقار" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {TYPE_CHIPS.map((t) => {
                  const isSel = filters.propertyType === t.value;
                  return (
                    <button
                      key={t.value || 'all'}
                      type="button"
                      aria-pressed={isSel}
                      onClick={() => setFilter('propertyType', t.value)}
                      style={{
                        padding: '6px 12px', borderRadius: '16px', border: '1px solid',
                        borderColor: isSel ? '#0d6e75' : 'var(--border-color)',
                        backgroundColor: isSel ? 'var(--primary-light)' : 'var(--bg-card)',
                        color: isSel ? 'var(--primary-text)' : 'var(--text-sub)',
                        fontSize: '12px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.15s ease'
                      }}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Max Price */}
            <div style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <label style={labelStyle}>السعر الأقصى للمتر المربع</label>
              </div>
              <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--primary-text)', marginBottom: '2px' }}>
                {priceValue >= PRICE_MAX ? 'أي سعر' : `حتى ${formatPricePerM2(priceValue)}`}
              </div>
              <RangeSlider
                label="السعر الأقصى للمتر المربع"
                min={PRICE_MIN}
                max={PRICE_MAX}
                step={PRICE_STEP}
                value={priceValue}
                onChange={setPriceValue}
                valueText={priceValue >= PRICE_MAX ? 'أي سعر' : formatPricePerM2(priceValue)}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-faint)' }}>
                <span>أي سعر</span>
                <span>{formatPricePerM2(PRICE_MIN)}</span>
              </div>
            </div>

            {/* Rating: the minimum number of stars */}
            <div>
              <label style={{ ...labelStyle, marginBottom: '8px' }}>التقييم</label>
              <StarFilter value={filters.minRating} onChange={(v) => setFilter('minRating', v)} />
            </div>
          </div>
        </div>

        {/* For office owners: how to get an office account (clients and visitors only; offices and staff already have one) */}
        {(!role || role === 'Client') && (
          <div style={{
            marginTop: '32px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            padding: '20px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
          }}>
            <div>
              <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '4px' }}>عندك مكتب هندسي؟</div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: 0, lineHeight: 1.7 }}>
                يمكنك طلب حساب مكتب لتظهر في المنصة وتستقبل حجوزات الفحص. تراجع الإدارة الطلب وتبلغك بالنتيجة.
              </p>
            </div>
            <Link to="/register-company" style={{
              padding: '10px 22px',
              borderRadius: '10px',
              backgroundColor: 'var(--primary)',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: '700',
              whiteSpace: 'nowrap'
            }}>
              طلب حساب مكتب
            </Link>
          </div>
        )}

        {/* Bottom Compare Bar: only when something is selected */}
        {compare.count > 0 && (
          <div style={{
            marginTop: '32px',
            backgroundColor: 'var(--primary-light)',
            border: '1px solid var(--primary-border)',
            borderRadius: '12px',
            padding: '16px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button
                type="button"
                disabled={compare.count < MIN_COMPARE}
                onClick={() => navigate('/compare')}
                style={{
                  backgroundColor: '#0d6e75',
                  color: '#ffffff',
                  padding: '10px 24px',
                  borderRadius: '8px',
                  fontWeight: '700',
                  fontSize: '14px',
                  border: 'none',
                  cursor: compare.count < MIN_COMPARE ? 'not-allowed' : 'pointer',
                  opacity: compare.count < MIN_COMPARE ? 0.5 : 1
                }}
              >
                قارن الآن
              </button>
              <button type="button" onClick={() => { compare.clear(); setCompareMsg(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}>
                إلغاء الاختيار
              </button>
            </div>

            <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-main)' }}>
              {compare.count === 1
                ? 'اخترت شركة واحدة، اختر شركة أخرى على الأقل للمقارنة'
                : `تم اختيار ${compare.count === 2 ? 'شركتين' : `${compare.count} شركات`} للمقارنة`}
            </span>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}