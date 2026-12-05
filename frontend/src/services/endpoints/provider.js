/**
 * Provider & admin operations (Doctor, Pharmacist, LabManager, FacilityManager, Admin).
 * Every mock method checks the role AND resource ownership, mirroring backend authorization.
 * HTTP versions follow docs/API_DESIGN.md.
 */
import { ApiError } from '@/types';
import { apiClient, USE_MOCKS } from '@/services/api/client';
import { db, nextId, persist, seed } from '@/services/mock/store';
import { currentUser, delay, requireRole } from '@/services/mock/delay';
import { dateKey, toMinutes } from '@/utils/time';
import { downloadPrivateFile } from '@/services/api/download';

// ───────────────────────── helpers
const L = (en, ar) => ({ en, ar });
const now = () => new Date().toISOString();
function notify(userId, category, title, body, link) {
  if (!db().users.some((u) => u.id === userId)) return; // demo walk-in patients have no account
  db().notifications.push({ id: nextId(), userId, category, title, body, link, isRead: false, createdAt: now() });
}
function audit(action, entity) {
  db().auditLogs.unshift({ id: nextId(), userId: currentUser().id, action, entity, createdAt: now() });
}
const notFound = (what) => new ApiError(404, 'NOT_FOUND', `${what} not found`);
const forbidden = () => new ApiError(403, 'FORBIDDEN', 'Forbidden');
const invalid = (msg) => new ApiError(422, 'INVALID', msg);
const medicine = (id) => seed.medicines.find((m) => m.id === id);
const facilityById = (id) => db().facilities.find((f) => f.id === id);
const userName = (id) => db().users.find((u) => u.id === id)?.fullName;

/** Facilities of the signed-in provider's organizations, optionally of one type. */
function ownFacilities(type) {
  const u = currentUser();
  const orgs = u.organizationIds ?? [];
  return db().facilities.filter((f) => orgs.includes(f.organizationId) && (!type || f.type === type));
}
function assertOwnFacility(id, type) {
  if (!ownFacilities(type).some((f) => f.id === id)) throw forbidden();
}

/** Mock twin of POST /manage/facilities. */
function createBranchMock(role, allowed, body) {
  const u = currentUser();
  requireRole(u, role);
  const type = body.type ?? allowed[0];
  if (!allowed.includes(type)) throw forbidden();
  const organizationId = (u.organizationIds ?? [])[0];
  if (!organizationId) throw forbidden();
  const f = {
    id: nextId(),
    organizationId,
    type,
    name: body.name,
    address: body.address,
    city: body.city,
    phone: body.phone,
    location: { lat: body.lat, lng: body.lng },
    is24Hours: Boolean(body.is24Hours),
    followsParentHours: false,
    hasEmergency: type === 'Hospital' && Boolean(body.hasEmergency),
    homeCollection: type === 'Laboratory' && Boolean(body.homeCollection),
    rating: 0,
    reviewCount: 0,
    verified: true,
    status: 'Active',
    hours: body.is24Hours ? [] : [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, open: '09:00', close: '22:00' })),
    departments: [],
  };
  db().facilities.push(f);
  audit('FacilityCreated', `${f.name.en} (#${f.id})`);
  persist();
  return delay(f, 150);
}

// ───────────────────────── doctor
function myDoctor() {
  const u = currentUser();
  requireRole(u, 'Doctor');
  const d = db().doctors.find((x) => x.id === u.doctorId);
  if (!d) throw notFound('Doctor profile');
  return d;
}
const APPT_FLOW = {
  Confirmed: ['CheckedIn', 'NoShow', 'Cancelled'],
  CheckedIn: ['InProgress', 'NoShow'],
  InProgress: ['Completed'],
};
const APPT_MSG = {
  CheckedIn: L('You are checked in. Please wait to be called.', 'تم تسجيل حضورك. انتظر حتى يتم النداء عليك.'),
  InProgress: L('The doctor is ready for you now.', 'الطبيب جاهز لاستقبالك الآن.'),
  Completed: L('Your visit is complete. You can now rate it.', 'اكتملت زيارتك. يمكنك تقييمها الآن.'),
  NoShow: L('Your appointment was marked as missed.', 'تم تسجيل موعدك كغياب.'),
  Cancelled: L('Your appointment was cancelled by the clinic.', 'تم إلغاء موعدك من العيادة.'),
};
function setApptStatus(a, status) {
  if (!(APPT_FLOW[a.status] ?? []).includes(status)) throw invalid(`Cannot move from ${a.status} to ${status}`);
  a.status = status;
  notify(a.patientId, 'Appointment', L('Appointment update', 'تحديث على موعدك'), APPT_MSG[status], '/patient/appointments');
}
function validateSchedules(doctor, assignmentId, schedules) {
  for (const s of schedules) if (toMinutes(s.end) <= toMinutes(s.start)) throw invalid('End time must be after start time');
  const others = doctor.assignments.filter((a) => a.id !== assignmentId).flatMap((a) => a.schedules);
  const all = [...schedules, ...others];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (a.dayOfWeek === b.dayOfWeek && toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end))
        throw new ApiError(409, 'SCHEDULE_OVERLAP', 'Schedules overlap');
    }
}

