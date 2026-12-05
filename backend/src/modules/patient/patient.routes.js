/** Signed-in user endpoints: appointments, reservations, favorites, notifications, prescriptions, lab orders, reviews. */
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { handler } from '../../lib/http.js';
import { notify, L } from '../../lib/activity.js';
import { computeSlots, isFacilityOpen } from '../../lib/availability.js';
import { DEFAULT_ORIGIN, distanceKm } from '../../lib/geo.js';
import { startOfDay } from '../../lib/time.js';
import { isUniqueViolation, slotKeyFor, withDoctorLock } from '../../lib/booking.js';
import path from 'node:path';
import { areaDir, assertValidUploads, displayName, removeFiles, sendPrivateFile, uploader } from '../../lib/files.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import {
  appointmentInclude,
  appointmentShape,
  labOrderInclude,
  labOrderShape,
  labTestShape,
  loadAppointments,
  loadDoctors,
  loadFacilities,
  medicineShape,
  notificationShape,
  prescriptionInclude,
  prescriptionShape,
  reservationShape,
  doctorShape,
  doctorInclude,
  facilityShape,
  facilityInclude,
} from '../../lib/shapes.js';

export const patientRoutes = Router();
// Public GET /reviews is answered earlier by the public router; everything here needs a signed-in user.
patientRoutes.use(
  ['/appointments', '/reservations', '/favorites', '/notifications', '/prescriptions', '/lab-orders', '/reviews'],
  requireAuth,
);

const id = z.coerce.number().int().positive();
const RESERVATION_HOLD_HOURS = 24;
const ACTIVE_RES = ['Pending', 'Ready'];
const patientOnly = requireRole('Patient');

/** Release expired reservations back to stock. */
export async function expireReservations() {
  const expired = await prisma.reservation.findMany({ where: { status: { in: ACTIVE_RES }, expiresAt: { lt: new Date() } } });
  for (const r of expired) await releaseReservation(r, 'Expired');
}

/**
 * Moves an active reservation to a final state and gives its units back — exactly once.
 * The status change is conditional (only if still active), so two requests racing
 * (e.g. the expiry job and a cancel) can never release the same stock twice.
 * `collected` also removes the units from the shelf quantity.
 */
export async function releaseReservation(r, status, { collected = false } = {}) {
  // 1) claim the state change atomically — only one caller can win it
  const changed = await prisma.reservation.updateMany({ where: { id: r.id, status: { in: ACTIVE_RES } }, data: { status } });
  if (changed.count !== 1) return null;
  // 2) give the units back in ONE SQL statement (never below zero; works on SQLite and PostgreSQL)
  const q = r.quantity;
  if (collected)
    await prisma.$executeRaw`UPDATE "InventoryItem"
      SET "reservedQuantity" = CASE WHEN "reservedQuantity" >= ${q} THEN "reservedQuantity" - ${q} ELSE 0 END,
          "quantity" = CASE WHEN "quantity" >= ${q} THEN "quantity" - ${q} ELSE 0 END
      WHERE "id" = ${r.inventoryId}`;
  else
    await prisma.$executeRaw`UPDATE "InventoryItem"
      SET "reservedQuantity" = CASE WHEN "reservedQuantity" >= ${q} THEN "reservedQuantity" - ${q} ELSE 0 END
      WHERE "id" = ${r.inventoryId}`;
  return prisma.reservation.findUnique({ where: { id: r.id } });
}

/**
 * Holds `quantity` units of one stock row for a patient and writes the reservation.
 * No overselling, even with many requests at the same moment: the stock check and the hold are ONE
 * SQL statement, so the database applies them one after another and refuses once stock runs out.
 */
