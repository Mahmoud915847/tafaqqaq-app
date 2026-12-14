import L from 'leaflet';

// The pin is an emoji, so no marker image files are needed (they break under Vite's bundling).
export const pinIcon = L.divIcon({
  html: '<div style="font-size:30px;line-height:30px;text-shadow:0 1px 3px rgba(0,0,0,.35)">📍</div>',
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 28],
});

export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
