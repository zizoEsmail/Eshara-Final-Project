/** Default origin when the user has not shared location: Tanta city centre (demo region). */
export const DEFAULT_ORIGIN = { lat: 30.7865, lng: 31.0004 };
/** Great-circle distance in km (Haversine). Backend uses SQL Server geography.STDistance. */
export function distanceKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function directionsUrl(p) {
  return `https://www.openstreetmap.org/directions?route=%3B${p.lat}%2C${p.lng}#map=15/${p.lat}/${p.lng}`;
}