async function holdStock(inv, quantity, patientId) {
  const held = await prisma.$executeRaw`UPDATE "InventoryItem"
    SET "reservedQuantity" = "reservedQuantity" + ${quantity}
    WHERE "id" = ${inv.id} AND "quantity" - "reservedQuantity" >= ${quantity}`;
  if (held !== 1) {
    const now = await prisma.inventoryItem.findUnique({ where: { id: inv.id } });
    throw ApiError.conflict('INSUFFICIENT_STOCK', `Only ${Math.max(0, now.quantity - now.reservedQuantity)} available`);
  }
  try {
    return await prisma.reservation.create({
      data: {
        inventoryId: inv.id,
        medicineId: inv.medicineId,
        facilityId: inv.facilityId,
        patientId,
        quantity,
        unitPrice: inv.price,
        expiresAt: new Date(Date.now() + RESERVATION_HOLD_HOURS * 3600_000),
      },
    });
  } catch (e) {
    // give the held units back if the reservation row could not be written
    await prisma.$executeRaw`UPDATE "InventoryItem" SET "reservedQuantity" = "reservedQuantity" - ${quantity} WHERE "id" = ${inv.id}`;
    throw e;
  }
}

/** The requested start must be a currently free, computed slot (server-side check). */
async function assertSlotFree(assignmentId, start, ignoreAppointmentId) {
  const row = await prisma.assignment.findFirst({ where: { id: assignmentId, isActive: true } });
  if (!row) throw ApiError.notFound('Assignment not found');
  const [doctor] = await loadDoctors({ id: row.doctorId, verified: true });
  if (!doctor) throw ApiError.notFound('Doctor not found');
  const assignment = doctor.assignments.find((a) => a.id === assignmentId);
  const facilities = await loadFacilities();
  const facility = facilities.find((f) => f.id === assignment.facilityId);
  if (!facility || facility.status === 'Suspended') throw ApiError.notFound('Facility not found');
  const others = (await loadAppointments({ doctorId: doctor.id, status: { in: ['Confirmed', 'CheckedIn', 'InProgress'] } })).filter(
    (a) => a.id !== ignoreAppointmentId,
  );
  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) throw ApiError.badRequest('Invalid start time');
  const slots = computeSlots(assignment, startOfDay(startDate), facility, facilities, others);
  const slot = slots.find((s) => s.start === startDate.toISOString());
  if (!slot || !slot.available) throw ApiError.conflict('APPOINTMENT_CONFLICT', 'This time is no longer available');
  return { doctor, assignment, slot };
}

// ───── appointments ─────
patientRoutes.get(
  '/appointments',
  handler(async (req, res) => {
    const items = await loadAppointments({ patientId: req.user.id }, { start: 'desc' });
    res.json({ items, total: items.length });
  }),
);

patientRoutes.post(
  '/appointments',
  patientOnly,
  handler(async (req, res) => {
    const input = z.object({ assignmentId: id, start: z.string().datetime(), notes: z.string().max(500).optional() }).parse(req.body);
    const row = await prisma.assignment.findFirst({ where: { id: input.assignmentId, isActive: true } });
    if (!row) throw ApiError.notFound('Assignment not found');
    const { a, doctor } = await withDoctorLock(row.doctorId, async () => {
      const { doctor, assignment, slot } = await assertSlotFree(input.assignmentId, input.start);
      try {
        const a = await prisma.appointment.create({
          data: {
            assignmentId: assignment.id,
            doctorId: doctor.id,
            facilityId: assignment.facilityId,
            patientId: req.user.id,
            start: new Date(slot.start),
            end: new Date(slot.end),
            status: 'Confirmed',
            fee: assignment.consultationFee,
            slotKey: slotKeyFor(doctor.id, slot.start),
          },
          include: appointmentInclude,
        });
        return { a, doctor };
      } catch (e) {
        if (isUniqueViolation(e)) throw ApiError.conflict('APPOINTMENT_CONFLICT', 'This time is no longer available');
        throw e;
      }
    });
    await notify(req.user.id, 'Appointment', L('Appointment confirmed', 'تم تأكيد الموعد'),
      L(`Your appointment with Dr. ${doctor.name.en} is confirmed.`, `تم تأكيد موعدك مع د. ${doctor.name.ar}.`), '/patient/appointments');
    res.status(201).json(appointmentShape(a));
  }),
);

async function ownAppointment(req) {
  const a = await prisma.appointment.findFirst({ where: { id: id.parse(req.params.id), patientId: req.user.id } });
  if (!a) throw ApiError.notFound('Appointment not found');
  return a;
}

