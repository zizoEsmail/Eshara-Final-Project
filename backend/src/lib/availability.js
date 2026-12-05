import { atTime, dateKey, toMinutes } from './time.js';
const ACTIVE = ['Confirmed', 'CheckedIn', 'InProgress'];
function openByOwnHours(f, at) {
  if (f.is24Hours) return true;
  const day = at.getDay();
  const mins = at.getHours() * 60 + at.getMinutes();
  const today = f.hours.find((h) => h.dayOfWeek === day);
  if (today && !today.isClosed) {
    const o = toMinutes(today.open);
    const c = toMinutes(today.close);
    if (c > o ? mins >= o && mins < c : mins >= o) return true;
  }
  // Hours from yesterday that run past midnight
  const prev = f.hours.find((h) => h.dayOfWeek === (day + 6) % 7);
  if (prev && !prev.isClosed) {
    const o = toMinutes(prev.open);
    const c = toMinutes(prev.close);
    if (c < o && mins < c) return true;
  }
  return false;
}
/** Business rule 8: a child facility that follows its parent is closed whenever the parent is closed. */
export function isFacilityOpen(f, at, all) {
  if (!openByOwnHours(f, at)) return false;
  if (f.followsParentHours && f.parentFacilityId) {
    const parent = all.find((p) => p.id === f.parentFacilityId);
    if (parent && !isFacilityOpen(parent, at, all)) return false;
  }
  return true;
}
export function computeSlots(a, day, facility, allFacilities, doctorAppointments, now = new Date()) {
  const key = dateKey(day);
  const overrides = a.overrides.filter((o) => o.date === key);
  if (overrides.some((o) => o.isUnavailable && !o.start)) return [];
  const windows = a.schedules.filter((s) => s.dayOfWeek === day.getDay()).map((s) => [toMinutes(s.start), toMinutes(s.end)]);
  for (const o of overrides) if (!o.isUnavailable && o.start && o.end) windows.push([toMinutes(o.start), toMinutes(o.end)]);
  const blocked = overrides.filter((o) => o.isUnavailable && o.start && o.end).map((o) => [toMinutes(o.start), toMinutes(o.end)]);
  const busy = doctorAppointments
    .filter((ap) => ACTIVE.includes(ap.status))
    .map((ap) => [new Date(ap.start).getTime(), new Date(ap.end).getTime()]);
  const slots = [];
  const seen = new Set();
  for (const [ws, we] of windows.sort((x, y) => x[0] - y[0])) {
    for (let m = ws; m + a.slotMinutes <= we; m += a.slotMinutes) {
      if (seen.has(m)) continue;
      seen.add(m);
      const start = atTime(day, m);
      const end = atTime(day, m + a.slotMinutes);
      const inBlock = blocked.some(([bs, be]) => m < be && m + a.slotMinutes > bs);
      // A doctor cannot be in two places: check overlap across ALL of the doctor's assignments.
      const taken = busy.some(([bs, be]) => start.getTime() < be && end.getTime() > bs);
      const open = isFacilityOpen(facility, start, allFacilities);
      slots.push({ start: start.toISOString(), end: end.toISOString(), available: !inBlock && !taken && open && start > now });
    }
  }
  return slots;
}
