import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { pinIcon, TILE_URL, TILE_ATTRIBUTION } from './leafletPin';

// A read-only map with the saved pin (loaded on demand by LocationView).
export default function LocationMap({ lat, lng }) {
  return (
    <div dir="ltr" style={{ height: '200px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)', isolation: 'isolate' }}>
      <MapContainer center={[lat, lng]} zoom={16} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
        <Marker position={[lat, lng]} icon={pinIcon} interactive={false} />
      </MapContainer>
    </div>
  );
}
