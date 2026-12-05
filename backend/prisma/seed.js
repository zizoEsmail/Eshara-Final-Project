/**
 * Fills the database with the same demo data the frontend shows in mock mode,
 * plus demo accounts (password for all of them: Demo@1234).
 *   npm run db:seed      (or  npm run db:reset  to wipe and reseed)
 */
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import * as seed from './seed-data.js';
import { slotKeyFor } from '../src/lib/booking.js';

const prisma = new PrismaClient();
const DEMO_PASSWORD = 'Demo@1234';

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const atTime = (day, minutes) => { const d = new Date(day); d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0); return d; };
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

async function wipe() {
  // children first (SQLite has no TRUNCATE … CASCADE)
  const order = [
    'labOrderItem', 'labOrder', 'facilityLabTest', 'labTest', 'labTestCategory',
    'prescriptionItem', 'prescription', 'reservation', 'inventoryItem', 'medicineAlternative', 'medicine', 'medicineCategory',
    'notification', 'favorite', 'review', 'appointment', 'scheduleOverride', 'schedule', 'assignment',
    'qualification', 'doctorSpecialty', 'department', 'facilityHour',
    'patientDocument', 'auditLog', 'verificationRequest', 'passwordResetToken', 'organizationMember', 'userRole', 'user',
    'doctor', 'facility', 'organization', 'specialty', 'contactMessage',
  ];
  for (const m of order) await prisma[m].deleteMany();
}

async function catalog() {
  await prisma.specialty.createMany({
    data: seed.specialties.map((s) => ({ id: s.id, nameEn: s.name.en, nameAr: s.name.ar, icon: s.icon })),
  });

  // one organization per organizationId, named after its top-level facility
  const orgIds = [...new Set(seed.facilities.map((f) => f.organizationId).filter(Boolean))];
  for (const id of orgIds) {
    const f = seed.facilities.find((x) => x.organizationId === id && !x.parentFacilityId) ?? seed.facilities.find((x) => x.organizationId === id);
    await prisma.organization.create({ data: { id, nameEn: f.name.en, nameAr: f.name.ar } });
  }

  // parents before children
  const facilities = [...seed.facilities].sort((a, b) => (a.parentFacilityId ? 1 : 0) - (b.parentFacilityId ? 1 : 0));
  for (const f of facilities) {
    await prisma.facility.create({
      data: {
        id: f.id,
        organizationId: f.organizationId ?? null,
        parentFacilityId: f.parentFacilityId ?? null,
        type: f.type,
        nameEn: f.name.en, nameAr: f.name.ar,
        addressEn: f.address.en, addressAr: f.address.ar,
        cityEn: f.city.en, cityAr: f.city.ar,
        phone: f.phone ?? null,
        lat: f.location.lat, lng: f.location.lng,
        is24Hours: Boolean(f.is24Hours),
        followsParentHours: Boolean(f.followsParentHours),
        hasEmergency: Boolean(f.hasEmergency),
        emergencyPhone: f.emergencyPhone ?? null,
        homeCollection: Boolean(f.homeCollection),
        descriptionEn: f.description?.en ?? null, descriptionAr: f.description?.ar ?? null,
        rating: f.rating ?? 0, reviewCount: f.reviewCount ?? 0,
        verified: f.verified !== false,
        hours: { create: (f.hours ?? []).map((h) => ({ dayOfWeek: h.dayOfWeek, open: h.open, close: h.close, isClosed: Boolean(h.isClosed) })) },
        departments: {
          create: (f.departments ?? []).map((d) => ({ id: d.id, nameEn: d.name.en, nameAr: d.name.ar, specialtyId: d.specialtyId ?? null })),
        },
      },
    });
  }

  for (const d of seed.doctors) {
    await prisma.doctor.create({
      data: {
        id: d.id,
        nameEn: d.name.en, nameAr: d.name.ar,
        titleEn: d.title.en, titleAr: d.title.ar,
        gender: d.gender,
        bioEn: d.bio?.en ?? null, bioAr: d.bio?.ar ?? null,
        yearsOfExperience: d.yearsOfExperience ?? 0,
        status: d.status ?? 'Available',
        rating: d.rating ?? 0, reviewCount: d.reviewCount ?? 0,
        verified: d.verified !== false,
        specialties: { create: d.specialtyIds.map((specialtyId) => ({ specialtyId })) },
        qualifications: {
          create: (d.qualifications ?? []).map((q) => ({
            titleEn: q.title.en, titleAr: q.title.ar, institutionEn: q.institution.en, institutionAr: q.institution.ar, year: q.year,
          })),
        },
        assignments: {
          create: d.assignments.map((a) => ({
            id: a.id,
            facilityId: a.facilityId,
            departmentId: a.departmentId ?? null,
            consultationFee: a.consultationFee,
            slotMinutes: a.slotMinutes ?? 20,
            schedules: { create: a.schedules.map((s) => ({ dayOfWeek: s.dayOfWeek, start: s.start, end: s.end })) },
          })),
        },
      },
    });
  }

  await prisma.medicineCategory.createMany({ data: seed.medicineCategories.map((c) => ({ id: c.id, nameEn: c.name.en, nameAr: c.name.ar })) });
  await prisma.medicine.createMany({
    data: seed.medicines.map((m) => ({
      id: m.id, categoryId: m.categoryId ?? null, nameEn: m.name.en, nameAr: m.name.ar, genericName: m.genericName, strength: m.strength,
      dosageFormEn: m.dosageForm.en, dosageFormAr: m.dosageForm.ar, manufacturer: m.manufacturer, requiresPrescription: Boolean(m.requiresPrescription),
    })),
  });
  await prisma.medicineAlternative.createMany({ data: seed.medicineAlternatives });
  await prisma.inventoryItem.createMany({
    data: seed.inventory.map((i) => ({
      id: i.id, facilityId: i.facilityId, medicineId: i.medicineId, quantity: i.quantity, reservedQuantity: 0, price: i.price,
    })),
  });

  await prisma.labTestCategory.createMany({ data: seed.labTestCategories.map((c) => ({ id: c.id, nameEn: c.name.en, nameAr: c.name.ar })) });
  await prisma.labTest.createMany({
    data: seed.labTests.map((t) => ({
      id: t.id, categoryId: t.categoryId, code: t.code, nameEn: t.name.en, nameAr: t.name.ar,
      preparationEn: t.preparation?.en ?? null, preparationAr: t.preparation?.ar ?? null,
    })),
  });
  await prisma.facilityLabTest.createMany({ data: seed.facilityLabTests });

  await prisma.review.createMany({
    data: seed.reviews.map((r) => ({
      id: r.id, doctorId: r.doctorId ?? null, facilityId: r.facilityId ?? null,
      patientNameEn: r.patientName.en, patientNameAr: r.patientName.ar,
      rating: r.rating, comment: r.comment ?? '', createdAt: new Date(r.createdAt),
    })),
  });
}

