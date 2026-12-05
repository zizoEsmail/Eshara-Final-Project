/**
 * Pharmacist, lab manager and facility manager dashboards (/manage/*).
 * Every action checks the role AND that the facility belongs to the user's organization.
 */
import { Router } from 'express';
import path from 'node:path';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { handler } from '../../lib/http.js';
import { audit, notify, L } from '../../lib/activity.js';
import { requireApproved, requireAuth, requireRole } from '../../middleware/auth.js';
import { assertValidUploads, displayName, removeFiles, sendPrivateFile, uploader } from '../../lib/files.js';
import {
  facilityInclude,
  facilityShape,
  inventoryShape,
  labOrderInclude,
  labOrderShape,
  labTestShape,
  loadAppointments,
  loadDoctors,
  loadFacilities,
  medicineShape,
  nameOf,
  reservationShape,
  verificationShape,
} from '../../lib/shapes.js';
import { expireReservations, releaseReservation } from '../patient/patient.routes.js';
import { branchInput, createFacility } from '../../lib/branch.js';

export const manageRoutes = Router();
manageRoutes.use('/manage', requireAuth);
// providers must be approved before managing anything (their own verification status stays readable)
manageRoutes.use('/manage', (req, res, next) => (req.path === '/verification' ? next() : requireApproved(req, res, next)));
const resultUpload = uploader('lab-results', 1);

const id = z.coerce.number().int().positive();
const invalid = (msg) => new ApiError(422, 'INVALID', msg);
const pharmacist = requireRole('Pharmacist');
const labManager = requireRole('LabManager');
const facilityManager = requireRole('FacilityManager');

/** Facilities of the signed-in provider's organizations (optionally one type). */
async function ownFacilities(req, type) {
  const orgs = req.user.organizationIds ?? [];
  if (!orgs.length) return [];
  return loadFacilities({ organizationId: { in: orgs }, ...(type ? { type } : {}) });
}
async function assertOwnFacility(req, facilityId, type) {
  const own = await ownFacilities(req, type);
  if (!own.some((f) => f.id === facilityId)) throw ApiError.forbidden();
}

// ═════════════ Pharmacist ═════════════
const RES_FLOW = { Pending: ['Ready', 'Cancelled'], Ready: ['Collected', 'Cancelled'] };
const RES_MSG = {
  Ready: L('Your medicine is ready for pickup.', 'دواؤك جاهز للاستلام.'),
  Collected: L('Reservation collected. Thank you!', 'تم استلام الحجز. شكراً لك!'),
  Cancelled: L('Your reservation was cancelled by the pharmacy.', 'تم إلغاء حجزك من الصيدلية.'),
};

manageRoutes.get('/manage/pharmacies', pharmacist, handler(async (req, res) => res.json(await ownFacilities(req, 'Pharmacy'))));

manageRoutes.get(
  '/manage/pharmacies/:id/inventory',
  pharmacist,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId, 'Pharmacy');
    const rows = await prisma.inventoryItem.findMany({ where: { facilityId }, include: { medicine: true }, orderBy: { id: 'asc' } });
    res.json(rows.map((i) => ({ ...inventoryShape(i), medicine: medicineShape(i.medicine) })));
  }),
);

manageRoutes.put(
  '/manage/inventory/:id',
  pharmacist,
  handler(async (req, res) => {
    const inv = await prisma.inventoryItem.findUnique({ where: { id: id.parse(req.params.id) } });
    if (!inv) throw ApiError.notFound('Item not found');
    await assertOwnFacility(req, inv.facilityId, 'Pharmacy');
    const { quantity, price } = z.object({ quantity: z.number().int().min(0).max(100000), price: z.number().int().positive().max(1000000) }).parse(req.body);
    if (quantity < inv.reservedQuantity) throw invalid(`Quantity cannot be below reserved (${inv.reservedQuantity})`);
    res.json(inventoryShape(await prisma.inventoryItem.update({ where: { id: inv.id }, data: { quantity, price } })));
  }),
);

manageRoutes.post(
  '/manage/pharmacies/:id/inventory',
  pharmacist,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId, 'Pharmacy');
    const input = z.object({ medicineId: id, quantity: z.number().int().min(0).max(100000), price: z.number().int().positive().max(1000000) }).parse(req.body);
    if (await prisma.inventoryItem.findUnique({ where: { facilityId_medicineId: { facilityId, medicineId: input.medicineId } } }))
      throw ApiError.conflict('DUPLICATE', 'Already listed');
    res.status(201).json(inventoryShape(await prisma.inventoryItem.create({ data: { facilityId, ...input } })));
  }),
);