patientRoutes.post(
  '/appointments/:id/cancel',
  handler(async (req, res) => {
    const a = await ownAppointment(req);
    if (a.status !== 'Confirmed') throw new ApiError(422, 'INVALID_STATE', 'Only confirmed appointments can be cancelled');
    const { reason } = z.object({ reason: z.string().max(300).optional() }).parse(req.body ?? {});
    const u = await prisma.appointment.update({
      where: { id: a.id },
      data: { status: 'Cancelled', cancelReason: reason ?? null, slotKey: null },
      include: appointmentInclude,
    });
    await notify(req.user.id, 'Appointment', L('Appointment cancelled', 'تم إلغاء الموعد'), L('Your appointment was cancelled.', 'تم إلغاء موعدك.'), '/patient/appointments');
    res.json(appointmentShape(u));
  }),
);

patientRoutes.post(
  '/appointments/:id/reschedule',
  handler(async (req, res) => {
    const a = await ownAppointment(req);
    if (a.status !== 'Confirmed') throw new ApiError(422, 'INVALID_STATE', 'Only confirmed appointments can be rescheduled');
    const { start } = z.object({ start: z.string().datetime() }).parse(req.body);
    const u = await withDoctorLock(a.doctorId, async () => {
      const { slot } = await assertSlotFree(a.assignmentId, start, a.id);
      try {
        return await prisma.appointment.update({
          where: { id: a.id },
          data: { start: new Date(slot.start), end: new Date(slot.end), slotKey: slotKeyFor(a.doctorId, slot.start) },
          include: appointmentInclude,
        });
      } catch (e) {
        if (isUniqueViolation(e)) throw ApiError.conflict('APPOINTMENT_CONFLICT', 'This time is no longer available');
        throw e;
      }
    });
    await notify(req.user.id, 'Appointment', L('Appointment rescheduled', 'تم تغيير موعدك'), L('Your appointment time has changed.', 'تم تغيير وقت موعدك.'), '/patient/appointments');
    res.json(appointmentShape(u));
  }),
);

// ───── medicine reservations ─────
patientRoutes.get(
  '/reservations',
  handler(async (req, res) => {
    await expireReservations();
    const rows = await prisma.reservation.findMany({ where: { patientId: req.user.id }, orderBy: { createdAt: 'desc' } });
    res.json({ items: rows.map(reservationShape), total: rows.length });
  }),
);

patientRoutes.post(
  '/reservations',
  patientOnly,
  handler(async (req, res) => {
    const { inventoryId, quantity } = z.object({ inventoryId: id, quantity: z.number().int().min(1).max(20) }).parse(req.body);
    await expireReservations();
    const inv = await prisma.inventoryItem.findUnique({ where: { id: inventoryId }, include: { medicine: true, facility: true } });
    if (!inv || inv.facility.status === 'Suspended' || !inv.facility.verified || inv.facility.type !== 'Pharmacy')
      throw ApiError.notFound('Inventory item not found');
    const created = await holdStock(inv, quantity, req.user.id);
    const r = { created, med: inv.medicine };
    await notify(req.user.id, 'Reservation', L('Medicine reserved', 'تم حجز الدواء'),
      L(`${quantity} × ${r.med.nameEn} reserved for 24 hours.`, `تم حجز ${quantity} × ${r.med.nameAr} لمدة ٢٤ ساعة.`), '/patient/reservations');
    res.status(201).json(reservationShape(r.created));
  }),
);

patientRoutes.post(
  '/reservations/:id/cancel',
  handler(async (req, res) => {
    const r = await prisma.reservation.findFirst({ where: { id: id.parse(req.params.id), patientId: req.user.id } });
    if (!r) throw ApiError.notFound('Reservation not found');
    if (!ACTIVE_RES.includes(r.status)) throw new ApiError(422, 'INVALID_STATE', 'Reservation is not active');
    const u = await releaseReservation(r, 'Cancelled');
    if (!u) throw new ApiError(422, 'INVALID_STATE', 'Reservation is not active');
    res.json(reservationShape(u));
  }),
);

// ───── favorites ─────
patientRoutes.get(
  '/favorites',
  handler(async (req, res) => {
    const rows = await prisma.favorite.findMany({ where: { userId: req.user.id } });
    res.json(rows.map((f) => ({ id: f.id, userId: f.userId, ...(f.doctorId ? { doctorId: f.doctorId } : {}), ...(f.facilityId ? { facilityId: f.facilityId } : {}) })));
  }),
);

