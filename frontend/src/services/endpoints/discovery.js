import { ApiError } from '@/types';
import { apiClient, USE_MOCKS } from '@/services/api/client';
import { db, seed } from '@/services/mock/store';
import { delay } from '@/services/mock/delay';
import { distanceKm } from '@/utils/geo';
import { computeSlots, isFacilityOpen } from '@/utils/availability';
import { dateKey, startOfDay } from '@/utils/time';
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[ً-ٟ]/g, '');
const matches = (q, ...fields) => !q || fields.some((f) => norm(f).includes(norm(q.trim())));
function decorate(f, origin, now = new Date()) {
  return {
    ...f,
    distanceKm: origin ? distanceKm(origin, f.location) : undefined,
    isOpenNow: isFacilityOpen(f, now, db().facilities),
  };
}
function doctorAppointments(doctorId) {
  return db().appointments.filter((a) => a.doctorId === doctorId);
}
function summarize(d, origin) {
  const today = startOfDay(new Date());
  const appts = doctorAppointments(d.id);
  const facilitiesOf = d.assignments.map((a) => db().facilities.find((f) => f.id === a.facilityId));
  const availableToday = d.assignments.some((a, i) =>
    computeSlots(a, today, facilitiesOf[i], db().facilities, appts).some((s) => s.available),
  );
  return {
    ...d,
    minFee: Math.min(...d.assignments.map((a) => a.consultationFee)),
    nearestDistanceKm: origin ? Math.min(...facilitiesOf.map((f) => distanceKm(origin, f.location))) : undefined,
    availableToday,
  };
}
const mock = {
  async facilities(qy) {
    const list = db().facilities
      .filter((f) => f.verified && f.status !== 'Suspended')
      .filter((f) => !qy.types?.length || qy.types.includes(f.type))
      .filter((f) => matches(qy.q, f.name.en, f.name.ar, f.city.en, f.city.ar, f.address.en, f.address.ar))
      .filter((f) => !qy.emergency || f.hasEmergency)
      .filter((f) => !qy.homeCollection || f.homeCollection)
      .map((f) => decorate(f, qy.origin))
      .filter((f) => !qy.openNow || f.isOpenNow)
      .filter((f) => !qy.radiusKm || f.distanceKm === undefined || f.distanceKm <= qy.radiusKm)
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    return delay(list);
  },
  async facility(id, origin) {
    const f = db().facilities.find((x) => x.id === id);
    if (!f) throw new ApiError(404, 'NOT_FOUND', 'Facility not found');
    return delay({
      ...decorate(f, origin),
      children: db().facilities.filter((c) => c.parentFacilityId === id).map((c) => decorate(c, origin)),
      parent: f.parentFacilityId ? db().facilities.find((p) => p.id === f.parentFacilityId) : undefined,
    });
  },
  async doctors(qy) {
    const specName = (id) => db().specialties.find((s) => s.id === id)?.name;
    let list = db().doctors
      .filter((d) => d.verified)
      .filter((d) => !qy.specialtyId || d.specialtyIds.includes(qy.specialtyId))
      .filter((d) => !qy.gender || d.gender === qy.gender)
      .filter((d) => !qy.facilityId || d.assignments.some((a) => a.facilityId === qy.facilityId))
      .filter((d) =>
        matches(
          qy.q,
          d.name.en,
          d.name.ar,
          d.title.en,
          d.title.ar,
          ...d.specialtyIds.flatMap((s) => [specName(s)?.en ?? '', specName(s)?.ar ?? '']),
        ),
      )
      .map((d) => summarize(d, qy.origin))
      .filter((d) => !qy.maxFee || d.minFee <= qy.maxFee)
      .filter((d) => !qy.availableToday || d.availableToday)
      .filter((d) => !qy.radiusKm || d.nearestDistanceKm === undefined || d.nearestDistanceKm <= qy.radiusKm);
    const sort = qy.sort ?? 'distance';
    list = list.sort((a, b) =>
      sort === 'rating'
        ? b.rating - a.rating
        : sort === 'price'
          ? a.minFee - b.minFee
          : (a.nearestDistanceKm ?? 0) - (b.nearestDistanceKm ?? 0),
    );
    return delay(list);
  },
  async doctor(id, origin) {
    const d = db().doctors.find((x) => x.id === id);
    if (!d) throw new ApiError(404, 'NOT_FOUND', 'Doctor not found');
    return delay(summarize(d, origin));
  },
  async slots(assignmentId, day) {
    const doc = db().doctors.find((d) => d.assignments.some((a) => a.id === assignmentId));
    const a = doc?.assignments.find((x) => x.id === assignmentId);
    if (!doc || !a) throw new ApiError(404, 'NOT_FOUND', 'Assignment not found');
    const f = db().facilities.find((x) => x.id === a.facilityId);
    return delay(computeSlots(a, day, f, db().facilities, doctorAppointments(doc.id)), 150);
  },
  async specialties() {
    return delay(db().specialties, 80);
  },
  async reviews(target) {
    return delay(
      db().reviews.filter((r) => r.status !== 'Hidden').filter((r) => (target.doctorId ? r.doctorId === target.doctorId : r.facilityId === target.facilityId)),
    );
  },
  async labTests(facilityId) {
    const tests = db().labTests
      .filter((t) => t.facilityId === facilityId && t.isActive !== false)
      .map((t) => ({ ...t, test: seed.labTests.find((x) => x.id === t.testId) }));
    return delay({ tests, categories: seed.labTestCategories });
  },
};
const geo = (o) => (o ? { lat: o.lat, lng: o.lng } : {});
const http = {
  async facilities(qy) {
    const { data } = await apiClient.get('/facilities', {
      params: { ...qy, types: qy.types?.join(','), origin: undefined, ...geo(qy.origin) },
    });
    return data.items;
  },
  async facility(id, origin) {
    return (await apiClient.get(`/facilities/${id}`, { params: geo(origin) })).data;
  },
  async doctors(qy) {
    const { data } = await apiClient.get('/doctors', { params: { ...qy, origin: undefined, ...geo(qy.origin) } });
    return data.items;
  },
  async doctor(id, origin) {
    return (await apiClient.get(`/doctors/${id}`, { params: geo(origin) })).data;
  },
  async slots(assignmentId, day) {
    const date = dateKey(day);
    return (await apiClient.get(`/assignments/${assignmentId}/slots`, { params: { date } })).data;
  },
  async specialties() {
    return (await apiClient.get('/specialties')).data;
  },
  async reviews(target) {
    return (await apiClient.get('/reviews', { params: target })).data.items;
  },
  async labTests(facilityId) {
    return (await apiClient.get(`/facilities/${facilityId}/lab-tests`)).data;
  },
};
export const discoveryService = USE_MOCKS ? mock : http;
