/** Public (no login) endpoints: discovery, doctors, slots, medicines, reviews, contact. */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { handler } from '../../lib/http.js';
import { distanceKm } from '../../lib/geo.js';
import { computeSlots, isFacilityOpen } from '../../lib/availability.js';
import { startOfDay } from '../../lib/time.js';
import {
  labTestShape,
  loadAppointments,
  loadDoctors,
  loadFacilities,
  medicineShape,
  reviewShape,
  specialtyShape,
} from '../../lib/shapes.js';

export const publicRoutes = Router();

// ───── helpers shared with other modules ─────
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[ً-ٟ]/g, '');
export const matches = (q, ...fields) => !q || fields.some((f) => norm(f).includes(norm(q.trim())));
const num = z.coerce.number().finite();
const bool = z.enum(['true', 'false', '1', '0']).transform((v) => v === 'true' || v === '1');
const originOf = (q) => (q.lat !== undefined && q.lng !== undefined ? { lat: q.lat, lng: q.lng } : undefined);
const geoQuery = { lat: num.min(-90).max(90).optional(), lng: num.min(-180).max(180).optional() };

export function decorateFacility(f, origin, all, now = new Date()) {
  return { ...f, distanceKm: origin ? distanceKm(origin, f.location) : undefined, isOpenNow: isFacilityOpen(f, now, all) };
}

/** Adds minFee / nearest distance / availableToday — same rules as the frontend mock. */
export function summarizeDoctor(d, origin, facilities, appointments) {
  const today = startOfDay(new Date());
  const appts = appointments.filter((a) => a.doctorId === d.id);
  const facilitiesOf = d.assignments.map((a) => facilities.find((f) => f.id === a.facilityId)).filter(Boolean);
  const availableToday = d.assignments.some((a) => {
    const f = facilities.find((x) => x.id === a.facilityId);
    return f && computeSlots(a, today, f, facilities, appts).some((s) => s.available);
  });
  return {
    ...d,
    minFee: d.assignments.length ? Math.min(...d.assignments.map((a) => a.consultationFee)) : 0,
    nearestDistanceKm: origin && facilitiesOf.length ? Math.min(...facilitiesOf.map((f) => distanceKm(origin, f.location))) : undefined,
    availableToday,
  };
}
const activeAppointments = () =>
  loadAppointments({ status: { in: ['Confirmed', 'CheckedIn', 'InProgress'] }, end: { gte: startOfDay(new Date()) } });

// ───── facilities ─────
publicRoutes.get(
  '/facilities',
  handler(async (req, res) => {
    const q = z
      .object({
        types: z.string().optional(),
        q: z.string().max(100).optional(),
        openNow: bool.optional(),
        emergency: bool.optional(),
        homeCollection: bool.optional(),
        radiusKm: num.positive().max(200).optional(),
        ...geoQuery,
      })
      .parse(req.query);
    const types = q.types ? q.types.split(',').filter(Boolean) : [];
    const origin = originOf(q);
    const all = await loadFacilities();
    const items = all
      .filter((f) => f.verified && f.status !== 'Suspended')
      .filter((f) => !types.length || types.includes(f.type))
      .filter((f) => matches(q.q, f.name.en, f.name.ar, f.city.en, f.city.ar, f.address.en, f.address.ar))
      .filter((f) => !q.emergency || f.hasEmergency)
      .filter((f) => !q.homeCollection || f.homeCollection)
      .map((f) => decorateFacility(f, origin, all))
      .filter((f) => !q.openNow || f.isOpenNow)
      .filter((f) => !q.radiusKm || f.distanceKm === undefined || f.distanceKm <= q.radiusKm)
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    res.json({ items, total: items.length });
  }),
);

publicRoutes.get(
  '/facilities/:id',
  handler(async (req, res) => {
    const id = num.int().parse(req.params.id);
    const q = z.object(geoQuery).parse(req.query);
    const origin = originOf(q);
    const all = await loadFacilities();
    const f = all.find((x) => x.id === id && x.status !== 'Suspended');
    if (!f) throw ApiError.notFound('Facility not found');
    res.json({
      ...decorateFacility(f, origin, all),
      children: all.filter((c) => c.parentFacilityId === id && c.status !== 'Suspended').map((c) => decorateFacility(c, origin, all)),
      parent: f.parentFacilityId ? all.find((p) => p.id === f.parentFacilityId) : undefined,
    });
  }),
);