async function people() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const user = (id, email, en, ar, roles, extra = {}) =>
    prisma.user.create({
      data: {
        id, email, passwordHash: hash, fullNameEn: en, fullNameAr: ar,
        phone: '0101234' + String(5000 + email.length * 37).slice(-4),
        createdAt: daysAgo(40),
        roles: { create: roles.map((role) => ({ role })) },
        ...extra,
      },
    });
  const orgs = (ids) => ({ organizations: { create: ids.map((organizationId) => ({ organizationId })) } });

  await user('u-patient', 'patient@hakeem.demo', 'Youssef Mahmoud', 'يوسف محمود', ['Patient']);
  await user('u-doctor', 'doctor@hakeem.demo', 'Karim El-Sayed', 'كريم السيد', ['Doctor'], { doctorId: 1, verificationStatus: 'Approved' });
  await user('u-facility', 'facility@hakeem.demo', 'Rania Shawky', 'رانيا شوقي', ['FacilityManager'], { verificationStatus: 'Approved', ...orgs([6]) });
  await user('u-pharm', 'pharmacist@hakeem.demo', 'Hany Gamal', 'هاني جمال', ['Pharmacist'], { verificationStatus: 'Approved', ...orgs([10]) });
  await user('u-lab', 'lab@hakeem.demo', 'Dina Lotfy', 'دينا لطفي', ['LabManager'], { verificationStatus: 'Approved', ...orgs([8]) });
  await user('u-admin', 'admin@hakeem.demo', 'System Admin', 'مسؤول النظام', ['Admin']);
  await user('u-pdoc', 'nabil@hakeem.demo', 'Ahmed Nabil', 'أحمد نبيل', ['Doctor'], { verificationStatus: 'Pending' });
  await user('u-ppharm', 'reda@hakeem.demo', 'Reda Fawzy', 'رضا فوزي', ['Pharmacist'], { verificationStatus: 'Pending' });
  // patients waiting in Dr. Karim's queue
  await user('u-p2', 'amira@hakeem.demo', 'Amira Saeed', 'أميرة سعيد', ['Patient']);
  await user('u-p3', 'hassan@hakeem.demo', 'Hassan Ali', 'حسن علي', ['Patient']);
  await user('u-p4', 'mariam@hakeem.demo', 'Mariam Tarek', 'مريم طارق', ['Patient']);
}