patientRoutes.post(
  '/favorites/toggle',
  handler(async (req, res) => {
    const t = z
      .object({ doctorId: id.optional(), facilityId: id.optional() })
      .refine((x) => Boolean(x.doctorId) !== Boolean(x.facilityId), 'Choose a doctor or a facility')
      .parse(req.body);
    const where = { userId: req.user.id, doctorId: t.doctorId ?? null, facilityId: t.facilityId ?? null };
    const existing = await prisma.favorite.findFirst({ where });
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } });
      return res.json({ isFavorite: false });
    }
    await prisma.favorite.create({ data: where });
    res.json({ isFavorite: true });
  }),
);

// ───── notifications ─────
patientRoutes.get(
  '/notifications',
  handler(async (req, res) => {
    const rows = await prisma.notification.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 200 });
    res.json({ items: rows.map(notificationShape), total: rows.length });
  }),
);
patientRoutes.post(
  '/notifications/read-all',
  handler(async (req, res) => {
    await prisma.notification.updateMany({ where: { userId: req.user.id }, data: { isRead: true } });
    res.status(204).end();
  }),
);
patientRoutes.post(
  '/notifications/:id/read',
  handler(async (req, res) => {
    await prisma.notification.updateMany({ where: { id: id.parse(req.params.id), userId: req.user.id }, data: { isRead: true } });
    res.status(204).end();
  }),
);

// ───── prescriptions ─────
patientRoutes.get(
  '/prescriptions',
  handler(async (req, res) => {
    const rows = await prisma.prescription.findMany({
      where: { patientId: req.user.id },
      include: { ...prescriptionInclude, items: { include: { medicine: true } }, doctor: { include: doctorInclude } },
      orderBy: { issuedAt: 'desc' },
    });
    const items = rows.map((p) => ({
      ...prescriptionShape(p),
      doctor: doctorShape(p.doctor),
      items: p.items.map((i) => ({ medicineId: i.medicineId, dosage: i.dosage, frequency: L(i.frequencyEn, i.frequencyAr), durationDays: i.durationDays, medicine: medicineShape(i.medicine) })),
    }));
    res.json({ items, total: items.length });
  }),
);

// ───── fill a whole prescription at one pharmacy ─────
async function ownPrescription(req) {
  const p = await prisma.prescription.findFirst({ where: { id: id.parse(req.params.id), patientId: req.user.id }, include: { items: true } });
  if (!p) throw ApiError.notFound('Prescription not found');
  return p;
}

/** Pharmacies ranked by how much of the prescription they have in stock now, then by distance. */
patientRoutes.get(
  '/prescriptions/:id/pharmacies',
  handler(async (req, res) => {
    const p = await ownPrescription(req);
    const q = z.object({ lat: z.coerce.number().min(-90).max(90).optional(), lng: z.coerce.number().min(-180).max(180).optional() }).parse(req.query);
    const origin = q.lat !== undefined && q.lng !== undefined ? { lat: q.lat, lng: q.lng } : DEFAULT_ORIGIN;
    const medIds = [...new Set(p.items.map((i) => i.medicineId))];
    const all = await loadFacilities();
    const pharmacies = all.filter((f) => f.type === 'Pharmacy' && f.verified && f.status !== 'Suspended');
    const stock = await prisma.inventoryItem.findMany({ where: { medicineId: { in: medIds }, facilityId: { in: pharmacies.map((f) => f.id) } } });
    const now = new Date();
    const rows = pharmacies
      .map((f) => {
        const available = stock
          .filter((s) => s.facilityId === f.id && s.quantity - s.reservedQuantity >= 1)
          .map((s) => ({ medicineId: s.medicineId, inventoryId: s.id, price: s.price }));
        return {
          facility: f,
          distanceKm: Math.round(distanceKm(origin, f.location) * 10) / 10,
          isOpenNow: isFacilityOpen(f, now, all),
          available,
          missing: medIds.filter((m) => !available.some((a) => a.medicineId === m)),
          total: available.reduce((s, a) => s + a.price, 0),
        };
      })
      .filter((r) => r.available.length > 0)
      .sort((a, b) => b.available.length - a.available.length || Number(b.isOpenNow) - Number(a.isOpenNow) || a.distanceKm - b.distanceKm)
      .slice(0, 10);
    res.json({ medicineIds: medIds, items: rows });
  }),
);

