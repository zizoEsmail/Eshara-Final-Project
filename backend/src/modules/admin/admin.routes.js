/** Admin: stats, provider verification, users, facilities, specialties, review moderation, audit log. */
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { handler } from '../../lib/http.js';
import { audit, notify, L } from '../../lib/activity.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { doctorShape, doctorInclude, facilityInclude, facilityShape, labTestShape, loadFacilities, medicineShape, reviewShape, specialtyShape, verificationShape } from '../../lib/shapes.js';
import { toUserDto } from '../auth/dto.js';
import { sendPrivateFile } from '../../lib/files.js';

export const adminRoutes = Router();
adminRoutes.use('/admin', requireAuth, requireRole('Admin'));

const id = z.coerce.number().int().positive();
const invalid = (msg) => new ApiError(422, 'INVALID', msg);
const adminUser = (u) => ({
  ...toUserDto(u),
  ...(u.doctorId ? { doctorId: u.doctorId } : {}),
  organizationIds: (u.organizations ?? []).map((o) => o.organizationId),
});

adminRoutes.get(
  '/admin/stats',
  handler(async (req, res) => {
    const [users, doctors, facilities, pendingVerifications, appointments, reservations, reportedReviews] = await Promise.all([
      prisma.user.count(),
      prisma.doctor.count(),
      prisma.facility.count(),
      prisma.verificationRequest.count({ where: { status: 'Pending' } }),
      prisma.appointment.count(),
      prisma.reservation.count(),
      prisma.review.count({ where: { reported: true } }),
    ]);
    res.json({ users, doctors, facilities, pendingVerifications, appointments, reservations, reportedReviews });
  }),
);

adminRoutes.get(
  '/admin/verifications',
  handler(async (req, res) => {
    const rows = await prisma.verificationRequest.findMany({ include: { user: { include: { roles: true } } }, orderBy: { createdAt: 'desc' } });
    res.json(rows.map((v) => ({ ...verificationShape(v), user: toUserDto(v.user) })));
  }),
);

/** Admin opens one of the documents attached to a verification request (private files). */
adminRoutes.get(
  '/admin/verifications/:id/documents/:name',
  handler(async (req, res) => {
    const v = await prisma.verificationRequest.findUnique({ where: { id: id.parse(req.params.id) } });
    if (!v) throw ApiError.notFound('Request not found');
    let docs = [];
    try {
      docs = JSON.parse(v.documents);
    } catch {
      /* ignore */
    }
    const name = String(req.params.name);
    if (!docs.includes(name)) throw ApiError.notFound('File not found'); // only files that belong to this request
    await audit(req.user.id, 'VerificationDocumentViewed', `Request ${v.id}`);
    sendPrivateFile(res, 'verification', name);
  }),
);

async function decide(req, approve) {
  const v = await prisma.verificationRequest.findUnique({ where: { id: id.parse(req.params.id) }, include: { user: true } });
  if (!v) throw ApiError.notFound('Request not found');
  if (v.status !== 'Pending') throw invalid('Already decided');
  const { reason } = z.object({ reason: z.string().trim().max(500).optional() }).parse(req.body ?? {});
  if (!approve && !reason) throw invalid('A rejection reason is required');
  const status = approve ? 'Approved' : 'Rejected';

  await prisma.$transaction(async (tx) => {
    await tx.verificationRequest.update({
      where: { id: v.id },
      data: { status, reviewedAt: new Date(), reviewedById: req.user.id, rejectionReason: approve ? null : reason },
    });
    const userData = { verificationStatus: status };
    if (approve && v.role === 'Doctor' && !v.user.doctorId) {
      // give the approved doctor a public profile they can complete from their dashboard
      const d = await tx.doctor.create({
        data: { nameEn: v.user.fullNameEn, nameAr: v.user.fullNameAr, titleEn: 'Doctor', titleAr: 'طبيب', gender: 'unspecified', verified: true },
      });
      userData.doctorId = d.id;
    }
    if (approve && v.role !== 'Doctor') {
      // the approved provider gets an organization to manage
      const org = await tx.organization.create({ data: { nameEn: v.organizationNameEn, nameAr: v.organizationNameAr } });
      await tx.organizationMember.create({ data: { userId: v.userId, organizationId: org.id } });
    }
    await tx.user.update({ where: { id: v.userId }, data: userData });
  });

  await notify(
    v.userId,
    'Verification',
    approve ? L('Account verified', 'تم توثيق حسابك') : L('Verification rejected', 'تم رفض التوثيق'),
    approve
      ? L('Your provider account is approved and can now publish services.', 'تم اعتماد حسابك ويمكنك نشر خدماتك الآن.')
      : L(`Reason: ${reason}`, `السبب: ${reason}`),
  );
  await audit(req.user.id, approve ? 'VerificationApproved' : 'VerificationRejected', `User ${v.userId}`);
  return verificationShape(await prisma.verificationRequest.findUnique({ where: { id: v.id } }));
}
adminRoutes.post('/admin/verifications/:id/approve', handler(async (req, res) => res.json(await decide(req, true))));
adminRoutes.post('/admin/verifications/:id/reject', handler(async (req, res) => res.json(await decide(req, false))));

