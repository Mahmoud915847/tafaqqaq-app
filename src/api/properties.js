import { api } from './client';

// ---------- the client's saved properties (P1 "My properties", P2 "book again") ----------

// GET /client/properties?page=&pageSize=  (the client's own properties, the last booked first)
// -> { total, page, pageSize, items: [{ id,
//        property: { type, areaM2, floor, bedrooms, bathrooms, buildingAge, hasParking, hasElevator, address, lat, lng, locationUrl },
//        bookings: [{ id, status, isExpired, scheduledDate, createdAt, officeId, officeName,
//                     report: { reportNo, overallScore, issuedAt } | null }] }] }   (bookings newest first)
export function listMyProperties({ page = 1, pageSize = 10 } = {}) {
  const params = new URLSearchParams({ page, pageSize });
  return api(`/client/properties?${params}`);
}

// A saved property is booked again with POST /client/bookings { officeId, propertyId, scheduledDate, timeSlot }
// (no property / propertyType: the saved details are used). Unknown or someone else's property -> 404 PROPERTY_NOT_FOUND.

export function propertiesErrorMessage(err) {
  if (err?.status === 0) return err.message;
  if (err?.status === 403) return 'هذه الصفحة للعملاء فقط.';
  if (err?.status === 429) {
    const minutes = Math.max(1, Math.ceil((err.retryAfterSeconds ?? 60) / 60));
    return `حاولت كثيراً، حاول مجدداً بعد ${minutes} دقيقة.`;
  }
  return 'تعذّر تحميل عقاراتك. حاول مرة أخرى.';
}