/** Reserves one pack of every prescribed medicine the chosen pharmacy has; reports what it couldn't. */
patientRoutes.post(
  '/prescriptions/:id/reserve',
  patientOnly,
  handler(async (req, res) => {
    const p = await ownPrescription(req);
    const { facilityId } = z.object({ facilityId: id }).parse(req.body);
    await expireReservations();
    const f = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!f || f.type !== 'Pharmacy' || f.status === 'Suspended' || !f.verified) throw ApiError.notFound('Pharmacy not found');
    const medIds = [...new Set(p.items.map((i) => i.medicineId))];
    const reserved = [];
    const missing = [];
    for (const medicineId of medIds) {
      const inv = await prisma.inventoryItem.findUnique({ where: { facilityId_medicineId: { facilityId, medicineId } } });
      if (!inv) {
        missing.push(medicineId);
        continue;
      }
      try {
        reserved.push(await holdStock(inv, 1, req.user.id));
      } catch (e) {
        if (e instanceof ApiError && e.code === 'INSUFFICIENT_STOCK') missing.push(medicineId);
        else throw e;
      }
    }
    if (!reserved.length) throw ApiError.conflict('INSUFFICIENT_STOCK', 'None of these medicines is available at this pharmacy now');
    await notify(req.user.id, 'Reservation', L('Prescription reserved', 'تم حجز الروشتة'),
      L(`${reserved.length} medicine(s) reserved at ${f.nameEn} for 24 hours.`, `تم حجز ${reserved.length} دواء في ${f.nameAr} لمدة ٢٤ ساعة.`), '/patient/reservations');
    res.status(201).json({ reserved: reserved.map(reservationShape), missing });
  }),
);

// ───── prescriptions the patient uploads (photo / PDF of a paper prescription) ─────
const docUpload = uploader('patient-docs', 1);
const docShape = (d) => ({ id: d.id, kind: d.kind, fileName: d.fileName, note: d.note ?? undefined, createdAt: d.createdAt.toISOString() });

patientRoutes.get(
  '/prescriptions/uploads',
  handler(async (req, res) => {
    const rows = await prisma.patientDocument.findMany({ where: { patientId: req.user.id }, orderBy: { createdAt: 'desc' } });
    res.json({ items: rows.map(docShape), total: rows.length });
  }),
);

patientRoutes.post(
  '/prescriptions/uploads',
  patientOnly,
  docUpload.single('file'),
  handler(async (req, res) => {
    const files = req.file ? [req.file] : [];
    try {
      if (!req.file) throw ApiError.badRequest('Attach a photo or PDF of the prescription (max 5 MB)');
      assertValidUploads(files);
      const { note } = z.object({ note: z.string().trim().max(300).optional() }).parse(req.body ?? {});
      if ((await prisma.patientDocument.count({ where: { patientId: req.user.id } })) >= 50) throw ApiError.conflict('LIMIT', 'You can keep up to 50 files');
      const d = await prisma.patientDocument.create({
        data: {
          patientId: req.user.id,
          fileKey: req.file.filename,
          fileName: displayName(req.file),
          note: note || null,
        },
      });
      res.status(201).json(docShape(d));
    } catch (e) {
      removeFiles(files);
      throw e;
    }
  }),
);

async function ownDocument(req) {
  const d = await prisma.patientDocument.findFirst({ where: { id: id.parse(req.params.id), patientId: req.user.id } });
  if (!d) throw ApiError.notFound('File not found');
  return d;
}

patientRoutes.get(
  '/prescriptions/uploads/:id/file',
  handler(async (req, res) => {
    const d = await ownDocument(req);
    sendPrivateFile(res, 'patient-docs', d.fileKey, d.fileName);
  }),
);

