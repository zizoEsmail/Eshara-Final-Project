/** Doctor dashboard: profile/status, appointments & queue, schedules, prescriptions, reviews. */
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { handler } from '../../lib/http.js';
import { audit, notify, L } from '../../lib/activity.js';
import { branchInput, createFacility } from '../../lib/branch.js';
import { sendPrivateFile } from '../../lib/files.js';
import { dateKey, toMinutes } from '../../lib/time.js';
import { requireApproved, requireAuth, requireRole } from '../../middleware/auth.js';
import { slotKeyFor } from '../../lib/booking.js';
import {
  appointmentInclude,
  appointmentShape,
  assignmentShape,
  loadAppointments,
  loadDoctors,
  loadFacilities,
  facilityInclude,
  facilityShape,
  labOrderInclude,
  labOrderShape,
  labTestShape,
  medicineShape,
  doctorShape,
  doctorInclude,
  prescriptionInclude,
  prescriptionShape,
  reviewShape,
} from '../../lib/shapes.js';

export const doctorRoutes = Router();
doctorRoutes.use('/doctor', requireAuth, requireRole('Doctor'), requireApproved);

const id = z.coerce.number().int().positive();
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');
const invalid = (msg) => new ApiError(422, 'INVALID', msg);

async function myDoctor(req) {
  if (!req.user.doctorId) throw ApiError.notFound('Doctor profile not found — your account may still be under review');
  const [d] = await loadDoctors({ id: req.user.doctorId });
  if (!d) throw ApiError.notFound('Doctor profile not found');
  return d;
}

const APPT_FLOW = { Confirmed: ['CheckedIn', 'NoShow', 'Cancelled'], CheckedIn: ['InProgress', 'NoShow'], InProgress: ['Completed'] };
const APPT_MSG = {
  CheckedIn: L('You are checked in. Please wait to be called.', 'تم تسجيل حضورك. انتظر حتى يتم النداء عليك.'),
  InProgress: L('The doctor is ready for you now.', 'الطبيب جاهز لاستقبالك الآن.'),
  Completed: L('Your visit is complete. You can now rate it.', 'اكتملت زيارتك. يمكنك تقييمها الآن.'),
  NoShow: L('Your appointment was marked as missed.', 'تم تسجيل موعدك كغياب.'),
  Cancelled: L('Your appointment was cancelled by the clinic.', 'تم إلغاء موعدك من العيادة.'),
};
export async function setApptStatus(a, status) {
  if (!(APPT_FLOW[a.status] ?? []).includes(status)) throw invalid(`Cannot move from ${a.status} to ${status}`);
  // conditional on the current status: two clicks at once can't apply the same transition twice
  const changed = await prisma.appointment.updateMany({
    where: { id: a.id, status: a.status },
    data: { status, slotKey: slotKeyFor(a.doctorId, a.start, status) },
  });
  if (changed.count !== 1) throw ApiError.conflict('STALE_STATE', 'This appointment was changed by someone else — refresh');
  const u = await prisma.appointment.findUnique({ where: { id: a.id }, include: appointmentInclude });
  await notify(a.patientId, 'Appointment', L('Appointment update', 'تحديث على موعدك'), APPT_MSG[status], '/patient/appointments');
  return appointmentShape(u);
}

doctorRoutes.get(
  '/doctor/profile',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const facilities = await loadFacilities({ id: { in: d.assignments.map((a) => a.facilityId) } });
    res.json({ ...d, workplaces: d.assignments.map((a) => ({ ...a, facility: facilities.find((f) => f.id === a.facilityId) })) });
  }),
);