adminRoutes.get(
  '/admin/users',
  handler(async (req, res) => {
    const rows = await prisma.user.findMany({ include: { roles: true, organizations: true }, orderBy: { createdAt: 'asc' } });
    res.json(rows.map(adminUser));
  }),
);

adminRoutes.put(
  '/admin/users/:id/active',
  handler(async (req, res) => {
    const userId = z.string().min(1).max(50).parse(req.params.id);
    const { active } = z.object({ active: z.boolean() }).parse(req.body);
    if (userId === req.user.id) throw invalid('You cannot disable your own account');
    const u = await prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw ApiError.notFound('User not found');
    await prisma.user.update({ where: { id: userId }, data: { isActive: active } });
    await audit(req.user.id, active ? 'UserActivated' : 'UserDeactivated', `User ${userId}`);
    res.json(true);
  }),
);

adminRoutes.get('/admin/facilities', handler(async (req, res) => res.json(await loadFacilities())));

adminRoutes.put(
  '/admin/facilities/:id/status',
  handler(async (req, res) => {
    const facilityId = id.parse(req.params.id);
    const { status } = z.object({ status: z.enum(['Active', 'Suspended']) }).parse(req.body);
    const f = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!f) throw ApiError.notFound('Facility not found');
    const u = await prisma.facility.update({ where: { id: facilityId }, data: { status }, include: facilityInclude });
    await audit(req.user.id, status === 'Suspended' ? 'FacilitySuspended' : 'FacilityActivated', f.nameEn);
    res.json(facilityShape(u));
  }),
);

adminRoutes.post(
  '/admin/specialties',
  handler(async (req, res) => {
    const { name } = z.object({ name: z.object({ en: z.string().trim().min(2).max(100), ar: z.string().trim().min(2).max(100) }) }).parse(req.body);
    const all = await prisma.specialty.findMany();
    if (all.some((s) => s.nameEn.toLowerCase() === name.en.toLowerCase())) throw ApiError.conflict('DUPLICATE', 'Specialty exists');
    const s = await prisma.specialty.create({ data: { nameEn: name.en, nameAr: name.ar } });
    await audit(req.user.id, 'SpecialtyCreated', s.nameEn);
    res.status(201).json(specialtyShape(s));
  }),
);

// ───── catalog: medicines and lab tests that pharmacies / labs can then offer ─────
const both = (min, max) => z.object({ en: z.string().trim().min(min).max(max), ar: z.string().trim().min(min).max(max) });

adminRoutes.get(
  '/admin/catalog',
  handler(async (req, res) => {
    const [medicines, medicineCategories, labTests, labTestCategories] = await Promise.all([
      prisma.medicine.findMany({ orderBy: { id: 'asc' } }),
      prisma.medicineCategory.findMany({ orderBy: { id: 'asc' } }),
      prisma.labTest.findMany({ orderBy: { id: 'asc' } }),
      prisma.labTestCategory.findMany({ orderBy: { id: 'asc' } }),
    ]);
    const cat = (c) => ({ id: c.id, name: { en: c.nameEn, ar: c.nameAr } });
    res.json({
      medicines: medicines.map(medicineShape),
      medicineCategories: medicineCategories.map(cat),
      labTests: labTests.map(labTestShape),
      labTestCategories: labTestCategories.map(cat),
    });
  }),
);