const doctorMock = {
  async me() {
    const d = myDoctor();
    return delay({ ...d, workplaces: d.assignments.map((a) => ({ ...a, facility: facilityById(a.facilityId) })) }, 80);
  },
  /** Mock twin of GET /doctor/patients/:id — only patients who booked with this doctor. */
  async patientRecord(patientId) {
    const d = myDoctor();
    const appts = db().appointments.filter((a) => a.doctorId === d.id && a.patientId === patientId && a.status !== 'Cancelled');
    if (!appts.length) throw notFound('Patient');
    const u = db().users.find((x) => x.id === patientId);
    audit('PatientRecordViewed', `Patient ${patientId}`);
    persist();
    return delay({
      patient: { id: patientId, name: u?.fullName ?? appts[0].patientName, phone: u?.phone },
      appointments: [...appts].sort((a, b) => b.start.localeCompare(a.start)),
      prescriptions: db().prescriptions
        .filter((p) => p.patientId === patientId)
        .map((p) => ({ ...p, doctor: db().doctors.find((x) => x.id === p.doctorId), items: p.items.map((i) => ({ ...i, medicine: medicine(i.medicineId) })) })),
      labOrders: db().labOrders
        .filter((o) => o.patientId === patientId && o.status !== 'Cancelled')
        .map((o) => ({ ...o, facility: facilityById(o.facilityId), tests: o.items.map((i) => seed.labTests.find((x) => x.id === i.testId)) })),
      documents: (db().patientDocuments ?? []).filter((x) => x.patientId === patientId),
    }, 150);
  },
  async downloadPatientFile() {
    throw invalid('Files can be opened when the app runs with the API');
  },
  async createClinic(body) {
    const d = myDoctor();
    const u = currentUser();
    if (!(u.organizationIds ?? []).length) {
      const orgId = nextId();
      u.organizationIds = [orgId];
    }
    const f = await createBranchMock('Doctor', ['Clinic'], { ...body, type: 'Clinic' });
    const a = { id: nextId(), doctorId: d.id, facilityId: f.id, consultationFee: body.consultationFee, slotMinutes: 20, schedules: [], overrides: [] };
    d.assignments.push(a);
    persist();
    return delay({ facility: f, assignmentId: a.id }, 150);
  },
  async updateProfile(p) {
    const d = myDoctor();
    if (!p.specialtyIds?.length) throw invalid('Choose at least one specialty');
    Object.assign(d, {
      title: p.title,
      bio: p.bio?.en || p.bio?.ar ? p.bio : undefined,
      gender: p.gender,
      yearsOfExperience: p.yearsOfExperience,
      specialtyIds: [...new Set(p.specialtyIds)],
      qualifications: p.qualifications,
    });
    persist();
    return delay(d, 200);
  },
  async setStatus(status) {
    const d = myDoctor();
    d.status = status;
    d.statusUpdatedAt = now();
    persist();
    return delay(d, 80);
  },
  async appointments() {
    const d = myDoctor();
    return delay(db().appointments.filter((a) => a.doctorId === d.id).sort((a, b) => a.start.localeCompare(b.start)), 100);
  },
  async setAppointmentStatus(id, status) {
    const d = myDoctor();
    const a = db().appointments.find((x) => x.id === id && x.doctorId === d.id);
    if (!a) throw notFound('Appointment');
    setApptStatus(a, status);
    persist();
    return delay(a, 120);
  },
  /** Finish the patient in the room (if any) and call the next checked-in patient of that day/workplace. */
  async callNext(assignmentId, day) {
    const d = myDoctor();
    const list = db().appointments
      .filter((a) => a.doctorId === d.id && a.assignmentId === assignmentId && dateKey(new Date(a.start)) === day)
      .sort((a, b) => a.start.localeCompare(b.start));
    list.filter((a) => a.status === 'InProgress').forEach((a) => setApptStatus(a, 'Completed'));
    const next = list.find((a) => a.status === 'CheckedIn');
    if (next) setApptStatus(next, 'InProgress');
    persist();
    return delay(next ?? null, 150);
  },
  async updateAssignment(id, { consultationFee, slotMinutes, schedules }) {
    const d = myDoctor();
    const a = d.assignments.find((x) => x.id === id);
    if (!a) throw notFound('Workplace');
    if (!(consultationFee > 0)) throw invalid('Fee must be positive');
    if (![10, 15, 20, 30, 45, 60].includes(slotMinutes)) throw invalid('Invalid slot length');
    validateSchedules(d, id, schedules);
    Object.assign(a, { consultationFee, slotMinutes, schedules });
    persist();
    return delay(a, 150);
  },
  async addOverride(assignmentId, o) {
    const d = myDoctor();
    const a = d.assignments.find((x) => x.id === assignmentId);
    if (!a) throw notFound('Workplace');
    if (o.start && o.end && toMinutes(o.end) <= toMinutes(o.start)) throw invalid('End time must be after start time');
    a.overrides = [...a.overrides.filter((x) => x.date !== o.date), o];
    persist();
    return delay(a, 120);
  },
  async removeOverride(assignmentId, date) {
    const d = myDoctor();
    const a = d.assignments.find((x) => x.id === assignmentId);
    if (!a) throw notFound('Workplace');
    a.overrides = a.overrides.filter((x) => x.date !== date);
    persist();
    return delay(a, 100);
  },
  async prescriptions() {
    const d = myDoctor();
    return delay(db().prescriptions.filter((p) => p.doctorId === d.id).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)), 100);
  },
  async createPrescription({ appointmentId, items, notes }) {
    const d = myDoctor();
    const a = db().appointments.find((x) => x.id === appointmentId && x.doctorId === d.id);
    if (!a) throw forbidden(); // only for this doctor's own patients
    if (!['InProgress', 'Completed'].includes(a.status)) throw invalid('Prescriptions can be written during or after the visit');
    if (!items.length) throw invalid('Add at least one item');
    const p = {
      id: nextId(), appointmentId, doctorId: d.id, patientId: a.patientId, patientName: a.patientName,
      status: 'Active', issuedAt: now(), notes: notes ? L(notes, notes) : undefined, items,
    };
    db().prescriptions.push(p);
    notify(a.patientId, 'Account', L('New prescription', 'روشتة جديدة'), L(`Dr. ${d.name.en} issued a prescription for you.`, `أصدر لك د. ${d.name.ar} روشتة جديدة.`), '/patient/prescriptions');
    persist();
    return delay(p, 150);
  },
  async reviews() {
    const d = myDoctor();
    return delay(db().reviews.filter((r) => r.doctorId === d.id && r.status !== 'Hidden'), 80);
  },
};