/** The doctor edits their public profile. Name and verification stay under admin control. */
doctorRoutes.put(
  '/doctor/profile',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const text = (max) => z.object({ en: z.string().trim().max(max), ar: z.string().trim().max(max) });
    const input = z
      .object({
        title: z.object({ en: z.string().trim().min(2).max(120), ar: z.string().trim().min(2).max(120) }),
        bio: text(1500).optional(),
        gender: z.enum(['male', 'female']),
        yearsOfExperience: z.number().int().min(0).max(70),
        specialtyIds: z.array(id).min(1, 'Choose at least one specialty').max(5),
        qualifications: z
          .array(
            z.object({
              title: z.object({ en: z.string().trim().min(2).max(150), ar: z.string().trim().min(2).max(150) }),
              institution: z.object({ en: z.string().trim().min(2).max(150), ar: z.string().trim().min(2).max(150) }),
              year: z.number().int().min(1950).max(new Date().getFullYear()),
            }),
          )
          .max(10),
      })
      .parse(req.body);
    const ids = [...new Set(input.specialtyIds)];
    if ((await prisma.specialty.count({ where: { id: { in: ids } } })) !== ids.length) throw invalid('Unknown specialty');
    await prisma.$transaction([
      prisma.doctorSpecialty.deleteMany({ where: { doctorId: d.id } }),
      prisma.qualification.deleteMany({ where: { doctorId: d.id } }),
      prisma.doctor.update({
        where: { id: d.id },
        data: {
          titleEn: input.title.en,
          titleAr: input.title.ar,
          bioEn: input.bio?.en || null,
          bioAr: input.bio?.ar || null,
          gender: input.gender,
          yearsOfExperience: input.yearsOfExperience,
          specialties: { create: ids.map((specialtyId) => ({ specialtyId })) },
          qualifications: {
            create: input.qualifications.map((q) => ({
              titleEn: q.title.en, titleAr: q.title.ar, institutionEn: q.institution.en, institutionAr: q.institution.ar, year: q.year,
            })),
          },
        },
      }),
    ]);
    const [u] = await loadDoctors({ id: d.id });
    res.json(u);
  }),
);

doctorRoutes.put(
  '/doctor/status',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const { status } = z.object({ status: z.enum(['Available', 'InConsultation', 'Busy', 'OnBreak', 'Offline']) }).parse(req.body);
    await prisma.doctor.update({ where: { id: d.id }, data: { status, statusUpdatedAt: new Date() } });
    const [u] = await loadDoctors({ id: d.id });
    res.json(u);
  }),
);

doctorRoutes.get(
  '/doctor/appointments',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    res.json(await loadAppointments({ doctorId: d.id }, { start: 'asc' }));
  }),
);

doctorRoutes.post(
  '/doctor/appointments/:id/status',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const { status } = z.object({ status: z.string() }).parse(req.body);
    const a = await prisma.appointment.findFirst({ where: { id: id.parse(req.params.id), doctorId: d.id } });
    if (!a) throw ApiError.notFound('Appointment not found');
    res.json(await setApptStatus(a, status));
  }),
);

/** Finish the patient in the room (if any) and call the next checked-in patient of that day/workplace. */
doctorRoutes.post(
  '/doctor/queue/call-next',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const { assignmentId, date } = z.object({ assignmentId: id, date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.body);
    const list = (await prisma.appointment.findMany({ where: { doctorId: d.id, assignmentId }, orderBy: { start: 'asc' } })).filter(
      (a) => dateKey(a.start) === date,
    );
    for (const a of list.filter((x) => x.status === 'InProgress')) await setApptStatus(a, 'Completed');
    const next = list.find((a) => a.status === 'CheckedIn');
    res.json(next ? await setApptStatus(next, 'InProgress') : null);
  }),
);

function validateSchedules(doctor, assignmentId, schedules) {
  for (const s of schedules) if (toMinutes(s.end) <= toMinutes(s.start)) throw invalid('End time must be after start time');
  const others = doctor.assignments.filter((a) => a.id !== assignmentId).flatMap((a) => a.schedules);
  const all = [...schedules, ...others];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (a.dayOfWeek === b.dayOfWeek && toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end))
        throw ApiError.conflict('SCHEDULE_OVERLAP', 'Schedules overlap');
    }
}

async function freshAssignment(assignmentId) {
  const a = await prisma.assignment.findUnique({ where: { id: assignmentId }, include: { schedules: true, overrides: true } });
  return assignmentShape(a);
}

doctorRoutes.put(
  '/doctor/assignments/:id',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const assignmentId = id.parse(req.params.id);
    if (!d.assignments.some((a) => a.id === assignmentId)) throw ApiError.notFound('Workplace not found');
    const input = z
      .object({
        consultationFee: z.number().int().positive().max(100000),
        slotMinutes: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30), z.literal(45), z.literal(60)]),
        schedules: z.array(z.object({ dayOfWeek: z.number().int().min(0).max(6), start: hhmm, end: hhmm })).max(21),
      })
      .parse(req.body);
    validateSchedules(d, assignmentId, input.schedules);
    await prisma.$transaction([
      prisma.schedule.deleteMany({ where: { assignmentId } }),
      prisma.assignment.update({
        where: { id: assignmentId },
        data: {
          consultationFee: input.consultationFee,
          slotMinutes: input.slotMinutes,
          schedules: { create: input.schedules.map((s) => ({ dayOfWeek: s.dayOfWeek, start: s.start, end: s.end })) },
        },
      }),
    ]);
    res.json(await freshAssignment(assignmentId));
  }),
);

