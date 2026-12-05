import { ApiError } from '@/types';
import { apiClient, USE_MOCKS } from '@/services/api/client';
import { db, seed } from '@/services/mock/store';
import { delay } from '@/services/mock/delay';
import { distanceKm } from '@/utils/geo';
import { isFacilityOpen } from '@/utils/availability';
const norm = (s) => s.toLowerCase().replace(/[ً-ٟ]/g, '');
const mock = {
  async search(q) {
    const t = norm(q.trim());
    const list = t
      ? seed.medicines.filter((m) => [m.name.en, m.name.ar, m.genericName, m.manufacturer].some((f) => norm(f).includes(t)))
      : seed.medicines;
    return delay(list, 120);
  },
  async categories() {
    return delay(seed.medicineCategories, 60);
  },
  async get(id) {
    const m = seed.medicines.find((x) => x.id === id);
    if (!m) throw new ApiError(404, 'NOT_FOUND', 'Medicine not found');
    return delay(m, 60);
  },
  /** Branches carrying this medicine, nearest first; out-of-stock branches listed last. */
  async availability(id, origin, facilityId) {
    const now = new Date();
    const rows = db()
      .inventory.filter((i) => i.medicineId === id && (!facilityId || i.facilityId === facilityId))
      .map((i) => {
        const f = db().facilities.find((x) => x.id === i.facilityId);
        return {
          inventoryId: i.id,
          available: Math.max(0, i.quantity - i.reservedQuantity),
          price: i.price,
          updatedAt: i.updatedAt,
          facility: {
            ...f,
            distanceKm: origin ? distanceKm(origin, f.location) : undefined,
            isOpenNow: isFacilityOpen(f, now, db().facilities),
          },
        };
      })
      .sort(
        (a, b) =>
          Number(b.available > 0) - Number(a.available > 0) || (a.facility.distanceKm ?? 0) - (b.facility.distanceKm ?? 0),
      );
    return delay(rows);
  },
  /** Public stock list of one pharmacy branch. */
  async branchStock(facilityId) {
    const rows = db()
      .inventory.filter((i) => i.facilityId === facilityId)
      .map((i) => ({
        medicine: seed.medicines.find((m) => m.id === i.medicineId),
        available: Math.max(0, i.quantity - i.reservedQuantity),
        price: i.price,
        updatedAt: i.updatedAt,
      }))
      .sort((a, b) => Number(b.available > 0) - Number(a.available > 0) || a.medicine.name.en.localeCompare(b.medicine.name.en));
    return delay(rows);
  },
  /** Only reviewed (verified) alternatives are ever returned — business rule 13. */
  async alternatives(id) {
    const ids = db().alternatives.filter((a) => a.medicineId === id && a.verified).map((a) => a.alternativeId);
    return delay(
      seed.medicines.filter((m) => ids.includes(m.id)),
      80,
    );
  },
};
const geo = (o) => (o ? { lat: o.lat, lng: o.lng } : {});
const http = {
  async search(q) {
    return (await apiClient.get('/medicines', { params: { q } })).data.items;
  },
  async categories() {
    return (await apiClient.get('/medicine-categories')).data;
  },
  async get(id) {
    return (await apiClient.get(`/medicines/${id}`)).data;
  },
  async availability(id, origin, facilityId) {
    return (await apiClient.get(`/medicines/${id}/availability`, { params: { ...geo(origin), facilityId } })).data;
  },
  async branchStock(facilityId) {
    return (await apiClient.get(`/pharmacies/${facilityId}/stock`)).data;
  },
  async alternatives(id) {
    return (await apiClient.get(`/medicines/${id}/alternatives`)).data;
  },
};
export const medicineService = USE_MOCKS ? mock : http;
