import { ApiError } from '@/types';
import { apiClient, USE_MOCKS } from '@/services/api/client';
import { db, nextId, persist, seed } from '@/services/mock/store';
import { currentUser, delay, requireRole } from '@/services/mock/delay';
import { computeSlots } from '@/utils/availability';
import { startOfDay } from '@/utils/time';
import { downloadPrivateFile } from '@/services/api/download';
import { DEFAULT_ORIGIN, distanceKm } from '@/utils/geo';

const mockFiles = new Map();
const RESERVATION_HOLD_HOURS = 24;
const ACTIVE_RES = ['Pending', 'Ready'];
function notify(userId, category, title, body, link) {
  db().notifications.push({
    id: nextId(),
    userId,
    category,
    title,
    body,
    link,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}
/** Release expired reservations back to stock (backend: hosted background job). */
function expireReservations() {
  const now = Date.now();
  for (const r of db().reservations) {
    if (ACTIVE_RES.includes(r.status) && new Date(r.expiresAt).getTime() < now) {
      r.status = 'Expired';
      const inv = db().inventory.find((i) => i.id === r.inventoryId);
      if (inv) inv.reservedQuantity = Math.max(0, inv.reservedQuantity - r.quantity);
    }
  }
}
function findAssignment(assignmentId) {
  for (const d of db().doctors) {
    const a = d.assignments.find((x) => x.id === assignmentId);
    if (a) return { doctor: d, assignment: a, facility: db().facilities.find((f) => f.id === a.facilityId) };
  }
  throw new ApiError(404, 'NOT_FOUND', 'Assignment not found');
}
/** Server-side slot validation: the requested start must be a currently free, computed slot. */
function assertSlotFree(assignmentId, start, ignoreAppointmentId) {
  const { doctor, assignment, facility } = findAssignment(assignmentId);
  const others = db().appointments.filter((a) => a.doctorId === doctor.id && a.id !== ignoreAppointmentId);
  const slots = computeSlots(assignment, startOfDay(new Date(start)), facility, db().facilities, others);
  const slot = slots.find((s) => s.start === start);
  if (!slot || !slot.available) throw new ApiError(409, 'APPOINTMENT_CONFLICT', 'Slot not available');
  return { doctor, assignment, slot };
}
const mock = {
  async appointments() {
    const u = currentUser();
    return delay(
      db()
        .appointments.filter((a) => a.patientId === u.id)
        .sort((a, b) => b.start.localeCompare(a.start)),
    );
  },
  async book(input) {
    const u = currentUser();
    requireRole(u, 'Patient');
    await delay(null, 300);
    const { doctor, assignment, slot } = assertSlotFree(input.assignmentId, input.start);
    const appt = {
      id: nextId(),
      assignmentId: assignment.id,
      doctorId: doctor.id,
      facilityId: assignment.facilityId,
      patientId: u.id,
      patientName: u.fullName,
      start: slot.start,
      end: slot.end,
      status: 'Confirmed',
      fee: assignment.consultationFee,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    };
    db().appointments.push(appt);
    notify(
      u.id,
      'Appointment',
      { en: 'Appointment confirmed', ar: 'تم تأكيد الموعد' },
      { en: `Your appointment with Dr. ${doctor.name.en} is confirmed.`, ar: `تم تأكيد موعدك مع د. ${doctor.name.ar}.` },
      '/patient/appointments',
    );
    persist();
    return structuredClone(appt);
  },
  async cancel(id, reason) {
    const u = currentUser();
    const a = db().appointments.find((x) => x.id === id && x.patientId === u.id);
    if (!a) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    if (a.status !== 'Confirmed') throw new ApiError(422, 'INVALID_STATE', 'Only confirmed appointments can be cancelled');
    a.status = 'Cancelled';
    a.cancelReason = reason;
    notify(
      u.id,
      'Appointment',
      { en: 'Appointment cancelled', ar: 'تم إلغاء الموعد' },
      { en: 'Your appointment was cancelled.', ar: 'تم إلغاء موعدك.' },
      '/patient/appointments',
    );
    persist();
    return delay(a);
  },
  async reschedule(id, start) {
    const u = currentUser();
    const a = db().appointments.find((x) => x.id === id && x.patientId === u.id);
    if (!a) throw new ApiError(404, 'NOT_FOUND', 'Appointment not found');
    if (a.status !== 'Confirmed') throw new ApiError(422, 'INVALID_STATE', 'Only confirmed appointments can be rescheduled');
    await delay(null, 250);
    const { slot } = assertSlotFree(a.assignmentId, start, a.id);
    a.start = slot.start;
    a.end = slot.end;
    notify(
      u.id,
      'Appointment',
      { en: 'Appointment rescheduled', ar: 'تم تغيير موعدك' },
      { en: 'Your appointment time has changed.', ar: 'تم تغيير وقت موعدك.' },
      '/patient/appointments',
    );
    persist();
    return structuredClone(a);
  },
  async reservations() {
    const u = currentUser();
    expireReservations();
    persist();
    return delay(
      db()
        .reservations.filter((r) => r.patientId === u.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  },
  async reserve({ inventoryId, quantity }) {
    const u = currentUser();
    requireRole(u, 'Patient');
    await delay(null, 300);
    expireReservations();
    const inv = db().inventory.find((i) => i.id === inventoryId);
    if (!inv) throw new ApiError(404, 'NOT_FOUND', 'Inventory item not found');
    if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError(400, 'VALIDATION', 'Quantity must be at least 1');
    // Business rule 12: never exceed available (= on hand − reserved).
    const available = inv.quantity - inv.reservedQuantity;
    if (quantity > available) throw new ApiError(409, 'INSUFFICIENT_STOCK', `Only ${available} available`);
    inv.reservedQuantity += quantity;
    const now = new Date();
    const r = {
      id: nextId(),
      inventoryId,
      medicineId: inv.medicineId,
      facilityId: inv.facilityId,
      patientId: u.id,
      quantity,
      unitPrice: inv.price,
      status: 'Pending',
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + RESERVATION_HOLD_HOURS * 3600_000).toISOString(),
    };
    db().reservations.push(r);
    const med = seed.medicines.find((m) => m.id === inv.medicineId);
    notify(
      u.id,
      'Reservation',
      { en: 'Medicine reserved', ar: 'تم حجز الدواء' },
      { en: `${quantity} × ${med.name.en} reserved for 24 hours.`, ar: `تم حجز ${quantity} × ${med.name.ar} لمدة ٢٤ ساعة.` },
      '/patient/reservations',
    );
    persist();
    return structuredClone(r);
  },
  async cancelReservation(id) {
    const u = currentUser();
    const r = db().reservations.find((x) => x.id === id && x.patientId === u.id);
    if (!r) throw new ApiError(404, 'NOT_FOUND', 'Reservation not found');
    if (!ACTIVE_RES.includes(r.status)) throw new ApiError(422, 'INVALID_STATE', 'Reservation is not active');
    r.status = 'Cancelled';
    const inv = db().inventory.find((i) => i.id === r.inventoryId);
    if (inv) inv.reservedQuantity = Math.max(0, inv.reservedQuantity - r.quantity);
    persist();
    return delay(r);
  },
  async favorites() {
    const u = currentUser();
    return delay(
      db().favorites.filter((f) => f.userId === u.id),
      80,
    );
  },
  async toggleFavorite(target) {
    const u = currentUser();
    const list = db().favorites;
    const idx = list.findIndex((f) => f.userId === u.id && f.doctorId === target.doctorId && f.facilityId === target.facilityId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push({ id: nextId(), userId: u.id, ...target });
    persist();
    return delay(idx < 0, 80);
  },
  async notifications() {
    const u = currentUser();
    return delay(
      db()
        .notifications.filter((n) => n.userId === u.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      80,
    );
  },
  async markRead(id) {
    const u = currentUser();
    const n = db().notifications.find((x) => x.id === id && x.userId === u.id);
    if (n) n.isRead = true;
    persist();
    return delay(undefined, 40);
  },
  async markAllRead() {
    const u = currentUser();
    db()
      .notifications.filter((n) => n.userId === u.id)
      .forEach((n) => (n.isRead = true));
    persist();
    return delay(undefined, 60);
  },
  // ── prescriptions, lab orders, home collection, reviews
  async prescriptions() {
    const u = currentUser();
    return delay(
      db().prescriptions
        .filter((p) => p.patientId === u.id)
        .map((p) => ({ ...p, doctor: db().doctors.find((d) => d.id === p.doctorId), items: p.items.map((i) => ({ ...i, medicine: seed.medicines.find((m) => m.id === i.medicineId) })) }))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)),
      100,
    );
  },
  // patient-uploaded prescriptions (mock keeps the file in memory for this tab only)
  async prescriptionUploads() {
    const u = currentUser();
    return delay((db().patientDocuments ?? []).filter((d) => d.patientId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), 80);
  },
  async uploadPrescription({ file, note }) {
    const u = currentUser();
    requireRole(u, 'Patient');
    if (!file || file.size > 5 * 1024 * 1024 || !['application/pdf', 'image/jpeg', 'image/png'].includes(file.type))
      throw new ApiError(400, 'VALIDATION_ERROR', 'Only PDF, JPG or PNG up to 5 MB');
    db().patientDocuments ??= [];
    const d = { id: nextId(), patientId: u.id, kind: 'Prescription', fileName: file.name, note: note || undefined, createdAt: new Date().toISOString() };
    db().patientDocuments.push(d);
    mockFiles.set(d.id, file);
    persist();
    return delay(d, 200);
  },
  async downloadPrescriptionUpload(d) {
    const blob = mockFiles.get(d.id);
    if (!blob) throw new ApiError(404, 'NOT_FOUND', 'File not available in demo mode after reload');
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = d.fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 30_000);
  },
  async deletePrescriptionUpload(id) {
    const u = currentUser();
    db().patientDocuments = (db().patientDocuments ?? []).filter((d) => !(d.id === id && d.patientId === u.id));
    mockFiles.delete(id);
    persist();
    return delay(undefined, 100);
  },
  async labOrders() {
    const u = currentUser();
    return delay(
      db().labOrders
        .filter((o) => o.patientId === u.id)
        .map((o) => ({ ...o, facility: db().facilities.find((f) => f.id === o.facilityId), tests: o.items.map((i) => seed.labTests.find((x) => x.id === i.testId)) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      100,
    );
  },
  /** Request tests at a lab branch, optionally with home sample collection. */
  async requestLabTests({ facilityId, testIds, homeCollection, scheduledAt, address }) {
    const u = currentUser();
    requireRole(u, 'Patient');
    await delay(null, 250);
    if (!testIds.length) throw new ApiError(400, 'VALIDATION', 'Choose at least one test');
    const offered = db().labTests.filter((t) => t.facilityId === facilityId && t.isActive !== false);
    const items = testIds.map((id) => {
      const row = offered.find((t) => t.testId === id);
      if (!row) throw new ApiError(422, 'NOT_OFFERED', 'Test not offered at this branch');
      if (homeCollection && !row.homeCollection) throw new ApiError(422, 'NO_HOME_COLLECTION', 'Home collection unavailable for this test');
      return { testId: id, price: row.price };
    });
    if (new Date(scheduledAt) <= new Date()) throw new ApiError(400, 'VALIDATION', 'Choose a future time');
    if (homeCollection && !address?.trim()) throw new ApiError(400, 'VALIDATION', 'Address required');
    const o = {
      id: nextId(), facilityId, patientId: u.id, patientName: u.fullName, status: 'Requested', isHomeCollection: Boolean(homeCollection),
      address: homeCollection ? { en: address.trim(), ar: address.trim() } : undefined, scheduledAt, createdAt: new Date().toISOString(), items,
    };
    db().labOrders.push(o);
    notify(u.id, homeCollection ? 'HomeService' : 'LabResult', { en: 'Lab request received', ar: 'تم استلام طلب التحاليل' },
      { en: 'The lab will confirm your appointment.', ar: 'سيؤكد المعمل موعدك.' }, homeCollection ? '/patient/home-services' : '/patient/lab-results');
    persist();
    return structuredClone(o);
  },
  async cancelLabOrder(id) {
    const u = currentUser();
    const o = db().labOrders.find((x) => x.id === id && x.patientId === u.id);
    if (!o) throw new ApiError(404, 'NOT_FOUND', 'Order not found');
    if (o.status !== 'Requested') throw new ApiError(422, 'INVALID_STATE', 'Only new requests can be cancelled');
    o.status = 'Cancelled';
    persist();
    return delay(o, 100);
  },
  /** Reviews are only allowed for the patient's own completed visits, once per visit. */
  async submitReview({ appointmentId, rating, comment }) {
    const u = currentUser();
    requireRole(u, 'Patient');
    const a = db().appointments.find((x) => x.id === appointmentId && x.patientId === u.id);
    if (!a || a.status !== 'Completed') throw new ApiError(422, 'NOT_ELIGIBLE', 'Only completed visits can be reviewed');
    if (db().reviews.some((r) => r.appointmentId === appointmentId)) throw new ApiError(409, 'ALREADY_REVIEWED', 'Already reviewed');
    if (!(rating >= 1 && rating <= 5)) throw new ApiError(400, 'VALIDATION', 'Rating 1–5');
    const name = u.fullName;
    const short = { en: `${name.en.split(' ')[0]} ${(name.en.split(' ')[1] ?? '').charAt(0)}.`, ar: `${name.ar.split(' ')[0]} ${(name.ar.split(' ')[1] ?? '').charAt(0)}.` };
    db().reviews.unshift({ id: nextId(), appointmentId, doctorId: a.doctorId, patientName: short, rating, comment: comment.trim(), createdAt: new Date().toISOString(), status: 'Published', reported: false });
    const d = db().doctors.find((x) => x.id === a.doctorId);
    if (d) {
      d.rating = Math.round(((d.rating * d.reviewCount + rating) / (d.reviewCount + 1)) * 10) / 10;
      d.reviewCount += 1;
    }
    persist();
    return delay(true, 200);
  },
  // ── whole prescription at one pharmacy (mock twin of /prescriptions/:id/pharmacies + /reserve)
  async pharmaciesForPrescription(rxId, origin) {
    const u = currentUser();
    const p = db().prescriptions.find((x) => x.id === rxId && x.patientId === u.id);
    if (!p) throw new ApiError(404, 'NOT_FOUND', 'Prescription not found');
    const medIds = [...new Set(p.items.map((i) => i.medicineId))];
    const o = origin ?? DEFAULT_ORIGIN;
    const items = db().facilities
      .filter((f) => f.type === 'Pharmacy' && f.status !== 'Suspended')
      .map((f) => {
        const available = db().inventory
          .filter((s) => s.facilityId === f.id && medIds.includes(s.medicineId) && s.quantity - s.reservedQuantity >= 1)
          .map((s) => ({ medicineId: s.medicineId, inventoryId: s.id, price: s.price }));
        return {
          facility: f,
          distanceKm: Math.round(distanceKm(o, f.location) * 10) / 10,
          isOpenNow: true,
          available,
          missing: medIds.filter((m) => !available.some((a) => a.medicineId === m)),
          total: available.reduce((s, a) => s + a.price, 0),
        };
      })
      .filter((r) => r.available.length)
      .sort((a, b) => b.available.length - a.available.length || a.distanceKm - b.distanceKm)
      .slice(0, 10);
    return delay({ medicineIds: medIds, items }, 150);
  },
  async reservePrescription(rxId, facilityId) {
    const { items, medicineIds } = await mock.pharmaciesForPrescription(rxId);
    const row = items.find((r) => r.facility.id === facilityId);
    if (!row) throw new ApiError(409, 'INSUFFICIENT_STOCK', 'Not available here');
    const reserved = [];
    for (const a of row.available) reserved.push(await mock.reserve({ inventoryId: a.inventoryId, quantity: 1 }));
    return { reserved, missing: medicineIds.filter((m) => !row.available.some((a) => a.medicineId === m)) };
  },
  // ── reviews of pharmacies / labs / hospitals (after using them, once)
  async submitFacilityReview({ facilityId, rating, comment }) {
    const u = currentUser();
    requireRole(u, 'Patient');
    const f = db().facilities.find((x) => x.id === facilityId);
    if (!f) throw new ApiError(404, 'NOT_FOUND', 'Facility not found');
    const used =
      f.type === 'Pharmacy'
        ? db().reservations.some((r) => r.patientId === u.id && r.facilityId === f.id && r.status === 'Collected')
        : f.type === 'Laboratory'
          ? db().labOrders.some((o) => o.patientId === u.id && o.facilityId === f.id && o.status === 'Ready')
          : db().appointments.some((a) => a.patientId === u.id && a.facilityId === f.id && a.status === 'Completed');
    if (!used) throw new ApiError(422, 'NOT_ELIGIBLE', 'Use the service first');
    if (db().reviews.some((r) => r.facilityId === f.id && r.patientId === u.id)) throw new ApiError(409, 'ALREADY_REVIEWED', 'Already reviewed');
    const name = u.fullName;
    const short = { en: `${name.en.split(' ')[0]} ${(name.en.split(' ')[1] ?? '').charAt(0)}.`, ar: `${name.ar.split(' ')[0]} ${(name.ar.split(' ')[1] ?? '').charAt(0)}.` };
    db().reviews.unshift({ id: nextId(), facilityId: f.id, patientId: u.id, patientName: short, rating, comment: comment.trim(), createdAt: new Date().toISOString(), status: 'Published', reported: false });
    f.rating = Math.round((((f.rating ?? 0) * (f.reviewCount ?? 0) + rating) / ((f.reviewCount ?? 0) + 1)) * 10) / 10;
    f.reviewCount = (f.reviewCount ?? 0) + 1;
    persist();
    return delay(true, 200);
  },
  async reviewedFacilityIds() {
    const u = currentUser();
    return delay(db().reviews.filter((r) => r.patientId === u.id && r.facilityId).map((r) => r.facilityId), 60);
  },
  async reviewedAppointmentIds() {
    const u = currentUser();
    const mine = db().appointments.filter((a) => a.patientId === u.id).map((a) => a.id);
    return delay(db().reviews.filter((r) => mine.includes(r.appointmentId)).map((r) => r.appointmentId), 60);
  },
  async reportReview(id) {
    currentUser();
    const r = db().reviews.find((x) => x.id === id);
    if (r) r.reported = true;
    persist();
    return delay(true, 80);
  },
};
const http = {
  async appointments() {
    return (await apiClient.get('/appointments')).data.items;
  },
  async book(i) {
    return (await apiClient.post('/appointments', i)).data;
  },
  async cancel(id, reason) {
    return (await apiClient.post(`/appointments/${id}/cancel`, { reason })).data;
  },
  async reschedule(id, start) {
    return (await apiClient.post(`/appointments/${id}/reschedule`, { start })).data;
  },
  async reservations() {
    return (await apiClient.get('/reservations')).data.items;
  },
  async reserve(i) {
    return (await apiClient.post('/reservations', i)).data;
  },
  async pharmaciesForPrescription(rxId, origin) {
    return (await apiClient.get(`/prescriptions/${rxId}/pharmacies`, { params: origin ? { lat: origin.lat, lng: origin.lng } : {} })).data;
  },
  async reservePrescription(rxId, facilityId) {
    return (await apiClient.post(`/prescriptions/${rxId}/reserve`, { facilityId })).data;
  },
  async submitFacilityReview(i) {
    return (await apiClient.post('/reviews/facility', i)).data;
  },
  async reviewedFacilityIds() {
    return (await apiClient.get('/reviews/mine/facility-ids')).data;
  },
  async cancelReservation(id) {
    return (await apiClient.post(`/reservations/${id}/cancel`)).data;
  },
  async favorites() {
    return (await apiClient.get('/favorites')).data;
  },
  async toggleFavorite(t) {
    return (await apiClient.post('/favorites/toggle', t)).data.isFavorite;
  },
  async notifications() {
    return (await apiClient.get('/notifications')).data.items;
  },
  async markRead(id) {
    await apiClient.post(`/notifications/${id}/read`);
  },
  async markAllRead() {
    await apiClient.post('/notifications/read-all');
  },
  async prescriptions() { return (await apiClient.get('/prescriptions')).data.items; },
  async labOrders() { return (await apiClient.get('/lab-orders')).data.items; },
  async prescriptionUploads() { return (await apiClient.get('/prescriptions/uploads')).data.items; },
  async uploadPrescription({ file, note }) {
    const form = new FormData();
    form.append('file', file);
    if (note) form.append('note', note);
    return (await apiClient.post('/prescriptions/uploads', form)).data;
  },
  downloadPrescriptionUpload: (d) => downloadPrivateFile(`/prescriptions/uploads/${d.id}/file`, d.fileName),
  async deletePrescriptionUpload(id) { await apiClient.delete(`/prescriptions/uploads/${id}`); },
  async requestLabTests(i) { return (await apiClient.post('/lab-orders', i)).data; },
  async cancelLabOrder(id) { return (await apiClient.post(`/lab-orders/${id}/cancel`)).data; },
  async submitReview(i) { return (await apiClient.post('/reviews', i)).data; },
  async reviewedAppointmentIds() { return (await apiClient.get('/reviews/mine/appointment-ids')).data; },
  async reportReview(id) { return (await apiClient.post(`/reviews/${id}/report`)).data; },
};
export const patientService = USE_MOCKS ? mock : http;