doctorRoutes.post(
  '/doctor/assignments/:id/overrides',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const assignmentId = id.parse(req.params.id);
    if (!d.assignments.some((a) => a.id === assignmentId)) throw ApiError.notFound('Workplace not found');
    const o = z
      .object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        isUnavailable: z.boolean().default(true),
        start: hhmm.optional(),
        end: hhmm.optional(),
        note: z.string().max(200).optional(),
      })
      .parse(req.body);
    if (o.start && o.end && toMinutes(o.end) <= toMinutes(o.start)) throw invalid('End time must be after start time');
    const data = { isUnavailable: o.isUnavailable, start: o.start ?? null, end: o.end ?? null, note: o.note ?? null };
    await prisma.scheduleOverride.upsert({
      where: { assignmentId_date: { assignmentId, date: o.date } },
      create: { assignmentId, date: o.date, ...data },
      update: data,
    });
    res.json(await freshAssignment(assignmentId));
  }),
);

doctorRoutes.delete(
  '/doctor/assignments/:id/overrides/:date',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const assignmentId = id.parse(req.params.id);
    if (!d.assignments.some((a) => a.id === assignmentId)) throw ApiError.notFound('Workplace not found');
    await prisma.scheduleOverride.deleteMany({ where: { assignmentId, date: String(req.params.date) } });
    res.json(await freshAssignment(assignmentId));
  }),
);

doctorRoutes.get(
  '/doctor/prescriptions',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const rows = await prisma.prescription.findMany({ where: { doctorId: d.id }, include: prescriptionInclude, orderBy: { issuedAt: 'desc' } });
    res.json(rows.map(prescriptionShape));
  }),
);

doctorRoutes.post(
  '/doctor/prescriptions',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const loc = z.object({ en: z.string().trim().min(1).max(200), ar: z.string().trim().min(1).max(200) });
    const input = z
      .object({
        appointmentId: id,
        notes: z.string().trim().max(1000).optional(),
        items: z
          .array(z.object({ medicineId: id, dosage: z.string().trim().min(1).max(100), frequency: loc, durationDays: z.number().int().min(1).max(365) }))
          .min(1, 'Add at least one item')
          .max(20),
      })
      .parse(req.body);
    const a = await prisma.appointment.findFirst({ where: { id: input.appointmentId, doctorId: d.id } });
    if (!a) throw ApiError.forbidden(); // only for this doctor's own patients
    if (!['InProgress', 'Completed'].includes(a.status)) throw invalid('Prescriptions can be written during or after the visit');
    if (await prisma.prescription.findUnique({ where: { appointmentId: a.id } })) throw ApiError.conflict('DUPLICATE', 'This visit already has a prescription');
    const p = await prisma.prescription.create({
      data: {
        appointmentId: a.id,
        doctorId: d.id,
        patientId: a.patientId,
        notesEn: input.notes || null,
        notesAr: input.notes || null,
        items: {
          create: input.items.map((i) => ({ medicineId: i.medicineId, dosage: i.dosage, frequencyEn: i.frequency.en, frequencyAr: i.frequency.ar, durationDays: i.durationDays })),
        },
      },
      include: prescriptionInclude,
    });
    await notify(a.patientId, 'Account', L('New prescription', 'روشتة جديدة'), L(`Dr. ${d.name.en} issued a prescription for you.`, `أصدر لك د. ${d.name.ar} روشتة جديدة.`), '/patient/prescriptions');
    res.status(201).json(prescriptionShape(p));
  }),
);

// ───── authorised access to a patient's medical record ─────
/**
 * A doctor may open a patient's record only if the patient has (or had) a real, non-cancelled
 * appointment with this doctor. Anything else answers 404 — it doesn't reveal that the patient exists.
 * Every opening is written to the audit log.
 */
async function treatedPatient(req) {
  const d = await myDoctor(req);
  const patientId = z.string().min(1).max(60).parse(req.params.patientId);
  const link = await prisma.appointment.findFirst({ where: { doctorId: d.id, patientId, status: { notIn: ['Cancelled'] } } });
  if (!link) throw ApiError.notFound('Patient not found');
  return { d, patientId };
}