adminRoutes.post(
  '/admin/medicines',
  handler(async (req, res) => {
    const m = z
      .object({
        name: both(2, 120),
        genericName: z.string().trim().min(2).max(120),
        strength: z.string().trim().min(1).max(40),
        dosageForm: both(2, 60),
        manufacturer: z.string().trim().min(2).max(120),
        categoryId: id.optional(),
        requiresPrescription: z.boolean().default(false),
      })
      .parse(req.body);
    if (m.categoryId && !(await prisma.medicineCategory.findUnique({ where: { id: m.categoryId } }))) throw invalid('Unknown category');
    const all = await prisma.medicine.findMany({ select: { nameEn: true, strength: true } });
    if (all.some((x) => x.nameEn.toLowerCase() === m.name.en.toLowerCase() && x.strength.toLowerCase() === m.strength.toLowerCase()))
      throw ApiError.conflict('DUPLICATE', 'This medicine already exists');
    const row = await prisma.medicine.create({
      data: {
        nameEn: m.name.en, nameAr: m.name.ar,
        genericName: m.genericName, strength: m.strength,
        dosageFormEn: m.dosageForm.en, dosageFormAr: m.dosageForm.ar,
        manufacturer: m.manufacturer, categoryId: m.categoryId ?? null,
        requiresPrescription: m.requiresPrescription,
      },
    });
    await audit(req.user.id, 'MedicineCreated', `${row.nameEn} ${row.strength}`);
    res.status(201).json(medicineShape(row));
  }),
);

adminRoutes.post(
  '/admin/lab-tests',
  handler(async (req, res) => {
    const t = z
      .object({
        code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,20}$/, 'Code: 2–20 letters, digits or dashes'),
        name: both(2, 120),
        categoryId: id.optional(),
        preparation: z.object({ en: z.string().trim().max(300), ar: z.string().trim().max(300) }).optional(),
      })
      .parse(req.body);
    if (t.categoryId && !(await prisma.labTestCategory.findUnique({ where: { id: t.categoryId } }))) throw invalid('Unknown category');
    if (await prisma.labTest.findUnique({ where: { code: t.code } })) throw ApiError.conflict('DUPLICATE', 'A test with this code exists');
    const row = await prisma.labTest.create({
      data: {
        code: t.code, nameEn: t.name.en, nameAr: t.name.ar, categoryId: t.categoryId ?? null,
        preparationEn: t.preparation?.en || null, preparationAr: t.preparation?.ar || null,
      },
    });
    await audit(req.user.id, 'LabTestCreated', `${row.code} ${row.nameEn}`);
    res.status(201).json(labTestShape(row));
  }),
);

adminRoutes.get(
  '/admin/reviews',
  handler(async (req, res) => {
    const rows = await prisma.review.findMany({
      include: { doctor: { include: doctorInclude }, facility: { include: facilityInclude } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(
      rows.map((r) => ({
        ...reviewShape(r),
        doctor: r.doctor ? doctorShape(r.doctor) : undefined,
        facility: r.facility ? facilityShape(r.facility) : undefined,
      })),
    );
  }),
);

adminRoutes.put(
  '/admin/reviews/:id/status',
  handler(async (req, res) => {
    const reviewId = id.parse(req.params.id);
    const { status } = z.object({ status: z.enum(['Published', 'Hidden']) }).parse(req.body);
    const r = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!r) throw ApiError.notFound('Review not found');
    const u = await prisma.review.update({ where: { id: reviewId }, data: { status, ...(status === 'Published' ? { reported: false } : {}) } });
    await audit(req.user.id, status === 'Hidden' ? 'ReviewHidden' : 'ReviewPublished', `Review ${reviewId}`);
    res.json(reviewShape(u));
  }),
);

adminRoutes.get(
  '/admin/audit-logs',
  handler(async (req, res) => {
    const rows = await prisma.auditLog.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' }, take: 500 });
    res.json(
      rows.map((a) => ({
        id: a.id,
        userId: a.userId ?? undefined,
        action: a.action,
        entity: a.entity,
        createdAt: a.createdAt.toISOString(),
        user: a.user ? { en: a.user.fullNameEn, ar: a.user.fullNameAr } : undefined,
      })),
    );
  }),
);