// ───────────────────────── pharmacist
const RES_FLOW = { Pending: ['Ready', 'Cancelled'], Ready: ['Collected', 'Cancelled'] };
const RES_MSG = {
  Ready: L('Your medicine is ready for pickup.', 'دواؤك جاهز للاستلام.'),
  Collected: L('Reservation collected. Thank you!', 'تم استلام الحجز. شكراً لك!'),
  Cancelled: L('Your reservation was cancelled by the pharmacy.', 'تم إلغاء حجزك من الصيدلية.'),
};
const pharmacyMock = {
  createBranch: (body) => createBranchMock('Pharmacist', ['Pharmacy'], body),
  async branches() {
    requireRole(currentUser(), 'Pharmacist');
    return delay(ownFacilities('Pharmacy'), 80);
  },
  async inventory(facilityId) {
    requireRole(currentUser(), 'Pharmacist');
    assertOwnFacility(facilityId, 'Pharmacy');
    return delay(db().inventory.filter((i) => i.facilityId === facilityId).map((i) => ({ ...i, medicine: medicine(i.medicineId) })), 100);
  },
  async updateInventory(id, { quantity, price }) {
    requireRole(currentUser(), 'Pharmacist');
    const inv = db().inventory.find((i) => i.id === id);
    if (!inv) throw notFound('Item');
    assertOwnFacility(inv.facilityId, 'Pharmacy');
    if (!Number.isInteger(quantity) || quantity < inv.reservedQuantity) throw invalid(`Quantity cannot be below reserved (${inv.reservedQuantity})`);
    if (!(price > 0)) throw invalid('Price must be positive');
    Object.assign(inv, { quantity, price, updatedAt: now() });
    persist();
    return delay(inv, 120);
  },
  async addInventory(facilityId, { medicineId, quantity, price }) {
    requireRole(currentUser(), 'Pharmacist');
    assertOwnFacility(facilityId, 'Pharmacy');
    if (db().inventory.some((i) => i.facilityId === facilityId && i.medicineId === medicineId)) throw new ApiError(409, 'DUPLICATE', 'Already listed');
    if (!Number.isInteger(quantity) || quantity < 0 || !(price > 0)) throw invalid('Invalid quantity or price');
    const row = { id: nextId(), facilityId, medicineId, quantity, reservedQuantity: 0, price, updatedAt: now() };
    db().inventory.push(row);
    persist();
    return delay(row, 120);
  },
  async reservations() {
    requireRole(currentUser(), 'Pharmacist');
    const ids = ownFacilities('Pharmacy').map((f) => f.id);
    return delay(
      db().reservations
        .filter((r) => ids.includes(r.facilityId))
        .map((r) => ({ ...r, medicine: medicine(r.medicineId), patientName: userName(r.patientId) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      100,
    );
  },
  async setReservationStatus(id, status) {
    requireRole(currentUser(), 'Pharmacist');
    const r = db().reservations.find((x) => x.id === id);
    if (!r) throw notFound('Reservation');
    assertOwnFacility(r.facilityId, 'Pharmacy');
    if (!(RES_FLOW[r.status] ?? []).includes(status)) throw invalid(`Cannot move from ${r.status} to ${status}`);
    const inv = db().inventory.find((i) => i.id === r.inventoryId);
    if (inv && (status === 'Collected' || status === 'Cancelled')) {
      inv.reservedQuantity = Math.max(0, inv.reservedQuantity - r.quantity);
      if (status === 'Collected') inv.quantity = Math.max(0, inv.quantity - r.quantity);
      inv.updatedAt = now();
    }
    r.status = status;
    notify(r.patientId, 'Reservation', L('Reservation update', 'تحديث على حجزك'), RES_MSG[status], '/patient/reservations');
    persist();
    return delay(r, 120);
  },
  async alternatives() {
    requireRole(currentUser(), 'Pharmacist');
    const seen = new Set();
    const pairs = [];
    for (const a of db().alternatives) {
      const k = [a.medicineId, a.alternativeId].sort().join('-');
      if (seen.has(k)) continue;
      seen.add(k);
      pairs.push({ ...a, medicine: medicine(a.medicineId), alternative: medicine(a.alternativeId) });
    }
    return delay(pairs, 80);
  },
  /** A pharmacist records a reviewed alternative: same active ingredient, strength and form only. */
  async addAlternative(medicineId, alternativeId) {
    requireRole(currentUser(), 'Pharmacist');
    const a = medicine(medicineId), b = medicine(alternativeId);
    if (!a || !b || a.id === b.id) throw invalid('Choose two different medicines');
    if (a.genericName !== b.genericName || a.strength !== b.strength) throw new ApiError(422, 'NOT_EQUIVALENT', 'Different active ingredient or strength');
    if (db().alternatives.some((x) => x.medicineId === a.id && x.alternativeId === b.id)) throw new ApiError(409, 'DUPLICATE', 'Already exists');
    const by = currentUser().id;
    db().alternatives.push({ medicineId: a.id, alternativeId: b.id, verified: true, verifiedBy: by }, { medicineId: b.id, alternativeId: a.id, verified: true, verifiedBy: by });
    persist();
    return delay(true, 120);
  },
  async setAlternativeVerified(medicineId, alternativeId, verified) {
    requireRole(currentUser(), 'Pharmacist');
    db().alternatives.filter((x) => (x.medicineId === medicineId && x.alternativeId === alternativeId) || (x.medicineId === alternativeId && x.alternativeId === medicineId)).forEach((x) => (x.verified = verified));
    persist();
    return delay(true, 80);
  },
};

// ───────────────────────── lab manager
const LAB_FLOW = { Requested: ['SampleCollected', 'Cancelled'], SampleCollected: ['Processing'], Processing: ['Ready'] };
const labMock = {
  createBranch: (body) => createBranchMock('LabManager', ['Laboratory'], body),
  async branches() {
    requireRole(currentUser(), 'LabManager');
    return delay(ownFacilities('Laboratory'), 80);
  },
  async tests(facilityId) {
    requireRole(currentUser(), 'LabManager');
    assertOwnFacility(facilityId, 'Laboratory');
    const offered = db().labTests.filter((t) => t.facilityId === facilityId);
    return delay(
      seed.labTests.map((test) => {
        const row = offered.find((o) => o.testId === test.id);
        return { test, offered: Boolean(row) && row.isActive !== false, price: row?.price ?? 0, turnaroundHours: row?.turnaroundHours ?? 24, homeCollection: row?.homeCollection ?? false };
      }),
      100,
    );
  },
  async saveTest(facilityId, testId, { offered, price, turnaroundHours, homeCollection }) {
    requireRole(currentUser(), 'LabManager');
    assertOwnFacility(facilityId, 'Laboratory');
    if (offered && (!(price > 0) || !(turnaroundHours > 0))) throw invalid('Price and turnaround must be positive');
    let row = db().labTests.find((t) => t.facilityId === facilityId && t.testId === testId);
    if (!row) {
      row = { facilityId, testId, price, turnaroundHours, homeCollection, isActive: offered };
      db().labTests.push(row);
    } else Object.assign(row, { price, turnaroundHours, homeCollection, isActive: offered });
    persist();
    return delay(row, 120);
  },
  async orders() {
    requireRole(currentUser(), 'LabManager');
    const ids = ownFacilities('Laboratory').map((f) => f.id);
    return delay(
      db().labOrders
        .filter((o) => ids.includes(o.facilityId))
        .map((o) => ({ ...o, tests: o.items.map((i) => seed.labTests.find((x) => x.id === i.testId)) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      100,
    );
  },
  async setOrderStatus(id, status) {
    requireRole(currentUser(), 'LabManager');
    const o = db().labOrders.find((x) => x.id === id);
    if (!o) throw notFound('Order');
    assertOwnFacility(o.facilityId, 'Laboratory');
    if (!(LAB_FLOW[o.status] ?? []).includes(status) || status === 'Ready') throw invalid(`Cannot move from ${o.status} to ${status}`);
    o.status = status;
    notify(o.patientId, 'LabResult', L('Lab order update', 'تحديث على طلب التحاليل'), status === 'Cancelled' ? L('Your lab order was cancelled.', 'تم إلغاء طلب التحاليل.') : L('Your sample status was updated.', 'تم تحديث حالة العينة.'), '/patient/lab-results');
    persist();
    return delay(o, 120);
  },
  /** Releases the result (file metadata + summary). Real files go to secure storage via the API. */
  async uploadResult(id, { file, summary }) {
    const fileName = file?.name;
    requireRole(currentUser(), 'LabManager');
    const o = db().labOrders.find((x) => x.id === id);
    if (!o) throw notFound('Order');
    assertOwnFacility(o.facilityId, 'Laboratory');
    if (o.status !== 'Processing') throw invalid('Result can be released after processing');
    if (!fileName) throw invalid('Attach the result file');
    o.status = 'Ready';
    o.result = { fileName, summary: L(summary, summary), releasedAt: now() };
    notify(o.patientId, 'LabResult', L('Lab results ready', 'نتائج التحاليل جاهزة'), L('Your results are available in Hakeem.', 'نتائجك متاحة الآن على حكيم.'), '/patient/lab-results');
    persist();
    return delay(o, 150);
  },
};

// ───────────────────────── facility manager
const facilityMock = {
  createBranch: (body) => createBranchMock('FacilityManager', ['Hospital', 'Clinic'], body),
  async facilities() {
    requireRole(currentUser(), 'FacilityManager');
    return delay(ownFacilities(), 80);
  },
  async updateFacility(id, patch) {
    requireRole(currentUser(), 'FacilityManager');
    assertOwnFacility(id);
    const f = facilityById(id);
    const { name, address, phone, description } = patch;
    if (!name?.ar?.trim() || !name?.en?.trim() || !phone?.trim()) throw invalid('Name and phone are required');
    Object.assign(f, { name, address, phone, description });
    persist();
    return delay(f, 120);
  },
  async updateHours(id, { is24Hours, hours }) {
    requireRole(currentUser(), 'FacilityManager');
    assertOwnFacility(id);
    for (const h of hours) if (!h.isClosed && h.open === h.close) throw invalid('Opening and closing times must differ');
    Object.assign(facilityById(id), { is24Hours, hours });
    persist();
    return delay(true, 120);
  },
  async addDepartment(id, name) {
    requireRole(currentUser(), 'FacilityManager');
    assertOwnFacility(id);
    const f = facilityById(id);
    if (!name.en.trim() || !name.ar.trim()) throw invalid('Name required');
    if (f.departments.some((d) => d.name.en.toLowerCase() === name.en.trim().toLowerCase())) throw new ApiError(409, 'DUPLICATE', 'Exists');
    f.departments.push({ id: nextId(), name: L(name.en.trim(), name.ar.trim()) });
    persist();
    return delay(f, 100);
  },
  async removeDepartment(id, departmentId) {
    requireRole(currentUser(), 'FacilityManager');
    assertOwnFacility(id);
    const f = facilityById(id);
    f.departments = f.departments.filter((d) => d.id !== departmentId);
    persist();
    return delay(f, 100);
  },
  async doctors() {
    requireRole(currentUser(), 'FacilityManager');
    const ids = ownFacilities().map((f) => f.id);
    const rows = [];
    for (const d of db().doctors) for (const a of d.assignments) if (ids.includes(a.facilityId)) rows.push({ doctor: d, assignment: a, facility: facilityById(a.facilityId) });
    return delay(rows, 100);
  },
  async assignDoctor(facilityId, doctorId, consultationFee) {
    requireRole(currentUser(), 'FacilityManager');
    assertOwnFacility(facilityId);
    const d = db().doctors.find((x) => x.id === doctorId && x.verified);
    if (!d) throw notFound('Doctor');
    if (d.assignments.some((a) => a.facilityId === facilityId)) throw new ApiError(409, 'DUPLICATE', 'Already assigned');
    if (!(consultationFee > 0)) throw invalid('Fee must be positive');
    d.assignments.push({ id: nextId(), doctorId, facilityId, consultationFee, slotMinutes: 20, schedules: [], overrides: [] });
    persist();
    return delay(true, 120);
  },
  async removeAssignment(assignmentId) {
    requireRole(currentUser(), 'FacilityManager');
    const ids = ownFacilities().map((f) => f.id);
    for (const d of db().doctors) {
      const a = d.assignments.find((x) => x.id === assignmentId);
      if (!a) continue;
      if (!ids.includes(a.facilityId)) throw forbidden();
      if (db().appointments.some((ap) => ap.assignmentId === assignmentId && ap.status === 'Confirmed' && new Date(ap.start) > new Date()))
        throw new ApiError(409, 'HAS_BOOKINGS', 'Doctor has upcoming bookings here');
      d.assignments = d.assignments.filter((x) => x.id !== assignmentId);
      persist();
      return delay(true, 100);
    }
    throw notFound('Assignment');
  },
  async allDoctors() {
    requireRole(currentUser(), 'FacilityManager');
    return delay(db().doctors.filter((d) => d.verified), 60);
  },
  async appointments() {
    requireRole(currentUser(), 'FacilityManager');
    const ids = ownFacilities().map((f) => f.id);
    return delay(db().appointments.filter((a) => ids.includes(a.facilityId)).sort((a, b) => b.start.localeCompare(a.start)), 100);
  },
  async verification() {
    const u = currentUser();
    requireRole(u, 'FacilityManager', 'Doctor', 'Pharmacist', 'LabManager');
    return delay(db().verifications.filter((v) => v.userId === u.id), 60);
  },
};

// ───────────────────────── admin
const adminMock = {
  async stats() {
    requireRole(currentUser(), 'Admin');
    const s = db();
    return delay({
      users: s.users.length,
      doctors: s.doctors.length,
      facilities: s.facilities.length,
      pendingVerifications: s.verifications.filter((v) => v.status === 'Pending').length,
      appointments: s.appointments.length,
      reservations: s.reservations.length,
      reportedReviews: s.reviews.filter((r) => r.reported).length,
    }, 80);
  },
  async verifications() {
    requireRole(currentUser(), 'Admin');
    return delay(db().verifications.map((v) => ({ ...v, user: db().users.find((u) => u.id === v.userId) })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), 100);
  },
  async decide(id, approve, reason) {
    requireRole(currentUser(), 'Admin');
    const v = db().verifications.find((x) => x.id === id);
    if (!v) throw notFound('Request');
    if (v.status !== 'Pending') throw invalid('Already decided');
    if (!approve && !reason?.trim()) throw invalid('A rejection reason is required');
    v.status = approve ? 'Approved' : 'Rejected';
    v.reviewedAt = now();
    v.rejectionReason = approve ? undefined : reason.trim();
    const u = db().users.find((x) => x.id === v.userId);
    if (u) u.verificationStatus = v.status;
    notify(v.userId, 'Verification', approve ? L('Account verified', 'تم توثيق حسابك') : L('Verification rejected', 'تم رفض التوثيق'),
      approve ? L('Your provider account is approved and can now publish services.', 'تم اعتماد حسابك ويمكنك نشر خدماتك الآن.') : L(`Reason: ${reason}`, `السبب: ${reason}`));
    audit(approve ? 'VerificationApproved' : 'VerificationRejected', `User ${v.userId}`);
    persist();
    return delay(v, 150);
  },
  async users() {
    requireRole(currentUser(), 'Admin');
    return delay(db().users.map(({ password: _p, ...u }) => u), 100);
  },
  async setUserActive(id, active) {
    const me = currentUser();
    requireRole(me, 'Admin');
    if (id === me.id) throw invalid('You cannot disable your own account');
    const u = db().users.find((x) => x.id === id);
    if (!u) throw notFound('User');
    u.isActive = active;
    audit(active ? 'UserActivated' : 'UserDeactivated', `User ${id}`);
    persist();
    return delay(true, 100);
  },
  async facilities() {
    requireRole(currentUser(), 'Admin');
    return delay(db().facilities, 80);
  },
  async catalog() {
    requireRole(currentUser(), 'Admin');
    return delay({ medicines: seed.medicines, medicineCategories: seed.medicineCategories, labTests: seed.labTests, labTestCategories: seed.labTestCategories }, 80);
  },
  // demo mode: catalog additions live for this browser session only
  async addMedicine(m) {
    requireRole(currentUser(), 'Admin');
    if (seed.medicines.some((x) => x.name.en.toLowerCase() === m.name.en.toLowerCase() && x.strength.toLowerCase() === m.strength.toLowerCase()))
      throw new ApiError(409, 'DUPLICATE', 'Exists');
    const row = { id: Math.max(...seed.medicines.map((x) => x.id)) + 1, ...m };
    seed.medicines.push(row);
    audit('MedicineCreated', `${m.name.en} ${m.strength}`);
    return delay(row, 120);
  },
  async addLabTest(t) {
    requireRole(currentUser(), 'Admin');
    const code = t.code.trim().toUpperCase();
    if (seed.labTests.some((x) => x.code === code)) throw new ApiError(409, 'DUPLICATE', 'Exists');
    const row = { id: Math.max(...seed.labTests.map((x) => x.id)) + 1, ...t, code };
    seed.labTests.push(row);
    audit('LabTestCreated', `${code} ${t.name.en}`);
    return delay(row, 120);
  },
  async setFacilityStatus(id, status) {
    requireRole(currentUser(), 'Admin');
    const f = facilityById(id);
    if (!f) throw notFound('Facility');
    f.status = status;
    audit(status === 'Suspended' ? 'FacilitySuspended' : 'FacilityActivated', f.name.en);
    persist();
    return delay(f, 100);
  },
  async specialties() {
    requireRole(currentUser(), 'Admin');
    return delay(db().specialties, 60);
  },
  async addSpecialty(name) {
    requireRole(currentUser(), 'Admin');
    if (!name.en.trim() || !name.ar.trim()) throw invalid('Both names are required');
    if (db().specialties.some((s) => s.name.en.toLowerCase() === name.en.trim().toLowerCase())) throw new ApiError(409, 'DUPLICATE', 'Exists');
    const s = { id: nextId(), name: L(name.en.trim(), name.ar.trim()), icon: 'stethoscope' };
    db().specialties.push(s);
    audit('SpecialtyCreated', s.name.en);
    persist();
    return delay(s, 100);
  },
  async reviews() {
    requireRole(currentUser(), 'Admin');
    return delay(db().reviews.map((r) => ({ ...r, doctor: db().doctors.find((d) => d.id === r.doctorId), facility: facilityById(r.facilityId) })), 100);
  },
  async setReviewStatus(id, status) {
    requireRole(currentUser(), 'Admin');
    const r = db().reviews.find((x) => x.id === id);
    if (!r) throw notFound('Review');
    r.status = status;
    if (status === 'Published') r.reported = false;
    audit(status === 'Hidden' ? 'ReviewHidden' : 'ReviewPublished', `Review ${id}`);
    persist();
    return delay(r, 100);
  },
  async auditLogs() {
    requireRole(currentUser(), 'Admin');
    return delay(db().auditLogs.map((a) => ({ ...a, user: userName(a.userId) })), 80);
  },
};

// ───────────────────────── HTTP (docs/API_DESIGN.md)
const get = async (url, params) => (await apiClient.get(url, { params })).data;
const post = async (url, body) => (await apiClient.post(url, body)).data;
const put = async (url, body) => (await apiClient.put(url, body)).data;
const del = async (url) => (await apiClient.delete(url)).data;

const doctorHttp = {
  me: () => get('/doctor/profile'),
  setStatus: (status) => put('/doctor/status', { status }),
  updateProfile: (body) => put('/doctor/profile', body),
  patientRecord: (patientId) => get(`/doctor/patients/${encodeURIComponent(patientId)}`),
  downloadPatientFile: (patientId, kind, item) =>
    downloadPrivateFile(
      kind === 'lab'
        ? `/doctor/patients/${encodeURIComponent(patientId)}/lab-orders/${item.id}/result`
        : `/doctor/patients/${encodeURIComponent(patientId)}/documents/${item.id}`,
      kind === 'lab' ? item.result?.fileName : item.fileName,
    ),
  createClinic: (body) => post('/doctor/clinics', body),
  appointments: () => get('/doctor/appointments'),
  setAppointmentStatus: (id, status) => post(`/doctor/appointments/${id}/status`, { status }),
  callNext: (assignmentId, day) => post('/doctor/queue/call-next', { assignmentId, date: day }),
  updateAssignment: (id, body) => put(`/doctor/assignments/${id}`, body),
  addOverride: (id, o) => post(`/doctor/assignments/${id}/overrides`, o),
  removeOverride: (id, date) => del(`/doctor/assignments/${id}/overrides/${date}`),
  prescriptions: () => get('/doctor/prescriptions'),
  createPrescription: (body) => post('/doctor/prescriptions', body),
  reviews: () => get('/doctor/reviews'),
};
const pharmacyHttp = {
  createBranch: (body) => post('/manage/facilities', body),
  branches: () => get('/manage/pharmacies'),
  inventory: (fid) => get(`/manage/pharmacies/${fid}/inventory`),
  updateInventory: (id, body) => put(`/manage/inventory/${id}`, body),
  addInventory: (fid, body) => post(`/manage/pharmacies/${fid}/inventory`, body),
  reservations: () => get('/manage/reservations'),
  setReservationStatus: (id, status) => post(`/manage/reservations/${id}/status`, { status }),
  alternatives: () => get('/manage/alternatives'),
  addAlternative: (medicineId, alternativeId) => post('/manage/alternatives', { medicineId, alternativeId }),
  setAlternativeVerified: (medicineId, alternativeId, verified) => put('/manage/alternatives', { medicineId, alternativeId, verified }),
};
const labHttp = {
  createBranch: (body) => post('/manage/facilities', body),
  branches: () => get('/manage/labs'),
  tests: (fid) => get(`/manage/labs/${fid}/tests`),
  saveTest: (fid, testId, body) => put(`/manage/labs/${fid}/tests/${testId}`, body),
  orders: () => get('/manage/lab-orders'),
  setOrderStatus: (id, status) => post(`/manage/lab-orders/${id}/status`, { status }),
  uploadResult: (id, { file, summary }) => {
    const form = new FormData();
    form.append('file', file);
    form.append('summary', summary ?? '');
    return post(`/manage/lab-orders/${id}/results`, form);
  },
};
const facilityHttp = {
  createBranch: (body) => post('/manage/facilities', body),
  facilities: () => get('/manage/facilities'),
  updateFacility: (id, body) => put(`/manage/facilities/${id}`, body),
  updateHours: (id, body) => put(`/manage/facilities/${id}/hours`, body),
  addDepartment: (id, name) => post(`/manage/facilities/${id}/departments`, { name }),
  removeDepartment: (id, depId) => del(`/manage/facilities/${id}/departments/${depId}`),
  doctors: () => get('/manage/doctors'),
  assignDoctor: (facilityId, doctorId, consultationFee) => post(`/manage/facilities/${facilityId}/doctors`, { doctorId, consultationFee }),
  removeAssignment: (id) => del(`/manage/assignments/${id}`),
  allDoctors: () => get('/doctors').then((r) => r.items),
  appointments: () => get('/manage/appointments'),
  verification: () => get('/manage/verification'),
};
const adminHttp = {
  stats: () => get('/admin/stats'),
  verifications: () => get('/admin/verifications'),
  decide: (id, approve, reason) => post(`/admin/verifications/${id}/${approve ? 'approve' : 'reject'}`, { reason }),
  users: () => get('/admin/users'),
  setUserActive: (id, active) => put(`/admin/users/${id}/active`, { active }),
  facilities: () => get('/admin/facilities'),
  setFacilityStatus: (id, status) => put(`/admin/facilities/${id}/status`, { status }),
  catalog: () => get('/admin/catalog'),
  addMedicine: (body) => post('/admin/medicines', body),
  addLabTest: (body) => post('/admin/lab-tests', body),
  specialties: () => get('/specialties'),
  addSpecialty: (name) => post('/admin/specialties', { name }),
  reviews: () => get('/admin/reviews'),
  setReviewStatus: (id, status) => put(`/admin/reviews/${id}/status`, { status }),
  auditLogs: () => get('/admin/audit-logs'),
};

export const doctorService = USE_MOCKS ? doctorMock : doctorHttp;
export const pharmacyService = USE_MOCKS ? pharmacyMock : pharmacyHttp;
export const labService = USE_MOCKS ? labMock : labHttp;
export const facilityService = USE_MOCKS ? facilityMock : facilityHttp;
export const adminService = USE_MOCKS ? adminMock : adminHttp;