manageRoutes.get(
  '/manage/reservations',
  pharmacist,
  handler(async (req, res) => {
    await expireReservations();
    const ids = (await ownFacilities(req, 'Pharmacy')).map((f) => f.id);
    const rows = await prisma.reservation.findMany({
      where: { facilityId: { in: ids } },
      include: { medicine: true, patient: { select: { fullNameEn: true, fullNameAr: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(rows.map((r) => ({ ...reservationShape(r), medicine: medicineShape(r.medicine), patientName: nameOf(r.patient) })));
  }),
);

manageRoutes.post(
  '/manage/reservations/:id/status',
  pharmacist,
  handler(async (req, res) => {
    const r = await prisma.reservation.findUnique({ where: { id: id.parse(req.params.id) } });
    if (!r) throw ApiError.notFound('Reservation not found');
    await assertOwnFacility(req, r.facilityId, 'Pharmacy');
    const { status } = z.object({ status: z.string() }).parse(req.body);
    if (!(RES_FLOW[r.status] ?? []).includes(status)) throw invalid(`Cannot move from ${r.status} to ${status}`);
    let u;
    if (status === 'Collected' || status === 'Cancelled') {
      u = await releaseReservation(r, status, { collected: status === 'Collected' });
    } else {
      const changed = await prisma.reservation.updateMany({ where: { id: r.id, status: r.status }, data: { status } });
      u = changed.count === 1 ? await prisma.reservation.findUnique({ where: { id: r.id } }) : null;
    }
    if (!u) throw ApiError.conflict('STALE_STATE', 'This reservation was changed (or expired) — refresh');
    await notify(r.patientId, 'Reservation', L('Reservation update', 'تحديث على حجزك'), RES_MSG[status], '/patient/reservations');
    res.json(reservationShape(u));
  }),
);

manageRoutes.get(
  '/manage/alternatives',
  pharmacist,
  handler(async (req, res) => {
    const rows = await prisma.medicineAlternative.findMany({ include: { medicine: true, alternative: true } });
    const seen = new Set();
    const pairs = [];
    for (const a of rows) {
      const k = [a.medicineId, a.alternativeId].sort((x, y) => x - y).join('-');
      if (seen.has(k)) continue;
      seen.add(k);
      pairs.push({ medicineId: a.medicineId, alternativeId: a.alternativeId, verified: a.verified, medicine: medicineShape(a.medicine), alternative: medicineShape(a.alternative) });
    }
    res.json(pairs);
  }),
);

/** A pharmacist records a reviewed alternative: same active ingredient and strength only. */
manageRoutes.post(
  '/manage/alternatives',
  pharmacist,
  handler(async (req, res) => {
    const { medicineId, alternativeId } = z.object({ medicineId: id, alternativeId: id }).parse(req.body);
    const [a, b] = await Promise.all([prisma.medicine.findUnique({ where: { id: medicineId } }), prisma.medicine.findUnique({ where: { id: alternativeId } })]);
    if (!a || !b || a.id === b.id) throw invalid('Choose two different medicines');
    if (a.genericName !== b.genericName || a.strength !== b.strength) throw new ApiError(422, 'NOT_EQUIVALENT', 'Different active ingredient or strength');
    if (await prisma.medicineAlternative.findUnique({ where: { medicineId_alternativeId: { medicineId: a.id, alternativeId: b.id } } }))
      throw ApiError.conflict('DUPLICATE', 'Already exists');
    await prisma.medicineAlternative.createMany({
      data: [
        { medicineId: a.id, alternativeId: b.id, verified: true },
        { medicineId: b.id, alternativeId: a.id, verified: true },
      ],
    });
    res.status(201).json(true);
  }),
);

manageRoutes.put(
  '/manage/alternatives',
  pharmacist,
  handler(async (req, res) => {
    const { medicineId, alternativeId, verified } = z.object({ medicineId: id, alternativeId: id, verified: z.boolean() }).parse(req.body);
    await prisma.medicineAlternative.updateMany({
      where: { OR: [{ medicineId, alternativeId }, { medicineId: alternativeId, alternativeId: medicineId }] },
      data: { verified },
    });
    res.json(true);
  }),
);

// ═════════════ Lab manager ═════════════
const LAB_FLOW = { Requested: ['SampleCollected', 'Cancelled'], SampleCollected: ['Processing'], Processing: ['Ready'] };

manageRoutes.get('/manage/labs', labManager, handler(async (req, res) => res.json(await ownFacilities(req, 'Laboratory'))));

manageRoutes.get(
  '/manage/labs/:id/tests',
  labManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId, 'Laboratory');
    const [tests, offered] = await Promise.all([prisma.labTest.findMany({ orderBy: { id: 'asc' } }), prisma.facilityLabTest.findMany({ where: { facilityId } })]);
    res.json(
      tests.map((test) => {
        const row = offered.find((o) => o.testId === test.id);
        return { test: labTestShape(test), offered: Boolean(row), price: row?.price ?? 0, turnaroundHours: row?.turnaroundHours ?? 24, homeCollection: row?.homeCollection ?? false };
      }),
    );
  }),
);

manageRoutes.put(
  '/manage/labs/:id/tests/:testId',
  labManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    const testId = id.parse(req.params.testId);
    await assertOwnFacility(req, facilityId, 'Laboratory');
    const input = z
      .object({ offered: z.boolean(), price: z.number().int().min(0).max(1000000), turnaroundHours: z.number().int().min(0).max(720), homeCollection: z.boolean() })
      .parse(req.body);
    if (!input.offered) {
      await prisma.facilityLabTest.deleteMany({ where: { facilityId, testId } });
      return res.json({ facilityId, testId, ...input });
    }
    if (!(input.price > 0) || !(input.turnaroundHours > 0)) throw invalid('Price and turnaround must be positive');
    const data = { price: input.price, turnaroundHours: input.turnaroundHours, homeCollection: input.homeCollection };
    const row = await prisma.facilityLabTest.upsert({
      where: { facilityId_testId: { facilityId, testId } },
      create: { facilityId, testId, ...data },
      update: data,
    });
    res.json({ ...row, isActive: true });
  }),
);

