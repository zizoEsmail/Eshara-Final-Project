/**
 * Double-booking protection (business rule: one patient per doctor per time).
 *
 * Two layers:
 *  1. `withDoctorLock` serialises "check slot → create" for one doctor inside this process,
 *     so two requests can't both pass the free-slot check at the same moment.
 *  2. `Appointment.slotKey` is UNIQUE in the database and is set while an appointment is active
 *     (Confirmed / CheckedIn / InProgress / Completed). Even with several server instances the
 *     database rejects a second active booking of the same doctor+start (Prisma error P2002).
 *     Cancelled / NoShow appointments clear the key so the slot becomes bookable again.
 */
const HOLDS_SLOT = ['Confirmed', 'CheckedIn', 'InProgress', 'Completed'];

export const slotKeyFor = (doctorId, start, status = 'Confirmed') =>
  HOLDS_SLOT.includes(status) ? `${doctorId}@${new Date(start).toISOString()}` : null;

const locks = new Map();
export async function withDoctorLock(doctorId, fn) {
  const prev = locks.get(doctorId) ?? Promise.resolve();
  let release;
  const current = new Promise((r) => (release = r));
  const chain = prev.then(() => current);
  locks.set(doctorId, chain);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (locks.get(doctorId) === chain) locks.delete(doctorId);
  }
}

export const isUniqueViolation = (e) => e?.code === 'P2002';
