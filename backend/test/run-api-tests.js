/**
 * Runs the API integration tests against a SEPARATE throw-away SQLite database (prisma/test.db),
 * freshly created and seeded with the fictional demo data. Your dev.db is never touched.
 *   npm run test:api
 */
import { execSync, spawnSync } from 'node:child_process';

const env = {
  ...process.env,
  NODE_ENV: 'test',
  DATABASE_URL: 'file:./test.db',
  JWT_SECRET: 'test-only-secret-0123456789abcdef0123456789abcdef',
  JWT_EXPIRES_IN: '2h',
  CORS_ORIGIN: 'http://localhost:5173',
  FRONTEND_URL: 'http://localhost:5173',
  TZ: 'Africa/Cairo',
};

console.log('▶ creating test database (prisma/test.db) …');
execSync('npx prisma db push --force-reset --skip-generate', { stdio: 'inherit', env });
console.log('▶ seeding demo data …');
execSync('node prisma/seed.js', { stdio: 'inherit', env });
console.log('▶ running API tests …');
const r = spawnSync(process.execPath, ['--test', '--test-concurrency=1', 'test/api/*.test.js'], { stdio: 'inherit', env });
process.exit(r.status ?? 1);