manageRoutes.get(
  '/manage/lab-orders',
  labManager,
  handler(async (req, res) => {
    const ids = (await ownFacilities(req, 'Laboratory')).map((f) => f.id);
    const rows = await prisma.labOrder.findMany({
      where: { facilityId: { in: ids } },
      include: { ...labOrderInclude, items: { include: { test: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(rows.map((o) => ({ ...labOrderShape(o), tests: o.items.map((i) => labTestShape(i.test)) })));
  }),
);

async function ownLabOrder(req) {
  const o = await prisma.labOrder.findUnique({ where: { id: id.parse(req.params.id) } });
  if (!o) throw ApiError.notFound('Order not found');
  await assertOwnFacility(req, o.facilityId, 'Laboratory');
  return o;
}

manageRoutes.post(
  '/manage/lab-orders/:id/status',
  labManager,
  handler(async (req, res) => {
    const o = await ownLabOrder(req);
    const { status } = z.object({ status: z.string() }).parse(req.body);
    // "Ready" is only reached by releasing a result
    if (!(LAB_FLOW[o.status] ?? []).includes(status) || status === 'Ready') throw invalid(`Cannot move from ${o.status} to ${status}`);
    const changed = await prisma.labOrder.updateMany({ where: { id: o.id, status: o.status }, data: { status } });
    if (changed.count !== 1) throw ApiError.conflict('STALE_STATE', 'This order was changed by someone else — refresh');
    const u = await prisma.labOrder.findUnique({ where: { id: o.id }, include: labOrderInclude });
    await notify(
      o.patientId, 'LabResult', L('Lab order update', 'تحديث على طلب التحاليل'),
      status === 'Cancelled' ? L('Your lab order was cancelled.', 'تم إلغاء طلب التحاليل.') : L('Your sample status was updated.', 'تم تحديث حالة العينة.'),
      '/patient/lab-results',
    );
    res.json(labOrderShape(u));
  }),
);

manageRoutes.post(
  '/manage/lab-orders/:id/results',
  labManager,
  resultUpload.single('file'),
  handler(async (req, res) => {
    const files = req.file ? [req.file] : [];
    let u;
    try {
      const o = await ownLabOrder(req);
      if (o.status !== 'Processing') throw invalid('Result can be released after processing');
      if (!req.file) throw ApiError.badRequest('Attach the result file (PDF, JPG or PNG, max 5 MB)');
      assertValidUploads(files);
      const { summary } = z.object({ summary: z.string().trim().max(2000).default('') }).parse(req.body ?? {});
      // the original name is display text only; the stored file has a random name
      const shownName = displayName(req.file);
      const changed = await prisma.labOrder.updateMany({
        where: { id: o.id, status: 'Processing' },
        data: { status: 'Ready', resultFileName: shownName, resultFileKey: req.file.filename, resultSummaryEn: summary, resultSummaryAr: summary, resultReleasedAt: new Date() },
      });
      if (changed.count !== 1) throw ApiError.conflict('STALE_STATE', 'This order was changed by someone else — refresh');
      u = await prisma.labOrder.findUnique({ where: { id: o.id }, include: labOrderInclude });
    } catch (e) {
      removeFiles(files);
      throw e;
    }
    const o = u;
    await notify(o.patientId, 'LabResult', L('Lab results ready', 'نتائج التحاليل جاهزة'), L('Your results are available in Hakeem.', 'نتائجك متاحة الآن على حكيم.'), '/patient/lab-results');
    res.json(labOrderShape(u));
  }),
);

/** The lab that owns the order can re-download the released file. */
manageRoutes.get(
  '/manage/lab-orders/:id/result',
  labManager,
  handler(async (req, res) => {
    const o = await ownLabOrder(req);
    if (!o.resultFileKey) throw ApiError.notFound('Result not found');
    sendPrivateFile(res, 'lab-results', o.resultFileKey, o.resultFileName ?? o.resultFileKey);
  }),
);

// ═════════════ Facility manager ═════════════

/**
 * A verified provider adds a branch to their own organisation.
 * The role decides the type: Pharmacist → Pharmacy, LabManager → Laboratory,
 * FacilityManager → Hospital or Clinic. New branches start with 09:00–22:00 every day.
 */
const BRANCH_TYPES = { Pharmacist: ['Pharmacy'], LabManager: ['Laboratory'], FacilityManager: ['Hospital', 'Clinic'] };
manageRoutes.post(
  '/manage/facilities',
  requireRole('FacilityManager', 'Pharmacist', 'LabManager'),
  handler(async (req, res) => {
    const allowed = [...new Set(req.user.roles.flatMap((r) => BRANCH_TYPES[r] ?? []))];
    const input = branchInput.parse(req.body);
    const type = input.type ?? allowed[0];
    if (!allowed.includes(type)) throw ApiError.forbidden('Your role cannot create this type of facility');
    const organizationId = req.user.organizationIds?.[0];
    if (!organizationId) throw ApiError.forbidden('No organization linked to your account');
    const f = await createFacility(prisma, organizationId, type, input);
    await audit(req.user.id, 'FacilityCreated', `${f.nameEn} (#${f.id})`);
    res.status(201).json(facilityShape(f));
  }),
);
const loc = z.object({ en: z.string().trim().max(200), ar: z.string().trim().max(200) });

manageRoutes.get('/manage/facilities', facilityManager, handler(async (req, res) => res.json(await ownFacilities(req))));

manageRoutes.put(
  '/manage/facilities/:id',
  facilityManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId);
    const p = z.object({ name: loc, address: loc.optional(), phone: z.string().trim().min(3).max(30), description: loc.optional() }).parse(req.body);
    if (!p.name.en || !p.name.ar) throw invalid('Name and phone are required');
    const f = await prisma.facility.update({
      where: { id: facilityId },
      data: {
        nameEn: p.name.en, nameAr: p.name.ar, phone: p.phone,
        ...(p.address ? { addressEn: p.address.en, addressAr: p.address.ar } : {}),
        ...(p.description ? { descriptionEn: p.description.en, descriptionAr: p.description.ar } : {}),
      },
      include: facilityInclude,
    });
    res.json(facilityShape(f));
  }),
);

manageRoutes.put(
  '/manage/facilities/:id/hours',
  facilityManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId);
    const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
    const { is24Hours, hours } = z
      .object({
        is24Hours: z.boolean(),
        hours: z.array(z.object({ dayOfWeek: z.number().int().min(0).max(6), open: hhmm, close: hhmm, isClosed: z.boolean().optional() })).max(7),
      })
      .parse(req.body);
    for (const h of hours) if (!h.isClosed && h.open === h.close) throw invalid('Opening and closing times must differ');
    if (new Set(hours.map((h) => h.dayOfWeek)).size !== hours.length) throw invalid('Each day can appear once');
    await prisma.$transaction([
      prisma.facilityHour.deleteMany({ where: { facilityId } }),
      prisma.facility.update({
        where: { id: facilityId },
        data: { is24Hours, hours: { create: hours.map((h) => ({ dayOfWeek: h.dayOfWeek, open: h.open, close: h.close, isClosed: Boolean(h.isClosed) })) } },
      }),
    ]);
    res.json(true);
  }),
);

