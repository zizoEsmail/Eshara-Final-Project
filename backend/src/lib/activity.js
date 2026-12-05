import { prisma } from './prisma.js';

/** In-app notification (bilingual). Silently skips users that no longer exist. */
export async function notify(userId, category, title, body, link) {
  if (!userId) return;
  const exists = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!exists) return;
  await prisma.notification.create({
    data: { userId, category, titleEn: title.en, titleAr: title.ar, bodyEn: body.en, bodyAr: body.ar, link: link ?? null },
  });
}

/** Admin-visible audit trail. */
export async function audit(userId, action, entity) {
  await prisma.auditLog.create({ data: { userId, action, entity } });
}

export const L = (en, ar) => ({ en, ar });