doctorRoutes.get(
  '/doctor/patients/:patientId',
  handler(async (req, res) => {
    const { d, patientId } = await treatedPatient(req);
    const [patient, appts, prescriptions, labOrders, documents] = await Promise.all([
      prisma.user.findUnique({ where: { id: patientId } }),
      loadAppointments({ doctorId: d.id, patientId }, { start: 'desc' }),
      prisma.prescription.findMany({
        where: { patientId },
        include: { ...prescriptionInclude, items: { include: { medicine: true } }, doctor: { include: doctorInclude } },
        orderBy: { issuedAt: 'desc' },
      }),
      prisma.labOrder.findMany({
        where: { patientId, status: { not: 'Cancelled' } },
        include: { ...labOrderInclude, items: { include: { test: true } }, facility: { include: facilityInclude } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.patientDocument.findMany({ where: { patientId }, orderBy: { createdAt: 'desc' } }),
    ]);
    await audit(req.user.id, 'PatientRecordViewed', `Patient ${patientId}`);
    res.json({
      patient: { id: patient.id, name: L(patient.fullNameEn, patient.fullNameAr), phone: patient.phone ?? undefined, memberSince: patient.createdAt.toISOString() },
      appointments: appts,
      prescriptions: prescriptions.map((p) => ({
        ...prescriptionShape(p),
        doctor: doctorShape(p.doctor),
        items: p.items.map((i) => ({ medicineId: i.medicineId, dosage: i.dosage, frequency: L(i.frequencyEn, i.frequencyAr), durationDays: i.durationDays, medicine: medicineShape(i.medicine) })),
      })),
      labOrders: labOrders.map((o) => ({ ...labOrderShape(o), facility: facilityShape(o.facility), tests: o.items.map((i) => labTestShape(i.test)) })),
      documents: documents.map((x) => ({ id: x.id, kind: x.kind, fileName: x.fileName, note: x.note ?? undefined, createdAt: x.createdAt.toISOString() })),
    });
  }),
);

doctorRoutes.get(
  '/doctor/patients/:patientId/lab-orders/:orderId/result',
  handler(async (req, res) => {
    const { patientId } = await treatedPatient(req);
    const o = await prisma.labOrder.findFirst({ where: { id: id.parse(req.params.orderId), patientId, status: 'Ready' } });
    if (!o?.resultFileKey) throw ApiError.notFound('Result not found');
    sendPrivateFile(res, 'lab-results', o.resultFileKey, o.resultFileName ?? o.resultFileKey);
  }),
);

doctorRoutes.get(
  '/doctor/patients/:patientId/documents/:docId',
  handler(async (req, res) => {
    const { patientId } = await treatedPatient(req);
    const x = await prisma.patientDocument.findFirst({ where: { id: id.parse(req.params.docId), patientId } });
    if (!x) throw ApiError.notFound('File not found');
    sendPrivateFile(res, 'patient-docs', x.fileKey, x.fileName);
  }),
);

// ───── a doctor opens their own private clinic ─────
doctorRoutes.post(
  '/doctor/clinics',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const input = branchInput.extend({ consultationFee: z.number().int().positive().max(100000) }).parse(req.body);
    const out = await prisma.$transaction(async (tx) => {
      // the doctor's own organisation (created on first clinic)
      let organizationId = req.user.organizationIds?.[0];
      if (!organizationId) {
        const org = await tx.organization.create({ data: { nameEn: `Dr. ${d.name.en} Clinics`, nameAr: `عيادات د. ${d.name.ar}` } });
        await tx.organizationMember.create({ data: { userId: req.user.id, organizationId: org.id } });
        organizationId = org.id;
      }
      const f = await createFacility(tx, organizationId, 'Clinic', input);
      const a = await tx.assignment.create({ data: { doctorId: d.id, facilityId: f.id, consultationFee: input.consultationFee, slotMinutes: 20 } });
      return { f, a };
    });
    await audit(req.user.id, 'ClinicCreated', `${out.f.nameEn} (#${out.f.id})`);
    res.status(201).json({ facility: facilityShape(out.f), assignmentId: out.a.id });
  }),
);

doctorRoutes.get(
  '/doctor/reviews',
  handler(async (req, res) => {
    const d = await myDoctor(req);
    const rows = await prisma.review.findMany({ where: { doctorId: d.id, status: { not: 'Hidden' } }, orderBy: { createdAt: 'desc' } });
    res.json(rows.map(reviewShape));
  }),
);