manageRoutes.post(
  '/manage/facilities/:id/departments',
  facilityManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId);
    const { name } = z.object({ name: z.object({ en: z.string().trim().min(2).max(100), ar: z.string().trim().min(2).max(100) }) }).parse(req.body);
    const existing = await prisma.department.findMany({ where: { facilityId } });
    if (existing.some((d) => d.nameEn.toLowerCase() === name.en.toLowerCase())) throw ApiError.conflict('DUPLICATE', 'Department exists');
    await prisma.department.create({ data: { facilityId, nameEn: name.en, nameAr: name.ar } });
    res.status(201).json(facilityShape(await prisma.facility.findUnique({ where: { id: facilityId }, include: facilityInclude })));
  }),
);

manageRoutes.delete(
  '/manage/facilities/:id/departments/:depId',
  facilityManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId);
    const depId = id.parse(req.params.depId);
    await prisma.assignment.updateMany({ where: { departmentId: depId }, data: { departmentId: null } });
    await prisma.department.deleteMany({ where: { id: depId, facilityId } });
    res.json(facilityShape(await prisma.facility.findUnique({ where: { id: facilityId }, include: facilityInclude })));
  }),
);

manageRoutes.get(
  '/manage/doctors',
  facilityManager,
  handler(async (req, res) => {
    const own = await ownFacilities(req);
    const ids = own.map((f) => f.id);
    const doctors = await loadDoctors({ assignments: { some: { facilityId: { in: ids }, isActive: true } } });
    const rows = [];
    for (const d of doctors)
      for (const a of d.assignments) if (ids.includes(a.facilityId)) rows.push({ doctor: d, assignment: a, facility: own.find((f) => f.id === a.facilityId) });
    res.json(rows);
  }),
);