publicRoutes.get(
  '/facilities/:id/lab-tests',
  handler(async (req, res) => {
    const facilityId = num.int().parse(req.params.id);
    const rows = await prisma.facilityLabTest.findMany({ where: { facilityId }, include: { test: true } });
    const categories = await prisma.labTestCategory.findMany({ orderBy: { id: 'asc' } });
    res.json({
      tests: rows.map((r) => ({
        facilityId: r.facilityId,
        testId: r.testId,
        price: r.price,
        turnaroundHours: r.turnaroundHours,
        homeCollection: r.homeCollection,
        test: labTestShape(r.test),
      })),
      categories: categories.map((c) => ({ id: c.id, name: { en: c.nameEn, ar: c.nameAr } })),
    });
  }),
);

// ───── doctors ─────
publicRoutes.get(
  '/doctors',
  handler(async (req, res) => {
    const q = z
      .object({
        q: z.string().max(100).optional(),
        specialtyId: num.int().optional(),
        facilityId: num.int().optional(),
        gender: z.enum(['male', 'female']).optional(),
        maxFee: num.positive().optional(),
        availableToday: bool.optional(),
        radiusKm: num.positive().max(200).optional(),
        sort: z.enum(['distance', 'rating', 'price']).optional(),
        ...geoQuery,
      })
      .parse(req.query);
    const origin = originOf(q);
    const [doctors, facilities, appointments, specialties] = await Promise.all([
      loadDoctors({ verified: true }),
      loadFacilities(),
      activeAppointments(),
      prisma.specialty.findMany(),
    ]);
    const specName = (id) => specialties.find((s) => s.id === id);
    let items = doctors
      .filter((d) => !q.specialtyId || d.specialtyIds.includes(q.specialtyId))
      .filter((d) => !q.gender || d.gender === q.gender)
      .filter((d) => !q.facilityId || d.assignments.some((a) => a.facilityId === q.facilityId))
      .filter((d) =>
        matches(q.q, d.name.en, d.name.ar, d.title.en, d.title.ar, ...d.specialtyIds.flatMap((s) => [specName(s)?.nameEn ?? '', specName(s)?.nameAr ?? ''])),
      )
      .map((d) => summarizeDoctor(d, origin, facilities, appointments))
      .filter((d) => !q.maxFee || d.minFee <= q.maxFee)
      .filter((d) => !q.availableToday || d.availableToday)
      .filter((d) => !q.radiusKm || d.nearestDistanceKm === undefined || d.nearestDistanceKm <= q.radiusKm);
    const sort = q.sort ?? 'distance';
    items = items.sort((a, b) =>
      sort === 'rating' ? b.rating - a.rating : sort === 'price' ? a.minFee - b.minFee : (a.nearestDistanceKm ?? 0) - (b.nearestDistanceKm ?? 0),
    );
    res.json({ items, total: items.length });
  }),
);

publicRoutes.get(
  '/doctors/:id',
  handler(async (req, res) => {
    const id = num.int().parse(req.params.id);
    const q = z.object(geoQuery).parse(req.query);
    const [doctors, facilities, appointments] = await Promise.all([loadDoctors({ id, verified: true }), loadFacilities(), activeAppointments()]);
    if (!doctors[0]) throw ApiError.notFound('Doctor not found');
    res.json(summarizeDoctor(doctors[0], originOf(q), facilities, appointments));
  }),
);

publicRoutes.get(
  '/assignments/:id/slots',
  handler(async (req, res) => {
    const id = num.int().parse(req.params.id);
    const { date } = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(req.query);
    const assignment = await prisma.assignment.findFirst({ where: { id, isActive: true } });
    if (!assignment) throw ApiError.notFound('Assignment not found');
    const [doctor] = await loadDoctors({ id: assignment.doctorId });
    const a = doctor.assignments.find((x) => x.id === id);
    const facilities = await loadFacilities();
    const f = facilities.find((x) => x.id === a.facilityId);
    if (!f || f.status === 'Suspended') return res.json([]); // suspended facilities take no bookings
    const [y, m, d] = date.split('-').map(Number);
    const day = new Date(y, m - 1, d);
    const appts = await loadAppointments({ doctorId: doctor.id, status: { in: ['Confirmed', 'CheckedIn', 'InProgress'] } });
    res.json(computeSlots(a, day, f, facilities, appts));
  }),
);

publicRoutes.get(
  '/specialties',
  handler(async (req, res) => {
    res.json((await prisma.specialty.findMany({ orderBy: { id: 'asc' } })).map(specialtyShape));
  }),
);

