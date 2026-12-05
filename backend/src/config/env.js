// All schedules and opening hours are Egyptian local time — make the server use it everywhere.
process.env.TZ = process.env.TZ || 'Africa/Cairo';

import { z } from 'zod';

/** Validated configuration — the server refuses to start with a missing or weak setting. */
const schema = z.object({
  PORT: z.coerce.number().default(5080),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('2h'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // used to build links in e-mails (password reset)
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  // optional: folder for private uploads (persistent disk in production)
  UPLOAD_DIR: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
// extra rules that only make sense in production
if (parsed.success && parsed.data.NODE_ENV === 'production') {
  const d = parsed.data;
  const problems = [];
  if (/localhost|127\.0\.0\.1/.test(d.CORS_ORIGIN)) problems.push('CORS_ORIGIN must be the deployed frontend URL, not localhost');
  if (/localhost|127\.0\.0\.1/.test(d.FRONTEND_URL)) problems.push('FRONTEND_URL must be the deployed frontend URL, not localhost');
  if (!d.DATABASE_URL.startsWith('postgres')) problems.push('DATABASE_URL must be a PostgreSQL URL in production');
  if (/change-me|example|secret123/i.test(d.JWT_SECRET)) problems.push('JWT_SECRET looks like a placeholder');
  if (problems.length) {
    parsed.success = false;
    parsed.error = { issues: problems.map((message) => ({ path: ['production'], message })) };
  }
}
if (!parsed.success) {
  console.error('❌ Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(`   ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean),
  isProd: parsed.data.NODE_ENV === 'production',
};