async function activity() {
  const patientId = 'u-patient';
  const today = startOfDay(new Date());
  const a1 = seed.doctors[0].assignments[0];
  const a3 = seed.doctors[2].assignments[0];
  let upcomingDay = addDays(today, 1);
  while (!a1.schedules.some((s) => s.dayOfWeek === upcomingDay.getDay())) upcomingDay = addDays(upcomingDay, 1);
  let queueDay = today;
  while (!a1.schedules.some((s) => s.dayOfWeek === queueDay.getDay())) queueDay = addDays(queueDay, 1);
  const up = atTime(upcomingDay, 18 * 60);
  const past = atTime(addDays(today, -9), 10 * 60);
  const slot = (start, a) => new Date(start.getTime() + a.slotMinutes * 60000);
  const appt = (id, a, pid, start, status) => ({
    id, assignmentId: a.id, doctorId: a.doctorId, facilityId: a.facilityId, patientId: pid, start, end: slot(start, a), status, fee: a.consultationFee,
    slotKey: slotKeyFor(a.doctorId, start, status),
  });

  await prisma.appointment.createMany({
    data: [
      appt(1, a1, patientId, up, 'Confirmed'),
      { ...appt(2, a3, patientId, past, 'Completed'), createdAt: past },
      appt(3, a1, 'u-p2', atTime(queueDay, 17 * 60), 'CheckedIn'),
      appt(4, a1, 'u-p3', atTime(queueDay, 17 * 60 + 20), 'CheckedIn'),
      appt(5, a1, 'u-p4', atTime(queueDay, 17 * 60 + 40), 'Confirmed'),
    ],
  });

  // one pending medicine reservation holding 2 units at branch 16
  const inv = (await prisma.inventoryItem.findFirst({ where: { facilityId: 16, medicineId: 1, quantity: { gte: 2 } } })) ?? (await prisma.inventoryItem.findFirst({ where: { quantity: { gte: 2 } } }));
  await prisma.inventoryItem.update({ where: { id: inv.id }, data: { reservedQuantity: 2 } });
  await prisma.reservation.create({
    data: {
      id: 50, inventoryId: inv.id, medicineId: inv.medicineId, facilityId: inv.facilityId, patientId, quantity: 2, unitPrice: inv.price,
      status: 'Pending', expiresAt: new Date(Date.now() + 20 * 3600000),
    },
  });

  await prisma.favorite.createMany({ data: [{ userId: patientId, doctorId: 2 }, { userId: patientId, facilityId: 12 }] });

  await prisma.notification.createMany({
    data: [
      {
        userId: patientId, category: 'Appointment', link: '/patient/appointments',
        titleEn: 'Appointment confirmed', titleAr: 'تم تأكيد الموعد',
        bodyEn: 'Your appointment with Dr. Karim El-Sayed is confirmed.', bodyAr: 'تم تأكيد موعدك مع د. كريم السيد.',
      },
      {
        userId: patientId, category: 'Account', isRead: true, createdAt: past,
        titleEn: 'Welcome to Hakeem', titleAr: 'مرحباً بك في حكيم',
        bodyEn: 'Your patient account is ready.', bodyAr: 'حساب المريض الخاص بك جاهز.',
      },
    ],
  });

  await prisma.prescription.create({
    data: {
      id: 1, appointmentId: 2, doctorId: 3, patientId, status: 'Active', issuedAt: past,
      notesEn: 'Follow up after two weeks.', notesAr: 'متابعة بعد أسبوعين.',
      items: {
        create: [
          { medicineId: 8, dosage: '500 mg', frequencyEn: 'Twice daily after meals', frequencyAr: 'مرتين يومياً بعد الأكل', durationDays: 30 },
          { medicineId: 9, dosage: '20 mg', frequencyEn: 'Once daily before breakfast', frequencyAr: 'مرة يومياً قبل الفطار', durationDays: 14 },
        ],
      },
    },
  });

  await prisma.labOrder.create({
    data: {
      id: 1, facilityId: 12, patientId, status: 'Ready', isHomeCollection: false, scheduledAt: daysAgo(6), createdAt: daysAgo(7),
      resultFileName: 'CBC-FBS-result.pdf', resultReleasedAt: daysAgo(5),
      resultSummaryEn: 'All values within the normal range. Fasting sugar 92 mg/dL.',
      resultSummaryAr: 'كل القيم في المعدل الطبيعي. السكر الصائم ٩٢ مجم/ديسيلتر.',
      items: { create: [{ testId: 1, price: 150 }, { testId: 2, price: 50 }] },
    },
  });
  await prisma.labOrder.create({
    data: {
      id: 2, facilityId: 12, patientId, status: 'Requested', isHomeCollection: true, address: '15 El-Nady St, Tanta',
      scheduledAt: new Date(Date.now() + 86400000), items: { create: [{ testId: 8, price: 650 }] },
    },
  });

  await prisma.verificationRequest.createMany({
    data: [
      { userId: 'u-pdoc', role: 'Doctor', organizationNameEn: 'Dr. Ahmed Nabil Clinic', organizationNameAr: 'عيادة د. أحمد نبيل', licenseNumber: 'MS-48213', documents: JSON.stringify(['medical-license.pdf', 'national-id.pdf']), createdAt: daysAgo(1) },
      { userId: 'u-ppharm', role: 'Pharmacist', organizationNameEn: 'Al-Salam Pharmacy', organizationNameAr: 'صيدلية السلام', licenseNumber: 'PH-10992', documents: JSON.stringify(['pharmacy-license.pdf']), createdAt: daysAgo(2) },
      { userId: 'u-doctor', role: 'Doctor', organizationNameEn: 'Dr. Karim El-Sayed Heart Clinic', organizationNameAr: 'عيادة د. كريم السيد للقلب', licenseNumber: 'MS-20117', status: 'Approved', reviewedById: 'u-admin', reviewedAt: daysAgo(58), createdAt: daysAgo(60) },
    ],
  });
  await prisma.auditLog.createMany({
    data: [
      { userId: 'u-admin', action: 'VerificationApproved', entity: 'User u-doctor', createdAt: daysAgo(58) },
      { userId: 'u-admin', action: 'SpecialtyCreated', entity: 'Neurology', createdAt: daysAgo(40) },
    ],
  });
}

