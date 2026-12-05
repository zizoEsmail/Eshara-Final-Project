import * as seed from './seed';
import { addDays, atTime, startOfDay } from '@/utils/time';
const KEY = 'hakeem.mockdb.v1';
export const DEMO_PASSWORD = 'Demo@1234';
const L = (en, ar) => ({ en, ar });
function demoUser(id, email, en, ar, roles, extra = {}, vs) {
  return {
    id,
    email,
    fullName: L(en, ar),
    phone: '0101234' + String(5000 + email.length * 37).slice(-4),
    roles,
    password: DEMO_PASSWORD,
    preferredLanguage: 'ar',
    isActive: true,
    createdAt: new Date(Date.now() - 40 * 86400000).toISOString(),
    verificationStatus: vs,
    ...extra,
  };
}
function initialState() {
  const patientId = 'u-patient';
  const today = startOfDay(new Date());
  // Seed one upcoming and one completed appointment for the demo patient.
  const a1 = seed.doctors[0].assignments[0]; // Dr. Karim @ his clinic (Sun/Tue/Thu 17–22)
  let upcomingDay = addDays(today, 1);
  while (!a1.schedules.some((s) => s.dayOfWeek === upcomingDay.getDay())) upcomingDay = addDays(upcomingDay, 1);
  const up = atTime(upcomingDay, 18 * 60);
  const past = atTime(addDays(today, -9), 10 * 60);
  const a3 = seed.doctors[2].assignments[0];
  // first working day (today or later) of Dr. Karim's clinic — used for a demo patient queue
  let queueDay = today;
  while (!a1.schedules.some((sc) => sc.dayOfWeek === queueDay.getDay())) queueDay = addDays(queueDay, 1);
  const now = new Date().toISOString();
  return {
    version: STATE_VERSION,
    seq: 1000,
    users: [
      demoUser('u-patient', 'patient@hakeem.demo', 'Youssef Mahmoud', 'يوسف محمود', ['Patient']),
      demoUser('u-doctor', 'doctor@hakeem.demo', 'Karim El-Sayed', 'كريم السيد', ['Doctor'], { doctorId: 1 }, 'Approved'),
      demoUser(
        'u-facility',
        'facility@hakeem.demo',
        'Rania Shawky',
        'رانيا شوقي',
        ['FacilityManager'],
        { organizationIds: [6] },
        'Approved',
      ),
      demoUser(
        'u-pharm',
        'pharmacist@hakeem.demo',
        'Hany Gamal',
        'هاني جمال',
        ['Pharmacist'],
        { organizationIds: [10] },
        'Approved',
      ),
      demoUser('u-lab', 'lab@hakeem.demo', 'Dina Lotfy', 'دينا لطفي', ['LabManager'], { organizationIds: [8] }, 'Approved'),
      demoUser('u-admin', 'admin@hakeem.demo', 'System Admin', 'مسؤول النظام', ['Admin']),
      demoUser('u-pdoc', 'nabil@hakeem.demo', 'Ahmed Nabil', 'أحمد نبيل', ['Doctor'], {}, 'Pending'),
      demoUser('u-ppharm', 'reda@hakeem.demo', 'Reda Fawzy', 'رضا فوزي', ['Pharmacist'], {}, 'Pending'),
    ],
    appointments: [
      {
        id: 1,
        assignmentId: a1.id,
        doctorId: 1,
        facilityId: a1.facilityId,
        patientId,
        patientName: L('Youssef Mahmoud', 'يوسف محمود'),
        start: up.toISOString(),
        end: new Date(up.getTime() + a1.slotMinutes * 60000).toISOString(),
        status: 'Confirmed',
        fee: a1.consultationFee,
        createdAt: now,
      },
      {
        id: 2,
        assignmentId: a3.id,
        doctorId: 3,
        facilityId: a3.facilityId,
        patientId,
        patientName: L('Youssef Mahmoud', 'يوسف محمود'),
        start: past.toISOString(),
        end: new Date(past.getTime() + a3.slotMinutes * 60000).toISOString(),
        status: 'Completed',
        fee: a3.consultationFee,
        createdAt: past.toISOString(),
      },
      ...[
        ['u-p2', 'Amira Saeed', 'أميرة سعيد', 17 * 60, 'CheckedIn'],
        ['u-p3', 'Hassan Ali', 'حسن علي', 17 * 60 + 20, 'CheckedIn'],
        ['u-p4', 'Mariam Tarek', 'مريم طارق', 17 * 60 + 40, 'Confirmed'],
      ].map(([pid, en, ar, mins, status], i) => {
        const st = atTime(queueDay, mins);
        return {
          id: 3 + i, assignmentId: a1.id, doctorId: 1, facilityId: a1.facilityId, patientId: pid, patientName: L(en, ar),
          start: st.toISOString(), end: new Date(st.getTime() + a1.slotMinutes * 60000).toISOString(),
          status, fee: a1.consultationFee, createdAt: now,
        };
      }),
    ],
    reservations: [
      {
        id: 50, inventoryId: (seed.inventory.find((i) => i.facilityId === 16 && i.medicineId === 1) ?? seed.inventory[0]).id,
        medicineId: 1, facilityId: 16, patientId, quantity: 2, unitPrice: (seed.inventory.find((i) => i.facilityId === 16 && i.medicineId === 1) ?? seed.inventory[0]).price,
        status: 'Pending', createdAt: now, expiresAt: new Date(Date.now() + 20 * 3600000).toISOString(),
      },
    ],
    favorites: [
      { id: 1, userId: patientId, doctorId: 2 },
      { id: 2, userId: patientId, facilityId: 12 },
    ],
    notifications: [
      {
        id: 1,
        userId: patientId,
        category: 'Appointment',
        isRead: false,
        createdAt: now,
        link: '/patient/appointments',
        title: L('Appointment confirmed', 'تم تأكيد الموعد'),
        body: L('Your appointment with Dr. Karim El-Sayed is confirmed.', 'تم تأكيد موعدك مع د. كريم السيد.'),
      },
      {
        id: 2,
        userId: patientId,
        category: 'Account',
        isRead: true,
        createdAt: past.toISOString(),
        title: L('Welcome to Hakeem', 'مرحباً بك في حكيم'),
        body: L('Your patient account is ready.', 'حساب المريض الخاص بك جاهز.'),
      },
    ],
    inventory: seed.inventory.map((i) => {
      // one seeded pending reservation (below) holds 2 units of medicine 1 at branch 16
      const r = { ...i };
      if (r.facilityId === 16 && r.medicineId === 1 && r.quantity >= 2) r.reservedQuantity = 2;
      return r;
    }),
    ...catalogState(),
    ...extraState(patientId, past, queueDay, a1),
  };
}
/** Catalog data that providers/admins can edit (copied from the static seed). */
function catalogState() {
  return {
    doctors: structuredClone(seed.doctors),
    facilities: structuredClone(seed.facilities).map((f) => ({ ...f, status: 'Active' })),
    labTests: structuredClone(seed.facilityLabTests),
    reviews: structuredClone(seed.reviews).map((r) => ({ ...r, status: 'Published', reported: false })),
    specialties: structuredClone(seed.specialties),
    alternatives: structuredClone(seed.medicineAlternatives),
  };
}