patientRoutes.delete(
  '/prescriptions/uploads/:id',
  handler(async (req, res) => {
    const d = await ownDocument(req);
    await prisma.patientDocument.delete({ where: { id: d.id } });
    removeFiles([{ path: path.join(areaDir('patient-docs'), d.fileKey) }]);
    res.status(204).end();
  }),
);

// ───── lab orders ─────
patientRoutes.get(
  '/lab-orders',
  handler(async (req, res) => {
    const rows = await prisma.labOrder.findMany({
      where: { patientId: req.user.id },
      include: { ...labOrderInclude, items: { include: { test: true } }, facility: { include: facilityInclude } },
      orderBy: { createdAt: 'desc' },
    });
    const items = rows.map((o) => ({ ...labOrderShape(o), facility: facilityShape(o.facility), tests: o.items.map((i) => labTestShape(i.test)) }));
    res.json({ items, total: items.length });
  }),
);

patientRoutes.post(
  '/lab-orders',
  patientOnly,
  handler(async (req, res) => {
    const input = z
      .object({
        facilityId: id,
        testIds: z.array(id).min(1, 'Choose at least one test').max(20),
        homeCollection: z.boolean().default(false),
        scheduledAt: z.string().datetime(),
        address: z.string().trim().max(300).optional(),
      })
      .parse(req.body);
    const lab = await prisma.facility.findUnique({ where: { id: input.facilityId } });
    if (!lab || lab.type !== 'Laboratory' || lab.status === 'Suspended' || !lab.verified) throw ApiError.notFound('Laboratory not found');
    const offered = await prisma.facilityLabTest.findMany({ where: { facilityId: input.facilityId } });
    const items = input.testIds.map((testId) => {
      const row = offered.find((t) => t.testId === testId);
      if (!row) throw new ApiError(422, 'NOT_OFFERED', 'Test not offered at this branch');
      if (input.homeCollection && !row.homeCollection) throw new ApiError(422, 'NO_HOME_COLLECTION', 'Home collection unavailable for this test');
      return { testId, price: row.price };
    });
    if (new Date(input.scheduledAt) <= new Date()) throw ApiError.badRequest('Choose a future time');
    if (input.homeCollection && !input.address) throw ApiError.badRequest('Address required');
    const o = await prisma.labOrder.create({
      data: {
        facilityId: input.facilityId,
        patientId: req.user.id,
        isHomeCollection: input.homeCollection,
        address: input.homeCollection ? input.address : null,
        scheduledAt: new Date(input.scheduledAt),
        items: { create: items },
      },
      include: labOrderInclude,
    });
    await notify(req.user.id, input.homeCollection ? 'HomeService' : 'LabResult', L('Lab request received', 'تم استلام طلب التحاليل'),
      L('The lab will confirm your appointment.', 'سيؤكد المعمل موعدك.'), input.homeCollection ? '/patient/home-services' : '/patient/lab-results');
    res.status(201).json(labOrderShape(o));
  }),
);

patientRoutes.post(
  '/lab-orders/:id/cancel',
  handler(async (req, res) => {
    const o = await prisma.labOrder.findFirst({ where: { id: id.parse(req.params.id), patientId: req.user.id } });
    if (!o) throw ApiError.notFound('Order not found');
    if (o.status !== 'Requested') throw new ApiError(422, 'INVALID_STATE', 'Only new requests can be cancelled');
    const u = await prisma.labOrder.update({ where: { id: o.id }, data: { status: 'Cancelled' }, include: labOrderInclude });
    res.json(labOrderShape(u));
  }),
);

/** The patient downloads their own released lab result (never another patient's). */
patientRoutes.get(
  '/lab-orders/:id/result',
  handler(async (req, res) => {
    const o = await prisma.labOrder.findFirst({ where: { id: id.parse(req.params.id), patientId: req.user.id } });
    if (!o || o.status !== 'Ready' || !o.resultFileKey) throw ApiError.notFound('Result not found');
    sendPrivateFile(res, 'lab-results', o.resultFileKey, o.resultFileName ?? o.resultFileKey);
  }),
);

// ───── reviews (patients review their own completed visits, once) ─────
patientRoutes.get(
  '/reviews/mine/appointment-ids',
  handler(async (req, res) => {
    const rows = await prisma.review.findMany({ where: { patientId: req.user.id, appointmentId: { not: null } }, select: { appointmentId: true } });
    res.json(rows.map((r) => r.appointmentId));
  }),
);