publicRoutes.get(
  '/reviews',
  handler(async (req, res) => {
    const q = z.object({ doctorId: num.int().optional(), facilityId: num.int().optional() }).parse(req.query);
    if (!q.doctorId && !q.facilityId) throw ApiError.badRequest('doctorId or facilityId is required');
    const rows = await prisma.review.findMany({
      where: { status: { not: 'Hidden' }, ...(q.doctorId ? { doctorId: q.doctorId } : { facilityId: q.facilityId }) },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items: rows.map(reviewShape), total: rows.length });
  }),
);

// ───── medicines ─────
publicRoutes.get(
  '/medicines',
  handler(async (req, res) => {
    const { q } = z.object({ q: z.string().max(100).optional() }).parse(req.query);
    const all = (await prisma.medicine.findMany({ orderBy: { id: 'asc' } })).map(medicineShape);
    const t = norm((q ?? '').trim());
    const items = t ? all.filter((m) => [m.name.en, m.name.ar, m.genericName, m.manufacturer].some((f) => norm(f).includes(t))) : all;
    res.json({ items, total: items.length });
  }),
);

publicRoutes.get(
  '/medicine-categories',
  handler(async (req, res) => {
    const rows = await prisma.medicineCategory.findMany({ orderBy: { id: 'asc' } });
    res.json(rows.map((c) => ({ id: c.id, name: { en: c.nameEn, ar: c.nameAr } })));
  }),
);

publicRoutes.get(
  '/medicines/:id',
  handler(async (req, res) => {
    const m = await prisma.medicine.findUnique({ where: { id: num.int().parse(req.params.id) } });
    if (!m) throw ApiError.notFound('Medicine not found');
    res.json(medicineShape(m));
  }),
);

publicRoutes.get(
  '/medicines/:id/availability',
  handler(async (req, res) => {
    const id = num.int().parse(req.params.id);
    const q = z.object({ ...geoQuery, facilityId: num.int().optional() }).parse(req.query);
    const origin = originOf(q);
    const facilities = await loadFacilities();
    const rows = await prisma.inventoryItem.findMany({ where: { medicineId: id, ...(q.facilityId ? { facilityId: q.facilityId } : {}) } });
    const now = new Date();
    const items = rows
      .map((i) => {
        const f = facilities.find((x) => x.id === i.facilityId);
        if (!f || f.status === 'Suspended') return null;
        return {
          inventoryId: i.id,
          available: Math.max(0, i.quantity - i.reservedQuantity),
          price: i.price,
          updatedAt: i.updatedAt.toISOString(),
          facility: { ...f, distanceKm: origin ? distanceKm(origin, f.location) : undefined, isOpenNow: isFacilityOpen(f, now, facilities) },
        };
      })
      .filter(Boolean)
      .sort((a, b) => Number(b.available > 0) - Number(a.available > 0) || (a.facility.distanceKm ?? 0) - (b.facility.distanceKm ?? 0));
    res.json(items);
  }),
);

publicRoutes.get(
  '/medicines/:id/alternatives',
  handler(async (req, res) => {
    const id = num.int().parse(req.params.id);
    // only reviewed (verified) alternatives are ever shown to patients
    const rows = await prisma.medicineAlternative.findMany({ where: { medicineId: id, verified: true }, include: { alternative: true } });
    res.json(rows.map((r) => medicineShape(r.alternative)));
  }),
);

publicRoutes.get(
  '/pharmacies/:id/stock',
  handler(async (req, res) => {
    const facilityId = num.int().parse(req.params.id);
    const rows = await prisma.inventoryItem.findMany({ where: { facilityId }, include: { medicine: true } });
    res.json(
      rows
        .map((i) => ({ medicine: medicineShape(i.medicine), available: Math.max(0, i.quantity - i.reservedQuantity), price: i.price, updatedAt: i.updatedAt.toISOString() }))
        .sort((a, b) => Number(b.available > 0) - Number(a.available > 0) || a.medicine.name.en.localeCompare(b.medicine.name.en)),
    );
  }),
);

// ───── contact form ─────
const contactLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false });
publicRoutes.post(
  '/contact',
  contactLimiter,
  handler(async (req, res) => {
    const input = z
      .object({
        name: z.string().trim().min(2).max(100),
        email: z.string().trim().email().max(200),
        topic: z.string().trim().min(1).max(50),
        message: z.string().trim().min(10).max(2000),
      })
      .parse(req.body);
    const m = await prisma.contactMessage.create({ data: input });
    res.status(201).json({ id: m.id });
  }),
);