function extraState(patientId, past) {
  const now = new Date().toISOString();
  const d = (days) => new Date(Date.now() - days * 86400000).toISOString();
  return {
    prescriptions: [
      {
        id: 1, appointmentId: 2, doctorId: 3, patientId, patientName: L('Youssef Mahmoud', 'يوسف محمود'),
        status: 'Active', issuedAt: past.toISOString(), notes: L('Follow up after two weeks.', 'متابعة بعد أسبوعين.'),
        items: [
          { medicineId: 8, dosage: '500 mg', frequency: L('Twice daily after meals', 'مرتين يومياً بعد الأكل'), durationDays: 30 },
          { medicineId: 9, dosage: '20 mg', frequency: L('Once daily before breakfast', 'مرة يومياً قبل الفطار'), durationDays: 14 },
        ],
      },
    ],
    labOrders: [
      {
        id: 1, facilityId: 12, patientId, patientName: L('Youssef Mahmoud', 'يوسف محمود'), status: 'Ready',
        isHomeCollection: false, scheduledAt: d(6), createdAt: d(7), items: [{ testId: 1, price: 150 }, { testId: 2, price: 50 }],
        result: {
          fileName: 'CBC-FBS-result.pdf', releasedAt: d(5),
          summary: L('All values within the normal range. Fasting sugar 92 mg/dL.', 'كل القيم في المعدل الطبيعي. السكر الصائم ٩٢ مجم/ديسيلتر.'),
        },
      },
      {
        id: 2, facilityId: 12, patientId, patientName: L('Youssef Mahmoud', 'يوسف محمود'), status: 'Requested',
        isHomeCollection: true, address: L('15 El-Nady St, Tanta', '١٥ شارع النادي، طنطا'),
        scheduledAt: new Date(Date.now() + 86400000).toISOString(), createdAt: now, items: [{ testId: 8, price: 650 }],
      },
    ],
    verifications: [
      { id: 1, userId: 'u-pdoc', role: 'Doctor', organizationName: L('Dr. Ahmed Nabil Clinic', 'عيادة د. أحمد نبيل'), licenseNumber: 'MS-48213', status: 'Pending', createdAt: d(1), documents: ['medical-license.pdf', 'syndicate-card.jpg'] },
      { id: 2, userId: 'u-ppharm', role: 'Pharmacist', organizationName: L('Al-Salam Pharmacy', 'صيدلية السلام'), licenseNumber: 'PH-10992', status: 'Pending', createdAt: d(2), documents: ['pharmacy-license.pdf'] },
      { id: 3, userId: 'u-doctor', role: 'Doctor', organizationName: L('Dr. Karim El-Sayed Heart Clinic', 'عيادة د. كريم السيد للقلب'), licenseNumber: 'MS-20117', status: 'Approved', createdAt: d(60), reviewedAt: d(58), documents: ['medical-license.pdf'] },
    ],
    auditLogs: [
      { id: 1, userId: 'u-admin', action: 'VerificationApproved', entity: 'User u-doctor', createdAt: d(58) },
      { id: 2, userId: 'u-admin', action: 'SpecialtyCreated', entity: 'Neurology', createdAt: d(40) },
    ],
    resetTokens: [],
  };
}

