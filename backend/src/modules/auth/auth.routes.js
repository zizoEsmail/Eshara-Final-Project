import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { ApiError } from '../../lib/errors.js';
import { handler } from '../../lib/http.js';
import { signAccessToken } from '../../lib/jwt.js';
import { env } from '../../config/env.js';
import { requireAuth } from '../../middleware/auth.js';
import { toUserDto } from './dto.js';
import { assertValidUploads, uploader } from '../../lib/files.js';

export const authRoutes = Router();

// ───── validation (same rules as the frontend forms) ─────
const EG_MOBILE = /^01[0125]\d{8}$/;
const password = z.string().min(8).max(128).regex(/[A-Za-z]/, 'Password needs a letter').regex(/\d/, 'Password needs a number');
const base = z.object({
  fullNameAr: z.string().trim().min(3).max(100),
  fullNameEn: z.string().trim().min(3).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().regex(EG_MOBILE, 'Invalid Egyptian mobile number'),
  password,
  lang: z.enum(['ar', 'en']).default('ar'),
});
const PROVIDER_ROLES = ['Doctor', 'FacilityManager', 'Pharmacist', 'LabManager'];

// ───── rate limits ─────
const limiter = (max, windowMin) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // the automated API tests sign in many demo users from one IP
    skip: () => env.NODE_ENV === 'test',
    handler: (req, res) =>
      res.status(429).json({ type: 'about:blank', title: 'Too many attempts, try again later', status: 429, code: 'RATE_LIMITED' }),
  });
const loginLimiter = limiter(10, 15);
const sensitiveLimiter = limiter(5, 15);

// ───── uploads for provider documents: PDF / JPG / PNG, max 5 MB each, max 5 files ─────
const upload = uploader('verification', 5);

const userInclude = { roles: true };
const session = (user) => ({ accessToken: signAccessToken(user), user: toUserDto(user) });
// used so a wrong e-mail takes as long as a wrong password (no account discovery by timing)
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

async function ensureEmailFree(email) {
  if (await prisma.user.findUnique({ where: { email } })) throw ApiError.conflict('EMAIL_TAKEN', 'This e-mail is already registered');
}

// POST /auth/login
authRoutes.post(
  '/auth/login',
  loginLimiter,
  handler(async (req, res) => {
    const { email, password: pw } = z
      .object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) })
      .parse(req.body);
    const user = await prisma.user.findUnique({ where: { email }, include: userInclude });
    const ok = await bcrypt.compare(pw, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid e-mail or password');
    if (!user.isActive) throw new ApiError(403, 'ACCOUNT_DISABLED', 'Account disabled');
    res.json(session(user));
  }),
);

// POST /auth/register — public sign-up can only ever create a Patient
authRoutes.post(
  '/auth/register',
  sensitiveLimiter,
  handler(async (req, res) => {
    const input = base.parse(req.body);
    await ensureEmailFree(input.email);
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await bcrypt.hash(input.password, 10),
        fullNameEn: input.fullNameEn,
        fullNameAr: input.fullNameAr,
        phone: input.phone,
        preferredLanguage: input.lang,
        roles: { create: [{ role: 'Patient' }] },
        notifications: {
          create: {
            category: 'Account',
            titleEn: 'Welcome to Hakeem', titleAr: 'مرحباً بك في حكيم',
            bodyEn: 'Your patient account is ready.', bodyAr: 'حساب المريض الخاص بك جاهز.',
          },
        },
      },
      include: userInclude,
    });
    res.status(201).json(session(user));
  }),
);

