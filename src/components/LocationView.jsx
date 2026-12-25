import { lazy, Suspense } from 'react';
import { hasPin, isAllowedMapLink, pinLink } from '../api/location';

// The map is loaded only when a pin exists, so Leaflet stays out of the main bundle.
const LocationMap = lazy(() => import('./LocationMap'));

const linkStyle = {
  display: 'inline-block', padding: '8px 16px', borderRadius: '8px', border: '1.5px solid #0d6e75',
  backgroundColor: 'var(--bg-card)', color: 'var(--primary-text)', fontSize: '13px', fontWeight: '700', textDecoration: 'none',
};

// Where the property is: the pin on a small map and/or the client's map link, each opened in a new tab.
// compact: buttons only, no map (for lists). Shows nothing when the client gave no location.
export default function LocationView({ lat, lng, locationUrl, compact = false }) {
  const pin = hasPin(lat, lng);
  const link = locationUrl && isAllowedMapLink(locationUrl) ? locationUrl : null;
  if (!pin && !link) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {pin && !compact && (
        <Suspense fallback={<div style={{ height: '200px', borderRadius: '10px', backgroundColor: 'var(--bg-muted)' }} />}>
          <LocationMap lat={lat} lng={lng} />
        </Suspense>
      )}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {link && <a href={link} target="_blank" rel="noopener noreferrer" style={linkStyle}>فتح رابط الموقع</a>}
        {pin && <a href={pinLink(lat, lng)} target="_blank" rel="noopener noreferrer" style={linkStyle}>{link ? 'فتح الدبوس على الخريطة' : 'فتح الموقع'}</a>}
      </div>
    </div>
  );
}