const STATE_VERSION = 3;

/** Add collections introduced after a browser first stored its data (keeps existing bookings). */
function migrate(saved) {
  if (saved.version === STATE_VERSION) return saved;
  const fresh = initialState();
  for (const [k, v] of Object.entries(fresh)) if (saved[k] === undefined) saved[k] = v;
  saved.users = saved.users.map((u) => ({ isActive: true, createdAt: fresh.users[0].createdAt, ...u }));
  for (const u of fresh.users) if (!saved.users.some((x) => x.id === u.id)) saved.users.push(u);
  // Catalog rows added to the seed later are merged in; rows the user already has (and edited) are kept.
  const addMissing = (key, same) => {
    for (const row of fresh[key] ?? []) if (!saved[key].some((x) => same(x, row))) saved[key].push(row);
  };
  addMissing('doctors', (a, b) => a.id === b.id);
  addMissing('facilities', (a, b) => a.id === b.id);
  addMissing('specialties', (a, b) => a.id === b.id);
  addMissing('reviews', (a, b) => a.id === b.id);
  addMissing('labTests', (a, b) => a.facilityId === b.facilityId && a.testId === b.testId);
  addMissing('alternatives', (a, b) => a.medicineId === b.medicineId && a.alternativeId === b.alternativeId);
  addMissing('inventory', (a, b) => a.facilityId === b.facilityId && a.medicineId === b.medicineId);
  saved.version = STATE_VERSION;
  return saved;
}

let state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch {
    /* corrupted or unavailable → reseed */
  }
  return initialState();
}
export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota / private mode */
  }
}
export function db() {
  return state;
}
export function nextId() {
  state.seq += 1;
  return state.seq;
}
/** Reset local data to the initial seed (dev helper). */
export function resetMockDb() {
  state = initialState();
  persist();
}
export { seed };
