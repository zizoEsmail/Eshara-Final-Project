import { env } from './config/env.js';
import { app } from './app.js';
import { expireReservations } from './modules/patient/patient.routes.js';
import { prisma } from './lib/prisma.js';

const server = app.listen(env.PORT, () => {
  console.log(`✅ Hakeem API running on http://localhost:${env.PORT}/api/v1  (${env.NODE_ENV})`);
});

// Business rule: a medicine reservation is held for 24 h, then released back to stock.
// Expired holds are also released lazily on every reservation read/write; this job makes
// sure stock comes back even when nobody opens those pages.
const EXPIRY_EVERY_MS = 60_000;
setInterval(() => {
  expireReservations().catch((e) => console.error('[expiry job]', e.message));
}, EXPIRY_EVERY_MS).unref();

// Hosts (Render, Docker) send SIGTERM on redeploy — finish open requests, then close the DB pool.
for (const sig of ['SIGTERM', 'SIGINT'])
  process.on(sig, () => {
    server.close(() => prisma.$disconnect().finally(() => process.exit(0)));
    setTimeout(() => process.exit(0), 10_000).unref();
  });