// POST /auth/register-provider — multipart; account starts as Pending until an admin approves it
authRoutes.post(
  '/auth/register-provider',
  sensitiveLimiter,
  upload.array('documents', 5),
  handler(async (req, res) => {
    const files = req.files ?? [];
    try {
      const input = base
        .extend({
          role: z.enum(PROVIDER_ROLES),
          organizationName: z.string().trim().min(2).max(150),
          licenseNumber: z.string().trim().min(3).max(50),
        })
        .parse(req.body);
      if (files.length === 0) throw ApiError.badRequest('At least one document is required');
      assertValidUploads(files); // real PDF/JPG/PNG content, not just the declared type
      await ensureEmailFree(input.email);
      const user = await prisma.user.create({
        data: {
          email: input.email,
          passwordHash: await bcrypt.hash(input.password, 10),
          fullNameEn: input.fullNameEn,
          fullNameAr: input.fullNameAr,
          phone: input.phone,
          preferredLanguage: input.lang,
          verificationStatus: 'Pending',
          roles: { create: [{ role: input.role }] },
          verificationRequests: {
            create: {
              role: input.role,
              organizationNameEn: input.organizationName,
              organizationNameAr: input.organizationName,
              licenseNumber: input.licenseNumber,
              documents: JSON.stringify(files.map((f) => f.filename)),
            },
          },
          notifications: {
            create: {
              category: 'Verification',
              titleEn: 'Verification request received', titleAr: 'تم استلام طلب التوثيق',
              bodyEn: `We received ${files.length} document(s). An administrator will review them.`,
              bodyAr: `استلمنا ${files.length} مستند. سيقوم المسؤول بمراجعتها.`,
            },
          },
        },
        include: userInclude,
      });
      res.status(201).json(session(user));
    } catch (e) {
      // don't keep files from a rejected sign-up
      for (const f of files) fs.rm(f.path, { force: true }, () => {});
      throw e;
    }
  }),
);

// POST /auth/logout — tokens are short-lived and stateless; the client discards it
authRoutes.post('/auth/logout', requireAuth, (req, res) => res.status(204).end());

// POST /auth/forgot-password — same answer whether or not the e-mail exists
authRoutes.post(
  '/auth/forgot-password',
  sensitiveLimiter,
  handler(async (req, res) => {
    const { email } = z.object({ email: z.string().trim().toLowerCase().email() }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user && user.isActive) {
      const token = crypto.randomBytes(32).toString('hex');
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const link = `${env.FRONTEND_URL}/reset-password?token=${token}`;
      // No e-mail service yet: in development the link is printed in the server console.
      if (!env.isProd) console.info(`[Hakeem dev] password reset link for ${email}: ${link}`);
    }
    res.status(204).end();
  }),
);

// POST /auth/reset-password
authRoutes.post(
  '/auth/reset-password',
  sensitiveLimiter,
  handler(async (req, res) => {
    const { token, password: pw } = z.object({ token: z.string().min(20).max(200), password }).parse(req.body);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!row || row.usedAt || row.expiresAt < new Date()) throw new ApiError(400, 'INVALID_TOKEN', 'Invalid or expired link');
    await prisma.$transaction([
      prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(pw, 10) } }),
      prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    ]);
    res.status(204).end();
  }),
);

// GET /me
authRoutes.get(
  '/me',
  requireAuth,
  handler(async (req, res) => {
    res.json(toUserDto(req.user));
  }),
);

// PUT /me/password — signed-in user changes their own password (must know the current one)
authRoutes.put(
  '/me/password',
  requireAuth,
  sensitiveLimiter,
  handler(async (req, res) => {
    const { currentPassword, newPassword } = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password }).parse(req.body);
    if (!(await bcrypt.compare(currentPassword, req.user.passwordHash))) throw new ApiError(400, 'WRONG_PASSWORD', 'Current password is incorrect');
    if (currentPassword === newPassword) throw ApiError.badRequest('Choose a different password');
    await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await bcrypt.hash(newPassword, 10) } });
    await prisma.passwordResetToken.deleteMany({ where: { userId: req.user.id } });
    res.status(204).end();
  }),
);

// PUT /me — a user can edit their own name, phone and language (never roles or e-mail)
authRoutes.put(
  '/me',
  requireAuth,
  handler(async (req, res) => {
    const input = z
      .object({
        fullNameAr: z.string().trim().min(3).max(100).optional(),
        fullNameEn: z.string().trim().min(3).max(100).optional(),
        phone: z.string().trim().regex(EG_MOBILE).optional(),
        preferredLanguage: z.enum(['ar', 'en']).optional(),
      })
      .strict()
      .parse(req.body);
    const user = await prisma.user.update({ where: { id: req.user.id }, data: input, include: userInclude });
    res.json(toUserDto(user));
  }),
);