manageRoutes.post(
  '/manage/facilities/:id/doctors',
  facilityManager,
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    await assertOwnFacility(req, facilityId);
    const { doctorId, consultationFee } = z.object({ doctorId: id, consultationFee: z.number().int().positive().max(100000) }).parse(req.body);
    const d = await prisma.doctor.findFirst({ where: { id: doctorId, verified: true } });
    if (!d) throw ApiError.notFound('Doctor not found');
    const existing = await prisma.assignment.findUnique({ where: { doctorId_facilityId: { doctorId, facilityId } } });
    if (existing?.isActive) throw ApiError.conflict('DUPLICATE', 'Already assigned');
    if (existing) await prisma.assignment.update({ where: { id: existing.id }, data: { isActive: true, consultationFee } });
    else await prisma.assignment.create({ data: { doctorId, facilityId, consultationFee, slotMinutes: 20 } });
    res.status(201).json(true);
  }),
);

manageRoutes.delete(
  '/manage/assignments/:id',
  facilityManager,
  handler(async (req, res) => {
    const a = await prisma.assignment.findUnique({ where: { id: id.parse(req.params.id) } });
    if (!a || !a.isActive) throw ApiError.notFound('Assignment not found');
    await assertOwnFacility(req, a.facilityId);
    const upcoming = await prisma.appointment.count({ where: { assignmentId: a.id, status: 'Confirmed', start: { gt: new Date() } } });
    if (upcoming) throw ApiError.conflict('HAS_BOOKINGS', 'Doctor has upcoming bookings here');
    // keep history (past appointments point to it) — just deactivate
    await prisma.assignment.update({ where: { id: a.id }, data: { isActive: false } });
    res.json(true);
  }),
);

manageRoutes.get(
  '/manage/appointments',
  facilityManager,
  handler(async (req, res) => {
    const ids = (await ownFacilities(req)).map((f) => f.id);
    res.json(await loadAppointments({ facilityId: { in: ids } }, { start: 'desc' }));
  }),
);

manageRoutes.get(
  '/manage/verification',
  requireRole('FacilityManager', 'Doctor', 'Pharmacist', 'LabManager'),
  handler(async (req, res) => {
    const rows = await prisma.verificationRequest.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
    res.json(rows.map(verificationShape));
  }),
);
