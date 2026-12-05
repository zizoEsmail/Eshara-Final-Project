import { z } from 'zod';
/** Zod messages are i18n keys; forms translate them at render time. */
const msg = (k) => k;
export const EG_MOBILE = /^01[0125]\d{8}$/;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const loginSchema = z.object({
  email: z.string().trim().email(msg('auth.v.email')),
  password: z.string().min(1, msg('common.required')),
  remember: z.boolean(),
});
const base = z.object({
  fullNameAr: z.string().trim().min(3, msg('auth.v.name')),
  fullNameEn: z.string().trim().min(3, msg('auth.v.name')),
  email: z.string().trim().email(msg('auth.v.email')),
  phone: z.string().trim().regex(EG_MOBILE, msg('auth.v.phone')),
  password: z
    .string()
    .min(8, msg('auth.v.password'))
    .regex(/[A-Za-z]/, msg('auth.v.password'))
    .regex(/\d/, msg('auth.v.password')),
  confirmPassword: z.string(),
});
export const registerSchema = base.refine((d) => d.password === d.confirmPassword, {
  path: ['confirmPassword'],
  message: msg('auth.v.match'),
});
export const providerSchema = base
  .extend({
    role: z.enum(['Doctor', 'FacilityManager', 'Pharmacist', 'LabManager']),
    organizationName: z.string().trim().min(2, msg('common.required')),
    licenseNumber: z.string().trim().min(3, msg('common.required')),
    documents: z
      .array(z.instanceof(File))
      .min(1, msg('auth.v.fileRequired'))
      .refine((fs) => fs.every((f) => f.size <= MAX_FILE_BYTES && ALLOWED_TYPES.includes(f.type)), msg('auth.v.file')),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: msg('auth.v.match') });
