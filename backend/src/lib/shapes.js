/**
 * Converts database rows into the exact JSON shapes the frontend uses
 * (bilingual fields as { en, ar }, nested hours/assignments, ISO dates).
 * The catalog is small, so loaders read whole collections — simple and fast enough.
 */
import { prisma } from './prisma.js';

const L = (en, ar) => ({ en, ar });
const iso = (d) => (d ? new Date(d).toISOString() : undefined);

export const facilityInclude = { hours: { orderBy: { dayOfWeek: 'asc' } }, departments: true };
export function facilityShape(f) {
  return {
    id: f.id,
    organizationId: f.organizationId ?? undefined,
    parentFacilityId: f.parentFacilityId ?? undefined,
    type: f.type,
    name: L(f.nameEn, f.nameAr),
    address: L(f.addressEn, f.addressAr),
    city: L(f.cityEn, f.cityAr),
    phone: f.phone ?? undefined,
    location: { lat: f.lat, lng: f.lng },
    is24Hours: f.is24Hours,
    followsParentHours: f.followsParentHours,
    hasEmergency: f.hasEmergency,
    emergencyPhone: f.emergencyPhone ?? undefined,
    homeCollection: f.homeCollection,
    description: f.descriptionEn || f.descriptionAr ? L(f.descriptionEn ?? '', f.descriptionAr ?? '') : undefined,
    rating: f.rating,
    reviewCount: f.reviewCount,
    verified: f.verified,
    status: f.status,
    hours: (f.hours ?? []).map((h) => ({ dayOfWeek: h.dayOfWeek, open: h.open, close: h.close, ...(h.isClosed ? { isClosed: true } : {}) })),
    departments: (f.departments ?? []).map((d) => ({ id: d.id, name: L(d.nameEn, d.nameAr), specialtyId: d.specialtyId ?? undefined })),
  };
}
export async function loadFacilities(where = {}) {
  return (await prisma.facility.findMany({ where, include: facilityInclude, orderBy: { id: 'asc' } })).map(facilityShape);
}

export const doctorInclude = {
  specialties: true,
  qualifications: true,
  assignments: { where: { isActive: true }, include: { schedules: true, overrides: true }, orderBy: { id: 'asc' } },
};
export function assignmentShape(a) {
  return {
    id: a.id,
    doctorId: a.doctorId,
    facilityId: a.facilityId,
    departmentId: a.departmentId ?? undefined,
    consultationFee: a.consultationFee,
    slotMinutes: a.slotMinutes,
    schedules: (a.schedules ?? []).map((s) => ({ dayOfWeek: s.dayOfWeek, start: s.start, end: s.end })),
    overrides: (a.overrides ?? []).map((o) => ({
      date: o.date,
      isUnavailable: o.isUnavailable,
      ...(o.start ? { start: o.start } : {}),
      ...(o.end ? { end: o.end } : {}),
      ...(o.note ? { note: o.note } : {}),
    })),
  };
}
export function doctorShape(d) {
  return {
    id: d.id,
    name: L(d.nameEn, d.nameAr),
    title: L(d.titleEn, d.titleAr),
    gender: d.gender,
    bio: d.bioEn || d.bioAr ? L(d.bioEn ?? '', d.bioAr ?? '') : undefined,
    specialtyIds: d.specialties.map((s) => s.specialtyId),
    yearsOfExperience: d.yearsOfExperience,
    status: d.status,
    statusUpdatedAt: iso(d.statusUpdatedAt),
    rating: d.rating,
    reviewCount: d.reviewCount,
    verified: d.verified,
    qualifications: d.qualifications.map((q) => ({ title: L(q.titleEn, q.titleAr), institution: L(q.institutionEn, q.institutionAr), year: q.year })),
    assignments: d.assignments.map(assignmentShape),
  };
}
export async function loadDoctors(where = {}) {
  return (await prisma.doctor.findMany({ where, include: doctorInclude, orderBy: { id: 'asc' } })).map(doctorShape);
}

export const nameOf = (u) => (u ? L(u.fullNameEn, u.fullNameAr) : L('Patient', 'مريض'));
export const appointmentInclude = { patient: { select: { fullNameEn: true, fullNameAr: true } } };
export function appointmentShape(a) {
  return {
    id: a.id,
    assignmentId: a.assignmentId,
    doctorId: a.doctorId,
    facilityId: a.facilityId,
    patientId: a.patientId,
    patientName: nameOf(a.patient),
    start: iso(a.start),
    end: iso(a.end),
    status: a.status,
    fee: a.fee,
    ...(a.cancelReason ? { cancelReason: a.cancelReason } : {}),
    createdAt: iso(a.createdAt),
  };
}
export async function loadAppointments(where = {}, orderBy = { start: 'asc' }) {
  return (await prisma.appointment.findMany({ where, include: appointmentInclude, orderBy })).map(appointmentShape);
}

