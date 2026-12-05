import { ApiError } from '@/types';
import { sessionStore } from '@/services/api/session';
import { db } from './store';
/** Simulated network latency so loading states are exercised. */
export const delay = (value, ms = 220) => new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
/** Resolve the signed-in mock user from the stored token, mirroring JWT auth. */
export function currentUser() {
  const s = sessionStore.get();
  const id = s?.accessToken.startsWith('mock.') ? s.accessToken.slice(5) : null;
  const u = id ? db().users.find((x) => x.id === id) : undefined;
  if (!u) throw new ApiError(401, 'UNAUTHENTICATED', 'Not signed in');
  return u;
}
export function requireRole(u, ...roles) {
  if (!u.roles.some((r) => roles.includes(r))) throw new ApiError(403, 'FORBIDDEN', 'Forbidden');
}
