// Business rules that don't need a database: slot generation, opening hours, double-booking lock.
process.env.TZ = 'Africa/Cairo';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { computeSlots, isFacilityOpen } = await import('../../src/lib/availability.js');
const { slotKeyFor, withDoctorLock } = await import('../../src/lib/booking.js');

// a Sunday far in the future so "start > now" never hides slots
const SUNDAY = new Date(2031, 0, 5);
const facility = { id: 1, is24Hours: false, hours: [{ dayOfWeek: 0, open: '09:00', close: '22:00', isClosed: false }] };
const assignment = { id: 7, slotMinutes: 20, schedules: [{ dayOfWeek: 0, start: '17:00', end: '18:00' }], overrides: [] };

test('slots follow the weekly schedule in Cairo local time', () => {
  const slots = computeSlots(assignment, SUNDAY, facility, [facility], []);
  assert.equal(slots.length, 3);
  assert.equal(new Date(slots[0].start).getHours(), 17);
  assert.ok(slots.every((s) => s.available));
});

test('a booked appointment (at any workplace) blocks the overlapping slot', () => {
  const s = computeSlots(assignment, SUNDAY, facility, [facility], []);
  const taken = [{ status: 'Confirmed', start: s[1].start, end: s[1].end }];
  const after = computeSlots(assignment, SUNDAY, facility, [facility], taken);
  assert.deepEqual(after.map((x) => x.available), [true, false, true]);
});

test('cancelled appointments free the slot again', () => {
  const s = computeSlots(assignment, SUNDAY, facility, [facility], []);
  const after = computeSlots(assignment, SUNDAY, facility, [facility], [{ status: 'Cancelled', start: s[0].start, end: s[0].end }]);
  assert.ok(after[0].available);
});

test('a full-day override removes all slots; a partial block removes only its range', () => {
  const day = { ...assignment, overrides: [{ date: '2031-01-05', isUnavailable: true }] };
  assert.equal(computeSlots(day, SUNDAY, facility, [facility], []).length, 0);
  const part = { ...assignment, overrides: [{ date: '2031-01-05', isUnavailable: true, start: '17:20', end: '17:40' }] };
  assert.deepEqual(computeSlots(part, SUNDAY, facility, [facility], []).map((x) => x.available), [true, false, true]);
});

test('no slots are bookable while the facility is closed', () => {
  const closed = { ...facility, hours: [{ dayOfWeek: 0, open: '09:00', close: '17:20', isClosed: false }] };
  assert.deepEqual(computeSlots(assignment, SUNDAY, closed, [closed], []).map((x) => x.available), [true, false, false]);
});

test('opening hours past midnight and child facilities following the parent', () => {
  const night = { id: 2, is24Hours: false, hours: [{ dayOfWeek: 0, open: '20:00', close: '02:00' }] };
  assert.ok(isFacilityOpen(night, new Date(2031, 0, 6, 1, 0), [night])); // Monday 01:00
  assert.ok(!isFacilityOpen(night, new Date(2031, 0, 6, 3, 0), [night]));
  const child = { id: 3, is24Hours: true, hours: [], followsParentHours: true, parentFacilityId: 2 };
  assert.ok(!isFacilityOpen(child, new Date(2031, 0, 5, 12, 0), [night, child]));
});

test('slot key: same doctor+time collide, cancelled/no-show free the key', () => {
  const t = '2031-01-05T15:00:00.000Z';
  assert.equal(slotKeyFor(1, t), slotKeyFor(1, new Date(t)));
  assert.notEqual(slotKeyFor(1, t), slotKeyFor(2, t));
  assert.equal(slotKeyFor(1, t, 'Cancelled'), null);
  assert.equal(slotKeyFor(1, t, 'NoShow'), null);
  assert.ok(slotKeyFor(1, t, 'Completed'));
});

test('doctor lock runs check-then-book one request at a time', async () => {
  let inside = 0;
  let maxInside = 0;
  const booked = [];
  await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      withDoctorLock(1, async () => {
        inside++;
        maxInside = Math.max(maxInside, inside);
        await new Promise((r) => setTimeout(r, 5));
        if (booked.length === 0) booked.push(i); // "is the slot free?" → book
        inside--;
      }),
    ),
  );
  assert.equal(maxInside, 1);
  assert.equal(booked.length, 1);
});