export function specialtyShape(s) {
  return { id: s.id, name: L(s.nameEn, s.nameAr), icon: s.icon };
}
export function medicineShape(m) {
  return {
    id: m.id,
    categoryId: m.categoryId ?? undefined,
    name: L(m.nameEn, m.nameAr),
    genericName: m.genericName,
    strength: m.strength,
    dosageForm: L(m.dosageFormEn, m.dosageFormAr),
    manufacturer: m.manufacturer,
    requiresPrescription: m.requiresPrescription,
  };
}
export function inventoryShape(i) {
  return {
    id: i.id,
    facilityId: i.facilityId,
    medicineId: i.medicineId,
    quantity: i.quantity,
    reservedQuantity: i.reservedQuantity,
    price: i.price,
    updatedAt: iso(i.updatedAt),
  };
}
export function reservationShape(r) {
  return {
    id: r.id,
    inventoryId: r.inventoryId,
    medicineId: r.medicineId,
    facilityId: r.facilityId,
    patientId: r.patientId,
    quantity: r.quantity,
    unitPrice: r.unitPrice,
    status: r.status,
    createdAt: iso(r.createdAt),
    expiresAt: iso(r.expiresAt),
  };
}
export function labTestShape(t) {
  return {
    id: t.id,
    categoryId: t.categoryId ?? undefined,
    code: t.code,
    name: L(t.nameEn, t.nameAr),
    ...(t.preparationEn ? { preparation: L(t.preparationEn, t.preparationAr ?? t.preparationEn) } : {}),
  };
}
export function labOrderShape(o) {
  return {
    id: o.id,
    facilityId: o.facilityId,
    patientId: o.patientId,
    patientName: nameOf(o.patient),
    status: o.status,
    isHomeCollection: o.isHomeCollection,
    ...(o.address ? { address: L(o.address, o.address) } : {}),
    scheduledAt: iso(o.scheduledAt),
    createdAt: iso(o.createdAt),
    items: o.items.map((i) => ({ testId: i.testId, price: i.price })),
    ...(o.resultReleasedAt
      ? {
          result: {
            fileName: o.resultFileName,
            hasFile: Boolean(o.resultFileKey),
            summary: L(o.resultSummaryEn ?? '', o.resultSummaryAr ?? o.resultSummaryEn ?? ''),
            releasedAt: iso(o.resultReleasedAt),
          },
        }
      : {}),
  };
}
export const labOrderInclude = { items: true, patient: { select: { fullNameEn: true, fullNameAr: true } } };
export function prescriptionShape(p) {
  return {
    id: p.id,
    appointmentId: p.appointmentId ?? undefined,
    doctorId: p.doctorId,
    patientId: p.patientId,
    patientName: nameOf(p.patient),
    status: p.status,
    issuedAt: iso(p.issuedAt),
    ...(p.notesEn || p.notesAr ? { notes: L(p.notesEn ?? '', p.notesAr ?? '') } : {}),
    items: p.items.map((i) => ({ medicineId: i.medicineId, dosage: i.dosage, frequency: L(i.frequencyEn, i.frequencyAr), durationDays: i.durationDays })),
  };
}
export const prescriptionInclude = { items: true, patient: { select: { fullNameEn: true, fullNameAr: true } } };
export function reviewShape(r) {
  return {
    id: r.id,
    appointmentId: r.appointmentId ?? undefined,
    doctorId: r.doctorId ?? undefined,
    facilityId: r.facilityId ?? undefined,
    patientName: L(r.patientNameEn, r.patientNameAr),
    rating: r.rating,
    comment: r.comment,
    createdAt: iso(r.createdAt),
    status: r.status,
    reported: r.reported,
  };
}
export function notificationShape(n) {
  return {
    id: n.id,
    userId: n.userId,
    category: n.category,
    title: L(n.titleEn, n.titleAr),
    body: L(n.bodyEn, n.bodyAr),
    link: n.link ?? undefined,
    isRead: n.isRead,
    createdAt: iso(n.createdAt),
  };
}
export function verificationShape(v) {
  let documents = [];
  try {
    documents = JSON.parse(v.documents);
  } catch {
    /* ignore */
  }
  return {
    id: v.id,
    userId: v.userId,
    role: v.role,
    organizationName: L(v.organizationNameEn, v.organizationNameAr),
    licenseNumber: v.licenseNumber,
    status: v.status,
    createdAt: iso(v.createdAt),
    documents,
    ...(v.reviewedAt ? { reviewedAt: iso(v.reviewedAt) } : {}),
    ...(v.rejectionReason ? { rejectionReason: v.rejectionReason } : {}),
  };
}
