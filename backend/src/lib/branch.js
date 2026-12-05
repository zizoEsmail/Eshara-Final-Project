/** Shared by "add branch" (pharmacist / lab / facility manager) and "my private clinic" (doctor). */
import { z } from 'zod';
import { facilityInclude } from './shapes.js';

const text = z.object({ en: z.string().trim().min(2).max(150), ar: z.string().trim().min(2).max(150) });

export const branchInput = z.object({
  type: z.enum(['Hospital', 'Clinic', 'Pharmacy', 'Laboratory']).optional(),
  name: text,
  address: text,
  city: text,
  phone: z.string().trim().regex(/^0\d{8,10}$/, 'Invalid Egyptian phone number'),
  // Egypt's bounding box — rejects swapped or empty coordinates
  lat: z.number().min(22).max(31.8),
  lng: z.number().min(24.6).max(37),
  is24Hours: z.boolean().default(false),
  hasEmergency: z.boolean().default(false),
  emergencyPhone: z.string().trim().max(20).optional(),
  homeCollection: z.boolean().default(false),
});

/** Creates the facility (default hours 09:00–22:00 daily unless 24 h). `db` = prisma or a transaction. */
export function createFacility(db, organizationId, type, input) {
  return db.facility.create({
    data: {
      organizationId,
      type,
      nameEn: input.name.en, nameAr: input.name.ar,
      addressEn: input.address.en, addressAr: input.address.ar,
      cityEn: input.city.en, cityAr: input.city.ar,
      phone: input.phone,
      lat: input.lat, lng: input.lng,
      is24Hours: input.is24Hours,
      hasEmergency: type === 'Hospital' && input.hasEmergency,
      emergencyPhone: type === 'Hospital' && input.hasEmergency ? input.emergencyPhone || input.phone : null,
      homeCollection: type === 'Laboratory' && input.homeCollection,
      verified: true, // the owner was verified by an admin
      hours: input.is24Hours ? undefined : { create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, open: '09:00', close: '22:00' })) },
    },
    include: facilityInclude,
  });
}