patientRoutes.post(
  '/reviews',
  patientOnly,
  handler(async (req, res) => {
    const input = z.object({ appointmentId: id, rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default('') }).parse(req.body);
    const a = await prisma.appointment.findFirst({ where: { id: input.appointmentId, patientId: req.user.id } });
    if (!a || a.status !== 'Completed') throw new ApiError(422, 'NOT_ELIGIBLE', 'Only completed visits can be reviewed');
    if (await prisma.review.findUnique({ where: { appointmentId: a.id } })) throw ApiError.conflict('ALREADY_REVIEWED', 'Already reviewed');
    const short = (full) => {
      const [first, second = ''] = full.split(' ');
      return `${first} ${second.charAt(0)}.`.trim();
    };
    const doctor = await prisma.doctor.findUnique({ where: { id: a.doctorId } });
    await prisma.$transaction([
      prisma.review.create({
        data: {
          appointmentId: a.id,
          doctorId: a.doctorId,
          patientId: req.user.id,
          patientNameEn: short(req.user.fullNameEn),
          patientNameAr: short(req.user.fullNameAr),
          rating: input.rating,
          comment: input.comment,
        },
      }),
      prisma.doctor.update({
        where: { id: a.doctorId },
        data: {
          rating: Math.round(((doctor.rating * doctor.reviewCount + input.rating) / (doctor.reviewCount + 1)) * 10) / 10,
          reviewCount: { increment: 1 },
        },
      }),
    ]);
    res.status(201).json(true);
  }),
);

/**
 * Rate a pharmacy, lab, hospital or clinic — only after really using it, once per facility:
 * pharmacy = a collected reservation, lab = a released result, hospital/clinic = a completed visit there.
 */
patientRoutes.get(
  '/reviews/mine/facility-ids',
  handler(async (req, res) => {
    const rows = await prisma.review.findMany({ where: { patientId: req.user.id, facilityId: { not: null } }, select: { facilityId: true } });
    res.json(rows.map((r) => r.facilityId));
  }),
);

patientRoutes.post(
  '/reviews/facility',
  patientOnly,
  handler(async (req, res) => {
    const input = z.object({ facilityId: id, rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default('') }).parse(req.body);
    const f = await prisma.facility.findUnique({ where: { id: input.facilityId } });
    if (!f) throw ApiError.notFound('Facility not found');
    const used =
      f.type === 'Pharmacy'
        ? await prisma.reservation.count({ where: { patientId: req.user.id, facilityId: f.id, status: 'Collected' } })
        : f.type === 'Laboratory'
          ? await prisma.labOrder.count({ where: { patientId: req.user.id, facilityId: f.id, status: 'Ready' } })
          : await prisma.appointment.count({ where: { patientId: req.user.id, facilityId: f.id, status: 'Completed' } });
    if (!used) throw new ApiError(422, 'NOT_ELIGIBLE', 'You can rate a place after using its service');
    if (await prisma.review.findFirst({ where: { patientId: req.user.id, facilityId: f.id } })) throw ApiError.conflict('ALREADY_REVIEWED', 'Already reviewed');
    const short = (full) => {
      const [first, second = ''] = full.split(' ');
      return `${first} ${second.charAt(0)}.`.trim();
    };
    await prisma.$transaction([
      prisma.review.create({
        data: {
          facilityId: f.id,
          patientId: req.user.id,
          patientNameEn: short(req.user.fullNameEn),
          patientNameAr: short(req.user.fullNameAr),
          rating: input.rating,
          comment: input.comment,
        },
      }),
      prisma.facility.update({
        where: { id: f.id },
        data: {
          rating: Math.round(((f.rating * f.reviewCount + input.rating) / (f.reviewCount + 1)) * 10) / 10,
          reviewCount: { increment: 1 },
        },
      }),
    ]);
    res.status(201).json(true);
  }),
);

patientRoutes.post(
  '/reviews/:id/report',
  handler(async (req, res) => {
    await prisma.review.updateMany({ where: { id: id.parse(req.params.id) }, data: { reported: true } });
    res.json(true);
  }),
);
