// ---------- property location: the pin (lat / lng) and the optional map link ----------

// Centre of the map before the client picks a spot (Amman)
export const DEFAULT_CENTER = [31.9539, 35.9106];

export const LOCATION_URL_MAX = 500;

// Same rule as the backend (LocationLinks): only well-known map sites, http or https, no user info, default port.
export function isAllowedMapLink(url) {
  const text = (url ?? '').trim();
  if (!text || text.length > LOCATION_URL_MAX) return false;
  let u;
  try {
    u = new URL(text);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  if (u.username || u.password || u.port) return false;
  const host = u.hostname.toLowerCase();
  const path = u.pathname.toLowerCase();
  switch (host) {
    case 'maps.app.goo.gl':
    case 'maps.google.com':
    case 'waze.com':
    case 'www.waze.com':
    case 'ul.waze.com':
    case 'maps.apple.com':
    case 'openstreetmap.org':
    case 'www.openstreetmap.org':
    case 'osm.org':
      return true;
    case 'goo.gl':
    case 'google.com':
    case 'www.google.com':
      return path.startsWith('/maps');
    default:
      return false;
  }
}

// A map link for a pin (used when the client gave no link of their own)
export function pinLink(lat, lng) {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export const hasPin = (lat, lng) => typeof lat === 'number' && typeof lng === 'number';

export const LOCATION_REQUIRED_MESSAGE = 'حدّد موقع العقار على الخريطة أو الصق رابط الموقع (واحد منهما على الأقل).';

export const LOCATION_LINK_MESSAGE = 'رابط الموقع يجب أن يكون من خرائط جوجل أو Waze أو خرائط آبل أو OpenStreetMap.';

// Arabic message for a failed «use my location»
export function geolocationMessage(error) {
  if (error?.code === 1) return 'لم يُسمح للموقع بالوصول إلى مكانك. فعّل الإذن من المتصفح أو اختر المكان على الخريطة.';
  if (error?.code === 3) return 'استغرق تحديد مكانك وقتاً طويلاً. حاول مرة أخرى أو اختر المكان على الخريطة.';
  return 'تعذّر تحديد مكانك. اختر المكان على الخريطة.';
}
