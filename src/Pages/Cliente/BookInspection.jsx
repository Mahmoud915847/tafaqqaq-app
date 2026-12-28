import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import OfficeAvatar from '../../components/OfficeAvatar';
import BookingCalendar from '../../components/BookingCalendar';
import { isAllowedMapLink, LOCATION_URL_MAX, LOCATION_LINK_MESSAGE, LOCATION_REQUIRED_MESSAGE } from '../../api/location';
import { listMyProperties } from '../../api/properties';
import { getOffice, formatPrice, formatPricePerM2, totalPrice, priceRowLabel, propertyTypeLabel, officeErrorMessage } from '../../api/offices';
import {
  createBooking, bookableDates, formatBookingDate, bookingNumber, bookingErrorMessage, MAX_DAYS_AHEAD,
  formatAppointment, openTimeSlots,
} from '../../api/bookings';

// Leaflet is loaded only when this page opens, not with the rest of the app
const LocationPicker = lazy(() => import('../../components/LocationPicker'));

const labelStyle = { display: 'block', fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '6px' };
const inputStyle = {
  width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)',
  fontSize: '13px', outline: 'none', backgroundColor: 'var(--bg-card)'
};
const numberInput = { ...inputStyle, direction: 'ltr', textAlign: 'right' };
const cardStyle = {
  backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)',
  padding: '24px 28px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
};
const primaryButton = {
  backgroundColor: '#0d6e75', color: '#ffffff', padding: '10px 24px', borderRadius: '8px',
  fontSize: '14px', fontWeight: '700', cursor: 'pointer', border: 'none'
};

// Same limits as the backend (BookingPropertyInput)
const LIMITS = {
  areaM2: { min: 10, max: 100000, label: 'المساحة' },
  floor: { min: -5, max: 100, label: 'رقم الطابق' },
  bedrooms: { min: 0, max: 50, label: 'غرف النوم' },
  bathrooms: { min: 0, max: 50, label: 'الحمامات' },
  buildingAge: { min: 0, max: 200, label: 'عمر البناء' },
};

// '' -> null, '12' -> 12 ; returns undefined when the text is not a valid number
function parseNumber(text, integer) {
  const t = String(text).trim();
  if (t === '') return null;
  const n = Number(t);
  if (!Number.isFinite(n)) return undefined;
  if (integer && !Number.isInteger(n)) return undefined;
  return n;
}

