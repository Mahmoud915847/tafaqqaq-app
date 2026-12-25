import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { pinIcon, TILE_URL, TILE_ATTRIBUTION } from './leafletPin';
import { DEFAULT_CENTER, geolocationMessage } from '../api/location';

// A map where the client puts the pin (tap or drag). value: { lat, lng } | null, onChange(value | null).

function ClickToPlace({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

// Moves the map to the pin only when the pin is outside the visible area (e.g. after «use my location»)
function KeepPinVisible({ value }) {
  const map = useMap();
  useEffect(() => {
    if (!value) return;
    const point = [value.lat, value.lng];
    if (!map.getBounds().contains(point)) map.setView(point, Math.max(map.getZoom(), 16));
  }, [value, map]);
  return null;
}

const smallButton = {
  border: '1.5px solid var(--primary)', color: 'var(--primary-text)', backgroundColor: 'var(--bg-card)', borderRadius: '8px',
  padding: '7px 14px', fontWeight: '700', fontSize: '12px', cursor: 'pointer',
};

export default function LocationPicker({ value, onChange }) {
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState('');

  const useMyLocation = () => {
    setMessage('');
    if (!navigator.geolocation) {
      setMessage(geolocationMessage(null));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChange({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        setLocating(false);
        setMessage(geolocationMessage(err));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div>
      <div dir="ltr" style={{ height: '280px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-strong)', isolation: 'isolate' }}>
        <MapContainer center={value ? [value.lat, value.lng] : DEFAULT_CENTER} zoom={value ? 16 : 12}
          style={{ height: '100%', width: '100%' }} scrollWheelZoom>
          <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
          <ClickToPlace onPick={onChange} />
          <KeepPinVisible value={value} />
          {value && (
            <Marker position={[value.lat, value.lng]} icon={pinIcon} draggable
              eventHandlers={{
                dragend: (e) => {
                  const { lat, lng } = e.target.getLatLng();
                  onChange({ lat, lng });
                },
              }} />
          )}
        </MapContainer>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginTop: '10px' }}>
        <button type="button" onClick={useMyLocation} disabled={locating} style={{ ...smallButton, opacity: locating ? 0.6 : 1 }}>
          {locating ? 'جارٍ تحديد مكانك…' : '📍 استخدم موقعي الحالي'}
        </button>
        {value && (
          <button type="button" onClick={() => { setMessage(''); onChange(null); }}
            style={{ ...smallButton, borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}>
            إزالة الدبوس
          </button>
        )}
        <span style={{ fontSize: '12px', color: value ? 'var(--success-text)' : 'var(--text-muted)' }}>
          {value ? 'تم تحديد الموقع. يمكنك سحب الدبوس لتعديله.' : 'اضغط على الخريطة لوضع الدبوس.'}
        </span>
      </div>
      {message && <div role="alert" style={{ fontSize: '12px', color: 'var(--warning-text)', marginTop: '6px' }}>{message}</div>}
    </div>
  );
}
