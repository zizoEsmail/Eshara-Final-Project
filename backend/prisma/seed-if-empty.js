/**
 * Production start helper: seeds the fictional demo data only when the database is empty
 * (first deploy). Later deploys keep whatever data the demo has collected.
 */
import { spawnSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const users = await prisma.user.count();
await prisma.$disconnect();
if (users > 0) {
  console.log(`ℹ database already has ${users} users — skipping demo seed`);
} else {
  console.log('ℹ empty database — seeding demo data');
  const r = spawnSync(process.execPath, ['prisma/seed.js'], { stdio: 'inherit', env: process.env });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