/**
 * PostgreSQL only: the demo rows are inserted with fixed ids, which does not move the
 * auto-increment sequences — move them past the highest id so new rows don't collide.
 * (SQLite needs nothing: it always continues after the highest id.)
 */
async function resetSequences() {
  if (!String(process.env.DATABASE_URL).startsWith('postgres')) return;
  const tables = await prisma.$queryRaw`
    SELECT c.table_name AS t FROM information_schema.columns c
    WHERE c.table_schema = current_schema() AND c.column_name = 'id' AND c.column_default LIKE 'nextval%'`;
  for (const { t } of tables)
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"${t}"', 'id'), COALESCE((SELECT MAX(id) FROM "${t}"), 0) + 1, false)`,
    );
  console.log(`   PostgreSQL sequences reset for ${tables.length} tables`);
}

async function main() {
  console.log('Seeding Hakeem demo data…');
  await wipe();
  await catalog();
  await people();
  await activity();
  await resetSequences();
  const counts = {
    facilities: await prisma.facility.count(),
    doctors: await prisma.doctor.count(),
    medicines: await prisma.medicine.count(),
    inventory: await prisma.inventoryItem.count(),
    users: await prisma.user.count(),
    appointments: await prisma.appointment.count(),
  };
  console.log('✅ Done:', counts);
  console.log(`   Demo accounts: patient@ / doctor@ / facility@ / pharmacist@ / lab@ / admin@hakeem.demo — password ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