function MessageCard({ title, text, children }) {
  return (
    <div style={{ ...cardStyle, padding: '48px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-main)', marginBottom: text ? '6px' : 0 }}>{title}</div>
      {text && <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 18px', lineHeight: 1.7 }}>{text}</p>}
      {children}
    </div>
  );
}

export default function BookInspection() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const officeId = searchParams.get('company');
  const savedPropertyId = searchParams.get('property');   // book again for one of my saved properties (عقاراتي)

  // ----- office -----
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ key: null, office: null, error: null });
  const requestKey = `${officeId}|${reloadKey}`;
  const loading = Boolean(officeId) && result.key !== requestKey;

  useEffect(() => {
    if (!officeId) return undefined;
    let ignore = false;
    getOffice(officeId)
      .then((office) => { if (!ignore) setResult({ key: requestKey, office, error: null }); })
      .catch((err) => { if (!ignore) setResult({ key: requestKey, office: null, error: err }); });
    return () => { ignore = true; };
  }, [officeId, requestKey]);

  const office = loading ? null : result.office;
  const loadError = loading ? null : result.error;

  // ----- saved property (P2): its details are used as they were saved, so the form only asks for the day -----
  const [savedResult, setSavedResult] = useState({ id: null, property: null, failed: false });
  useEffect(() => {
    if (!savedPropertyId) return undefined;
    let ignore = false;
    listMyProperties({ page: 1, pageSize: 50 })
      .then((list) => {
        if (ignore) return;
        const found = list.items.find((item) => item.id === savedPropertyId)?.property ?? null;
        setSavedResult({ id: savedPropertyId, property: found, failed: !found });
      })
      .catch(() => { if (!ignore) setSavedResult({ id: savedPropertyId, property: null, failed: true }); });
    return () => { ignore = true; };
  }, [savedPropertyId]);
  const savedLoading = Boolean(savedPropertyId) && savedResult.id !== savedPropertyId;
  const saved = savedPropertyId && savedResult.id === savedPropertyId ? savedResult.property : null;
  const savedFailed = Boolean(savedPropertyId) && savedResult.id === savedPropertyId && savedResult.failed;

  // ----- form -----
  const [propertyType, setPropertyType] = useState('');
  const [area, setArea] = useState('');
  const [floor, setFloor] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [buildingAge, setBuildingAge] = useState('');
  const [hasElevator, setHasElevator] = useState(false);
  const [hasParking, setHasParking] = useState(false);
  const [address, setAddress] = useState('');
  const [pin, setPin] = useState(null);            // { lat, lng } chosen on the map, or null
  const [locationUrl, setLocationUrl] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');     // 'Morning' | 'Afternoon'
  const [fullDates, setFullDates] = useState([]);   // days the backend said are FULLY_BOOKED

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState(null);     // the 201 response -> success screen

  const dates = useMemo(() => bookableDates(office?.workingHours), [office]);
  // A choice that is no longer offered (office reloaded) counts as not chosen
  const selectedPrice = office?.prices.find((p) => p.propertyType === (saved ? saved.type : propertyType)) ?? null;
  // live preview of the starting price (the server calculates the real one)
  const previewArea = saved ? saved.areaM2 : area;
  const previewTotal = selectedPrice ? totalPrice(selectedPrice.pricePerM2, previewArea) : null;
  const selectedDate = dates.some((d) => d.value === date) && !fullDates.includes(date) ? date : '';
  // Only the parts of the day the office works in. With one option there is nothing to choose.
  const slots = openTimeSlots(office?.workingHours, selectedDate);
  const selectedSlot = slots.length === 1 ? slots[0].value : (slots.find((s) => s.value === timeSlot)?.value ?? '');
  const isLand = selectedPrice?.propertyType === 'Land';

  const validate = () => {
    if (saved) {
      if (!selectedPrice) return 'هذه الشركة لا تفحص هذا النوع من العقارات. اختر شركة أخرى.';
      if (!selectedDate) return 'اختر تاريخ الفحص.';
      if (!selectedSlot) return 'اختر فترة الفحص: صباحاً أو مساءً.';
      return { saved: true };
    }
    if (!selectedPrice) return 'اختر نوع العقار من الأنواع التي تفحصها الشركة.';
    const values = { areaM2: parseNumber(area, false) };
    if (!isLand) {
      values.floor = parseNumber(floor, true);
      values.bedrooms = parseNumber(bedrooms, true);
      values.bathrooms = parseNumber(bathrooms, true);
      values.buildingAge = parseNumber(buildingAge, true);
    }
    if (values.areaM2 === null) return 'أدخل مساحة العقار.';
    for (const [key, value] of Object.entries(values)) {
      const { min, max, label } = LIMITS[key];
      if (value === undefined || (value !== null && (value < min || value > max))) {
        return `${label} يجب أن تكون رقماً بين ${min} و ${max}.`;
      }
    }
    const cleanAddress = address.trim();
    if (cleanAddress.length < 5 || cleanAddress.length > 300) return 'أدخل عنوان العقار (5 أحرف على الأقل).';
    if (!pin && !locationUrl.trim()) return LOCATION_REQUIRED_MESSAGE;
    if (locationUrl.trim() && !isAllowedMapLink(locationUrl)) return LOCATION_LINK_MESSAGE;
    if (!selectedDate) return 'اختر تاريخ الفحص.';
    if (!selectedSlot) return 'اختر فترة الفحص: صباحاً أو مساءً.';
    return { values, cleanAddress };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const checked = validate();
    if (typeof checked === 'string') {
      setFormError(checked);
      return;
    }

    const { values, cleanAddress } = checked;
    const body = checked.saved ? {
      officeId: office.id,
      propertyId: savedPropertyId,
      scheduledDate: selectedDate,
      timeSlot: selectedSlot,
    } : {
      officeId: office.id,
      propertyType: selectedPrice.propertyType,
      scheduledDate: selectedDate,
      timeSlot: selectedSlot,
      property: {
        areaM2: values.areaM2,
        floor: isLand ? null : values.floor,
        bedrooms: isLand ? null : values.bedrooms,
        bathrooms: isLand ? null : values.bathrooms,
        buildingAge: isLand ? null : values.buildingAge,
        hasElevator: isLand ? false : hasElevator,
        hasParking: isLand ? false : hasParking,
        address: cleanAddress,
        lat: pin ? Number(pin.lat.toFixed(6)) : null,   // the backend needs both or neither
        lng: pin ? Number(pin.lng.toFixed(6)) : null,
        locationUrl: locationUrl.trim() || null,
      },
    };

    setSubmitting(true);
    try {
      const created = await createBooking(body);
      setBooking(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.status === 401) {
        // the session expired: log in again and come back here
        navigate('/login', { replace: true, state: { from: location.pathname + location.search } });
        return;
      }
      setFormError(bookingErrorMessage(err));
      if (err.code === 'FULLY_BOOKED') setFullDates((list) => [...list, selectedDate]);
      // prices or hours changed since the page loaded: load the office again
      if (['PRICE_NOT_FOUND', 'OFFICE_CLOSED', 'SLOT_CLOSED'].includes(err.code)) setReloadKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  // ----- page content -----
  let content;
  if (!officeId) {
    content = (
      <MessageCard title="اختر شركة أولاً" text="ابدأ من صفحة الشركات واضغط «احجز فحص» على الشركة التي تريدها.">
        <button type="button" onClick={() => navigate('/companies')} style={primaryButton}>تصفّح الشركات</button>
      </MessageCard>
    );
  } else if (booking) {
    // ----- success (G5): the booking details page comes with Person B's work -----
    content = (
      <div style={{ ...cardStyle, maxWidth: '560px', margin: '0 auto', textAlign: 'center', padding: '36px' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--success-bg)', color: 'var(--success-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', fontWeight: '800', margin: '0 auto 16px' }}>
          ✓
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>تم إرسال طلب الحجز</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-muted)', margin: '0 0 22px' }}>
          رقم الطلب <span style={{ fontWeight: '800', color: 'var(--text-main)', direction: 'ltr', display: 'inline-block' }}>#{bookingNumber(booking.id)}</span>
        </p>

        {/* The request is only sent: the office has not accepted it yet */}
        <div role="status" style={{ textAlign: 'right', backgroundColor: 'var(--warning-bg)', borderRadius: '10px', padding: '14px 18px', marginBottom: '16px' }}>
          <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--warning-text)', marginBottom: '4px' }}>
            طلبك انرسل للشركة، لكن لسا ما انقبل.
          </div>
          <p style={{ fontSize: '12px', color: 'var(--warning-text)', margin: 0, lineHeight: 1.7 }}>
            لازم الشركة تراجع الطلب وتقبله أو ترفضه. ما بتقدر تدفع قبل ما تقبل الشركة وتحدد السعر النهائي وتوافق عليه. بيوصلك إيميل لما ترد الشركة، وبتقدر تتابع حالة الطلب من «حجوزاتي».
          </p>
        </div>

        <div style={{ textAlign: 'right', backgroundColor: 'var(--bg-muted)', borderRadius: '10px', padding: '16px 18px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
          {[
            ['الشركة', booking.officeName],
            ['العقار', `${propertyTypeLabel(booking.propertyType)} · ${booking.areaM2} م²`],
            ['سعر المتر المربع', formatPricePerM2(booking.pricePerM2)],
            ['موعد الفحص', formatAppointment(booking)],
            ['السعر المبدئي', formatPrice(booking.initialPrice)],
            ['الحالة', 'بانتظار رد الشركة'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
              <span style={{ color: 'var(--text-muted)' }}>{k}</span>
              <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{v}</span>
            </div>
          ))}
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.7, margin: '0 0 20px' }}>
          الشركة بتراجع طلبك، بتعيّن المهندس، وبتحدد السعر النهائي. بيوصلك إشعار للموافقة على السعر قبل الدفع.
        </p>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button type="button" onClick={() => navigate('/bookings')} style={primaryButton}>حجوزاتي</button>
          <button type="button" onClick={() => navigate('/companies')}
            style={{ ...primaryButton, backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', border: '1.5px solid #0d6e75' }}>
            تصفّح الشركات
          </button>
        </div>
      </div>
    );
  } else if (savedLoading) {
    content = <MessageCard title="جارٍ تحميل بيانات عقارك…" />;
  } else if (savedFailed) {
    content = (
      <MessageCard title="لم نجد هذا العقار" text="ربما انحذف أو ليس من عقاراتك. افتح «عقاراتي» واختر من جديد.">
        <button type="button" onClick={() => navigate('/my-properties')} style={primaryButton}>عقاراتي</button>
      </MessageCard>
    );
  } else if (loading && !office) {
    content = <MessageCard title="جارٍ تحميل بيانات الشركة…" />;
  } else if (loadError?.status === 404) {
    content = (
      <MessageCard title="هذه الشركة غير متاحة للحجز حالياً" text="اختر شركة أخرى من قائمة الشركات.">
        <button type="button" onClick={() => navigate('/companies')} style={primaryButton}>تصفّح الشركات</button>
      </MessageCard>
    );
  } else if (loadError) {
    content = (
      <MessageCard title={officeErrorMessage(loadError)}>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)}
          style={{ ...primaryButton, backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', border: '1.5px solid #0d6e75' }}>
          إعادة المحاولة
        </button>
      </MessageCard>
    );
  } else {
    const openDayNames = office.workingHours.filter((h) => !h.isClosed).length;

    content = (
      <form onSubmit={handleSubmit} noValidate className="tq-r-stack" style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '28px', alignItems: 'start' }}>
        {/* Main Form Cards on Right (Child 1 in RTL) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Saved property: shown as it was saved, nothing to fill in */}
          {saved && (
            <div style={cardStyle}>
              <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '14px' }}>عقارك المحفوظ</h2>
              <div style={{ backgroundColor: 'var(--bg-muted)', borderRadius: '10px', padding: '14px 16px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>النوع والمساحة</span>
                  <span style={{ fontWeight: '700', color: 'var(--text-main)' }}>{propertyTypeLabel(saved.type)} · {saved.areaM2} م²</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>العنوان</span>
                  <span style={{ fontWeight: '700', color: 'var(--text-main)', textAlign: 'start' }}>{saved.address}</span>
                </div>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
                بنستخدم بيانات العقار وموقعه كما انحفظوا. اختر الموعد بس.
              </div>
            </div>
          )}

          {/* Card 1: بيانات العقار */}
          {!saved && (
          <div style={cardStyle}>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '18px' }}>
              بيانات العقار
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Row 1: property type (the office's price per m²) and area */}
              <div className="tq-r-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={labelStyle}>نوع العقار</label>
                  <select value={selectedPrice ? propertyType : ''} onChange={(e) => setPropertyType(e.target.value)} style={inputStyle}>
                    <option value="">اختر نوع العقار</option>
                    {office.prices.map((p) => <option key={p.id} value={p.propertyType}>{priceRowLabel(p)}</option>)}
                  </select>
                </div>

                <div>
                  <label style={labelStyle}>المساحة (م²)</label>
                  <input type="number" inputMode="decimal" min="10" placeholder="140" value={area}
                    onChange={(e) => setArea(e.target.value)} style={numberInput} />
                </div>
              </div>

              {!isLand && (
                <>
                  {/* Row 2 */}
                  <div className="tq-r-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div>
                      <label style={labelStyle}>رقم الطابق <span style={{ fontWeight: 400 }}>(اختياري)</span></label>
                      <input type="number" inputMode="numeric" placeholder="3" value={floor}
                        onChange={(e) => setFloor(e.target.value)} style={numberInput} />
                    </div>
                    <div>
                      <label style={labelStyle}>غرف النوم <span style={{ fontWeight: 400 }}>(اختياري)</span></label>
                      <input type="number" inputMode="numeric" min="0" placeholder="3" value={bedrooms}
                        onChange={(e) => setBedrooms(e.target.value)} style={numberInput} />
                    </div>
                  </div>

                  {/* Row 3 */}
                  <div className="tq-r-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    <div>
                      <label style={labelStyle}>عمر البناء (سنة) <span style={{ fontWeight: 400 }}>(اختياري)</span></label>
                      <input type="number" inputMode="numeric" min="0" placeholder="20" value={buildingAge}
                        onChange={(e) => setBuildingAge(e.target.value)} style={numberInput} />
                    </div>
                    <div>
                      <label style={labelStyle}>الحمامات <span style={{ fontWeight: 400 }}>(اختياري)</span></label>
                      <input type="number" inputMode="numeric" min="0" placeholder="2" value={bathrooms}
                        onChange={(e) => setBathrooms(e.target.value)} style={numberInput} />
                    </div>
                  </div>

                  {/* Row 4: Checkboxes */}
                  <div style={{ display: 'flex', gap: '24px', paddingTop: '4px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--text-sub)' }}>
                      <input type="checkbox" checked={hasElevator} onChange={(e) => setHasElevator(e.target.checked)}
                        style={{ width: '16px', height: '16px', accentColor: '#0d6e75' }} />
                      <span>فيه مصعد</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--text-sub)' }}>
                      <input type="checkbox" checked={hasParking} onChange={(e) => setHasParking(e.target.checked)}
                        style={{ width: '16px', height: '16px', accentColor: '#0d6e75' }} />
                      <span>فيه موقف</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          </div>

          )}

          {/* Card 2: الموقع والموعد */}
          <div style={cardStyle}>
            <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '18px' }}>
              {saved ? 'الموعد' : 'الموقع والموعد'}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {!saved && (<>
              <div>
                <label style={labelStyle}>عنوان العقار</label>
                <input type="text" maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)}
                  placeholder="مثال: خلدا، شارع وصفي التل، عمارة 12" style={inputStyle} />
              </div>

              {/* The pin on the map: loaded on demand so Leaflet stays out of the main bundle. The pin or the link is required. */}
              <div>
                <label style={labelStyle}>موقع العقار على الخريطة</label>
                <Suspense fallback={<div style={{ height: '280px', borderRadius: '10px', backgroundColor: 'var(--bg-muted)' }} />}>
                  <LocationPicker value={pin} onChange={setPin} />
                </Suspense>
              </div>

              <div>
                <label style={labelStyle}>رابط الموقع</label>
                <input type="url" dir="ltr" maxLength={LOCATION_URL_MAX} value={locationUrl} onChange={(e) => setLocationUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..." style={{ ...inputStyle, textAlign: 'left' }} />
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  يلزم تحديد الموقع على الخريطة أو لصق رابطه (أحدهما على الأقل، أو الاثنان معاً). الروابط المقبولة: خرائط جوجل أو Waze أو خرائط آبل أو OpenStreetMap.
                </div>
              </div>
              </>)}

              <div>
                <label style={labelStyle}>تاريخ الفحص</label>
                <BookingCalendar dates={dates} fullDates={fullDates} value={selectedDate} onChange={setDate} />
                {selectedDate && (
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary-text)', marginTop: '8px' }}>
                    اليوم المختار: {formatBookingDate(selectedDate)}
                  </div>
                )}
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  من الغد حتى {MAX_DAYS_AHEAD} يوماً، وفقط في أيام دوام الشركة ({openDayNames} أيام بالأسبوع).
                </div>
              </div>

              {selectedDate && (
                <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                  <legend style={{ ...labelStyle, padding: 0 }}>فترة الفحص</legend>
                  <div className="tq-r-two" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                    {slots.map((s) => {
                      const chosen = s.value === selectedSlot;
                      return (
                        <label key={s.value} style={{
                          display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', borderRadius: '10px', cursor: 'pointer',
                          border: `1.5px solid ${chosen ? '#0d6e75' : 'var(--border-strong)'}`, backgroundColor: chosen ? 'var(--primary-light)' : 'var(--bg-card)',
                        }}>
                          <input type="radio" name="timeSlot" value={s.value} checked={chosen} onChange={() => setTimeSlot(s.value)}
                            style={{ width: '16px', height: '16px', accentColor: '#0d6e75' }} />
                          <span>
                            <span style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-main)' }}>{s.label}</span>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{s.hours}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {slots.length === 1 && (
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>الشركة تعمل في هذه الفترة فقط في اليوم المختار.</div>
                  )}
                </fieldset>
              )}
            </div>
          </div>
        </div>

        {/* Left Column: ملخص الحجز Card matching 09 Book Inspection.png */}
        {/* Stays in view under the navbar (76px high) while the form scrolls; scrolls inside itself on a short screen */}
        <div style={{ ...cardStyle, padding: '24px', position: 'sticky', top: '96px', maxHeight: 'calc(100vh - 116px)', overflowY: 'auto' }}>
          <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-main)', marginBottom: '16px' }}>
            ملخص الحجز
          </h2>

          {/* Office Profile snippet */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <OfficeAvatar office={office} size={44} />
            <div>
              <Link to={`/company/${office.id}`} style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-main)' }}>
                {office.name}
              </Link>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {office.city}{office.ratingCount > 0 ? ` • ★ ${Number(office.ratingAvg).toFixed(1)}` : ''}
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>العقار</span>
              <span style={{ fontWeight: '600', color: 'var(--text-main)' }}>
                {selectedPrice ? propertyTypeLabel(selectedPrice.propertyType) : '—'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>الموعد</span>
              <span style={{ fontWeight: '600', color: 'var(--text-main)' }}>{selectedDate ? formatAppointment({ scheduledDate: selectedDate, timeSlot: selectedSlot }) : '—'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--text-muted)' }}>سعر الفحص المبدئي</span>
              <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--primary-text)' }}>
                {previewTotal !== null ? formatPrice(previewTotal) : '—'}
              </span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-sub)', margin: 0 }}>
              {selectedPrice
                ? `${formatPricePerM2(selectedPrice.pricePerM2)}${previewTotal !== null ? ` × ${Number(previewArea)} م²` : ' — أدخل المساحة لحساب السعر'}`
                : `من ${formatPricePerM2(office.startingPricePerM2)} — اختر نوع العقار والمساحة لحساب السعر`}
            </p>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
              السعر النهائي بتحدده الشركة بعد مراجعة تفاصيل العقار، وبتوصلك إشعار للموافقة عليه قبل الدفع.
            </p>
          </div>

          {formError && (
            <div role="alert" style={{ backgroundColor: 'var(--danger-bg)', border: '1px solid var(--danger-border)', color: 'var(--danger-text)', borderRadius: '8px', padding: '10px 12px', fontSize: '12.5px', lineHeight: 1.6, marginBottom: '12px' }}>
              {formError}
              {formError.includes('طلبات مفتوحة') && (
                <div style={{ marginTop: '6px' }}>
                  <Link to="/bookings" style={{ color: 'var(--danger-text)', fontWeight: '700' }}>عرض حجوزاتي</Link>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%', backgroundColor: '#0d6e75', color: '#ffffff', padding: '12px', borderRadius: '8px',
              fontWeight: '700', fontSize: '14px', border: 'none', marginBottom: '12px',
              cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1
            }}
          >
            {submitting ? 'جارٍ إرسال الطلب…' : 'أرسل طلب الحجز'}
          </button>

          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
            ما بيتم الدفع الآن، الدفع بيتفعل بعد موافقة الشركة وموافقتك على السعر.
          </div>
        </div>
      </form>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-page)', direction: 'rtl', fontFamily: 'var(--font-family)' }}>
      <Navbar />

      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px 80px', width: '100%', flex: 1 }}>
        {/* Breadcrumb */}
        <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
          <Link to="/companies" style={{ color: 'var(--primary-text)', fontWeight: '600' }}>الشركات</Link>
          {office && (
            <>
              <span style={{ margin: '0 8px' }}>/</span>
              <Link to={`/company/${office.id}`} style={{ color: 'var(--primary-text)', fontWeight: '600' }}>{office.name}</Link>
            </>
          )}
          <span style={{ margin: '0 8px' }}>/</span>
          <span style={{ color: 'var(--text-main)', fontWeight: '600' }}>حجز فحص</span>
        </div>

        {/* Title & Subtitle */}
        {!booking && (
          <div style={{ marginBottom: '28px' }}>
            <h1 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-main)', margin: '0 0 6px' }}>
              حجز فحص عقار
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>
              عبّي بيانات العقار، والشركة بتعيّن المهندس وبتأكد الموعد.
            </p>
          </div>
        )}

        {content}
      </main>

      <Footer />
    </div>
  );
}