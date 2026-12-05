/**
 * HAKEEM API integration tests — real Express app + real Prisma DB (prisma/test.db, demo data).
 * Run with:  npm run test:api   (never run against dev.db)
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

if (!String(process.env.DATABASE_URL).includes('test.db')) throw new Error('Refusing to run: use `npm run test:api` (test database only)');

const { app } = await import('../../src/app.js');
const { prisma } = await import('../../src/lib/prisma.js');
const { expireReservations } = await import('../../src/modules/patient/patient.routes.js');

const PASSWORD = 'Demo@1234';
let server;
let base;
const tok = {};

async function api(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const r = await fetch(base + path, { method, headers, body: payload });
  const ct = r.headers.get('content-type') ?? '';
  const data = ct.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer());
  return { status: r.status, data, headers: r.headers };
}
const login = async (email) => {
  const r = await api('POST', '/auth/login', { body: { email, password: PASSWORD } });
  assert.equal(r.status, 200, `login ${email}: ${JSON.stringify(r.data)}`);
  return r.data.accessToken;
};
const localDate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4a30000000049454e44ae426082', 'hex');
const fileForm = (fields, field, buf, name, type) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.append(k, String(v));
  f.append(field, new Blob([buf], { type }), name);
  return f;
};

before(async () => {
  await new Promise((r) => {
    server = app.listen(0, '127.0.0.1', r);
  });
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  for (const [k, email] of Object.entries({
    patient: 'patient@hakeem.demo', p2: 'amira@hakeem.demo', p3: 'hassan@hakeem.demo', p4: 'mariam@hakeem.demo',
    doctor: 'doctor@hakeem.demo', facility: 'facility@hakeem.demo', pharm: 'pharmacist@hakeem.demo', lab: 'lab@hakeem.demo',
    admin: 'admin@hakeem.demo', pendingPharm: 'reda@hakeem.demo', pendingDoc: 'nabil@hakeem.demo',
  }))
    tok[k] = await login(email);
});
after(async () => {
  server?.close();
  await prisma.$disconnect();
});

// ───────────────────────── authentication & authorisation ─────────────────────────
test('health check', async () => {
  const r = await api('GET', '/health');
  assert.equal(r.status, 200);
  assert.equal(r.data.status, 'ok');
});

test('wrong password → 401, no token → 401, wrong role → 403', async () => {
  const bad = await api('POST', '/auth/login', { body: { email: 'patient@hakeem.demo', password: 'Wrong@1234' } });
  assert.equal(bad.status, 401);
  assert.equal(bad.data.code, 'INVALID_CREDENTIALS');
  assert.equal((await api('GET', '/appointments')).status, 401);
  assert.equal((await api('GET', '/admin/stats', { token: tok.patient })).status, 403);
  assert.equal((await api('GET', '/manage/pharmacies', { token: tok.lab })).status, 403);
  assert.equal((await api('GET', '/doctor/appointments', { token: tok.patient })).status, 403);
  assert.equal((await api('GET', '/admin/stats', { token: tok.admin })).status, 200);
});

test('public sign-up can never create an Admin (or any provider role)', async () => {
  const r = await api('POST', '/auth/register', {
    body: { fullNameAr: 'مستخدم تجريبي', fullNameEn: 'Test User', email: `t${Date.now()}@test.demo`, phone: '01012345678', password: 'Test@1234', role: 'Admin', roles: ['Admin'] },
  });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.deepEqual(r.data.user.roles, ['Patient']);
});

test('unverified providers cannot use their dashboards', async () => {
  const a = await api('GET', '/manage/pharmacies', { token: tok.pendingPharm });
  assert.equal(a.status, 403);
  assert.equal(a.data.code, 'NOT_VERIFIED');
  const b = await api('GET', '/doctor/appointments', { token: tok.pendingDoc });
  assert.equal(b.status, 403);
  assert.equal(b.data.code, 'NOT_VERIFIED');
  assert.equal((await api('GET', '/manage/verification', { token: tok.pendingPharm })).status, 200);
});

// ───────────────────────── appointments: no double booking ─────────────────────────
async function findFreeSlot(skip = new Set()) {
  const docs = await api('GET', '/doctors');
  for (const d of docs.data.items)
    for (const a of d.assignments ?? []) {
      for (let i = 1; i <= 21; i++) {
        const day = new Date();
        day.setDate(day.getDate() + i);
        const s = await api('GET', `/assignments/${a.id}/slots?date=${localDate(day)}`);
        if (s.status !== 200) break;
        const slot = s.data.find((x) => x.available && !skip.has(`${a.id}@${x.start}`));
        if (slot) return { assignmentId: a.id, start: slot.start };
      }
    }
  throw new Error('no free slot found in demo data');
}

test('concurrent bookings of the same slot: exactly one succeeds', async () => {
  const slot = await findFreeSlot();
  const results = await Promise.all(
    [tok.patient, tok.p2, tok.p3, tok.p4, tok.patient, tok.p2].map((token) => api('POST', '/appointments', { token, body: slot })),
  );
  const ok = results.filter((r) => r.status === 201);
  const conflicts = results.filter((r) => r.status === 409);
  assert.equal(ok.length, 1, `statuses: ${results.map((r) => r.status)}`);
  assert.equal(conflicts.length, results.length - 1);
  assert.ok(conflicts.every((r) => r.data.code === 'APPOINTMENT_CONFLICT'));
  const inDb = await prisma.appointment.count({ where: { start: new Date(slot.start), status: 'Confirmed', assignmentId: slot.assignmentId } });
  assert.equal(inDb, 1);
});

test('only the owner can cancel; a cancelled slot can be booked again', async () => {
  const slot = await findFreeSlot();
  const a = await api('POST', '/appointments', { token: tok.p3, body: slot });
  assert.equal(a.status, 201);
  assert.equal((await api('POST', `/appointments/${a.data.id}/cancel`, { token: tok.p4, body: {} })).status, 404);
  assert.equal((await api('POST', `/appointments/${a.data.id}/cancel`, { token: tok.p3, body: { reason: 'test' } })).status, 200);
  assert.equal((await api('POST', `/appointments/${a.data.id}/cancel`, { token: tok.p3, body: {} })).status, 422); // already cancelled
  const again = await api('POST', '/appointments', { token: tok.p4, body: slot });
  assert.equal(again.status, 201, JSON.stringify(again.data));
});

test('a past or invented time cannot be booked', async () => {
  const slot = await findFreeSlot();
  const r = await api('POST', '/appointments', { token: tok.patient, body: { ...slot, start: '2020-01-01T10:00:00.000Z' } });
  assert.equal(r.status, 409);
  const odd = new Date(new Date(slot.start).getTime() + 7 * 60000).toISOString(); // not on the slot grid
  assert.equal((await api('POST', '/appointments', { token: tok.patient, body: { ...slot, start: odd } })).status, 409);
});

test('doctor status flow is enforced server-side', async () => {
  const appts = await api('GET', '/doctor/appointments', { token: tok.doctor });
  assert.equal(appts.status, 200);
  const confirmed = appts.data.find((a) => a.status === 'Confirmed');
  assert.ok(confirmed, 'demo doctor has a confirmed appointment');
  const jump = await api('POST', `/doctor/appointments/${confirmed.id}/status`, { token: tok.doctor, body: { status: 'Completed' } });
  assert.equal(jump.status, 422);
});

// ───────────────────────── medicine stock ─────────────────────────
async function pharmacyItem() {
  const branches = await api('GET', '/manage/pharmacies', { token: tok.pharm });
  assert.equal(branches.status, 200);
  const branch = branches.data.find((b) => b.status !== 'Suspended') ?? branches.data[0];
  const inv = await api('GET', `/manage/pharmacies/${branch.id}/inventory`, { token: tok.pharm });
  return { branch, item: inv.data[0] };
}

test('concurrent reservations never oversell the last units', async () => {
  const { item } = await pharmacyItem();
  const fresh = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  const setQty = await api('PUT', `/manage/inventory/${item.id}`, { token: tok.pharm, body: { quantity: fresh.reservedQuantity + 3, price: fresh.price } });
  assert.equal(setQty.status, 200, JSON.stringify(setQty.data));
  const tokens = [tok.patient, tok.p2, tok.p3, tok.p4, tok.patient, tok.p2, tok.p3];
  const results = await Promise.all(tokens.map((token) => api('POST', '/reservations', { token, body: { inventoryId: item.id, quantity: 1 } })));
  const ok = results.filter((r) => r.status === 201).length;
  assert.ok(results.every((r) => r.status === 201 || r.status === 409), `statuses: ${results.map((r) => r.status)}`);
  const after = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  assert.ok(after.reservedQuantity <= after.quantity, 'reserved must never exceed quantity');
  assert.equal(after.reservedQuantity, fresh.reservedQuantity + ok);
  assert.ok(ok >= 1 && ok <= 3, `between 1 and 3 succeed (got ${ok})`);
});

test('expired reservations release stock exactly once', async () => {
  const { item } = await pharmacyItem();
  const inv = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  await api('PUT', `/manage/inventory/${item.id}`, { token: tok.pharm, body: { quantity: inv.reservedQuantity + 5, price: inv.price } });
  const r = await api('POST', '/reservations', { token: tok.p4, body: { inventoryId: item.id, quantity: 2 } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  const before = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  await prisma.reservation.update({ where: { id: r.data.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
  await Promise.all([expireReservations(), expireReservations(), expireReservations()]);
  const res = await prisma.reservation.findUnique({ where: { id: r.data.id } });
  const afterInv = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  assert.equal(res.status, 'Expired');
  assert.equal(afterInv.reservedQuantity, before.reservedQuantity - 2);
  // the patient can no longer cancel it, and cancelling can't release again
  assert.equal((await api('POST', `/reservations/${r.data.id}/cancel`, { token: tok.p4 })).status, 422);
});

test('pharmacist status flow: Pending cannot jump to Collected; other pharmacies cannot touch it', async () => {
  const { item } = await pharmacyItem();
  const r = await api('POST', '/reservations', { token: tok.p3, body: { inventoryId: item.id, quantity: 1 } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal((await api('POST', `/manage/reservations/${r.data.id}/status`, { token: tok.pharm, body: { status: 'Collected' } })).status, 422);
  assert.equal((await api('POST', `/manage/reservations/${r.data.id}/status`, { token: tok.lab, body: { status: 'Ready' } })).status, 403);
  assert.equal((await api('POST', `/manage/reservations/${r.data.id}/status`, { token: tok.pharm, body: { status: 'Ready' } })).status, 200);
  const before = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  assert.equal((await api('POST', `/manage/reservations/${r.data.id}/status`, { token: tok.pharm, body: { status: 'Collected' } })).status, 200);
  const after = await prisma.inventoryItem.findUnique({ where: { id: item.id } });
  assert.equal(after.quantity, before.quantity - 1);
  assert.equal(after.reservedQuantity, before.reservedQuantity - 1);
});

test('a suspended pharmacy disappears from discovery and takes no reservations', async () => {
  const { branch, item } = await pharmacyItem();
  assert.equal((await api('PUT', `/admin/facilities/${branch.id}/status`, { token: tok.admin, body: { status: 'Suspended' } })).status, 200);
  try {
    const list = await api('GET', '/facilities');
    assert.ok(!list.data.items.some((f) => f.id === branch.id));
    assert.equal((await api('GET', `/facilities/${branch.id}`)).status, 404);
    assert.equal((await api('POST', '/reservations', { token: tok.patient, body: { inventoryId: item.id, quantity: 1 } })).status, 404);
  } finally {
    await api('PUT', `/admin/facilities/${branch.id}/status`, { token: tok.admin, body: { status: 'Active' } });
  }
});

// ───────────────────────── lab results: real file + private access ─────────────────────────
test('lab result upload validates the file and only the owner patient can download it', async () => {
  const labs = await api('GET', '/manage/labs', { token: tok.lab });
  assert.equal(labs.status, 200);
  let labId;
  let testId;
  for (const l of labs.data) {
    const tests = await api('GET', `/manage/labs/${l.id}/tests`, { token: tok.lab });
    const offered = tests.data.find((t) => t.offered);
    if (offered) {
      labId = l.id;
      testId = offered.test.id;
      break;
    }
  }
  assert.ok(labId, 'demo lab offers at least one test');
  const when = new Date(Date.now() + 2 * 86400000).toISOString();
  const order = await api('POST', '/lab-orders', { token: tok.patient, body: { facilityId: labId, testIds: [testId], homeCollection: false, scheduledAt: when } });
  assert.equal(order.status, 201, JSON.stringify(order.data));
  const oid = order.data.id;

  // Requested → Ready directly is not allowed
  assert.equal((await api('POST', `/manage/lab-orders/${oid}/status`, { token: tok.lab, body: { status: 'Ready' } })).status, 422);
  // can't release before processing
  assert.equal((await api('POST', `/manage/lab-orders/${oid}/results`, { token: tok.lab, form: fileForm({ summary: 'x' }, 'file', PDF, 'r.pdf', 'application/pdf') })).status, 422);
  assert.equal((await api('POST', `/manage/lab-orders/${oid}/status`, { token: tok.lab, body: { status: 'SampleCollected' } })).status, 200);
  assert.equal((await api('POST', `/manage/lab-orders/${oid}/status`, { token: tok.lab, body: { status: 'Processing' } })).status, 200);

  // a fake PDF (wrong content) and a wrong type are rejected
  const fake = await api('POST', `/manage/lab-orders/${oid}/results`, { token: tok.lab, form: fileForm({}, 'file', Buffer.from('MZ not a pdf'), 'r.pdf', 'application/pdf') });
  assert.equal(fake.status, 400);
  const exe = await api('POST', `/manage/lab-orders/${oid}/results`, { token: tok.lab, form: fileForm({}, 'file', Buffer.from('hello'), 'r.exe', 'application/x-msdownload') });
  assert.equal(exe.status, 400);
  // missing file
  const none = new FormData();
  none.append('summary', 'no file');
  assert.equal((await api('POST', `/manage/lab-orders/${oid}/results`, { token: tok.lab, form: none })).status, 400);

  const ok = await api('POST', `/manage/lab-orders/${oid}/results`, {
    token: tok.lab,
    form: fileForm({ summary: 'All values within normal range.' }, 'file', PDF, 'CBC result.pdf', 'application/pdf'),
  });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal(ok.data.status, 'Ready');
  assert.equal(ok.data.result.hasFile, true);
  assert.equal(ok.data.result.fileName, 'CBC result.pdf');

  const mine = await api('GET', `/lab-orders/${oid}/result`, { token: tok.patient });
  assert.equal(mine.status, 200);
  assert.ok(mine.data.subarray(0, 4).toString() === '%PDF');
  assert.match(mine.headers.get('cache-control') ?? '', /no-store/);
  assert.equal((await api('GET', `/lab-orders/${oid}/result`, { token: tok.p2 })).status, 404); // another patient
  assert.equal((await api('GET', `/lab-orders/${oid}/result`)).status, 401);
  assert.equal((await api('GET', `/manage/lab-orders/${oid}/result`, { token: tok.lab })).status, 200);
  assert.equal((await api('GET', `/manage/lab-orders/${oid}/result`, { token: tok.patient })).status, 403);
  // uploads are not reachable as static files
  const stored = await prisma.labOrder.findUnique({ where: { id: oid } });
  assert.equal((await api('GET', `/../uploads/lab-results/${stored.resultFileKey}`)).status, 404);
});

test('a patient cannot order tests from a pharmacy (wrong facility type)', async () => {
  const { branch } = await pharmacyItem();
  const r = await api('POST', '/lab-orders', {
    token: tok.patient,
    body: { facilityId: branch.id, testIds: [1], homeCollection: false, scheduledAt: new Date(Date.now() + 86400000).toISOString() },
  });
  assert.equal(r.status, 404);
});

// ───────────────────────── provider verification documents ─────────────────────────
test('provider documents: content checked on upload, only admins can open them', async () => {
  const email = `prov${Date.now()}@test.demo`;
  const fields = { fullNameAr: 'صيدلي تجريبي', fullNameEn: 'Test Pharmacist', email, phone: '01112345678', password: 'Test@1234', role: 'Pharmacist', organizationName: 'Test Pharmacy', licenseNumber: 'PH-12345' };
  const fake = await api('POST', '/auth/register-provider', { form: fileForm(fields, 'documents', Buffer.from('not an image'), 'license.png', 'image/png') });
  assert.equal(fake.status, 400);
  const reg = await api('POST', '/auth/register-provider', { form: fileForm(fields, 'documents', PNG, 'license.png', 'image/png') });
  assert.equal(reg.status, 201, JSON.stringify(reg.data));
  assert.deepEqual(reg.data.user.roles, ['Pharmacist']);
  assert.equal(reg.data.user.verificationStatus, 'Pending');

  const list = await api('GET', '/admin/verifications', { token: tok.admin });
  const v = list.data.find((x) => x.user.email === email);
  assert.ok(v);
  const doc = v.documents[0];
  assert.equal((await api('GET', `/admin/verifications/${v.id}/documents/${doc}`, { token: tok.admin })).status, 200);
  assert.equal((await api('GET', `/admin/verifications/${v.id}/documents/other.png`, { token: tok.admin })).status, 404);
  assert.equal((await api('GET', `/admin/verifications/${v.id}/documents/${doc}`, { token: tok.patient })).status, 403);

  // approval → the provider can now use the dashboard
  assert.equal((await api('POST', `/admin/verifications/${v.id}/approve`, { token: tok.admin, body: {} })).status, 200);
  const t = (await api('POST', '/auth/login', { body: { email, password: 'Test@1234' } })).data.accessToken;
  const empty = await api('GET', '/manage/pharmacies', { token: t });
  assert.equal(empty.status, 200);
  assert.equal(empty.data.length, 0);

  // …and can open their first branch, which then shows up in public discovery
  const branch = {
    name: { en: 'Test Pharmacy Tanta', ar: 'صيدلية تجريبية طنطا' },
    address: { en: '12 El-Galaa St', ar: '١٢ شارع الجلاء' },
    city: { en: 'Tanta', ar: 'طنطا' },
    phone: '0403331234',
    lat: 30.79,
    lng: 31.0,
  };
  const created = await api('POST', '/manage/facilities', { token: t, body: branch });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.type, 'Pharmacy');
  assert.equal(created.data.hours.length, 7);
  assert.equal((await api('GET', '/manage/pharmacies', { token: t })).data.length, 1);
  assert.ok((await api('GET', '/facilities')).data.items.some((f) => f.id === created.data.id));
  // a pharmacist cannot open a hospital; coordinates outside Egypt are refused; patients can't create branches
  assert.equal((await api('POST', '/manage/facilities', { token: t, body: { ...branch, type: 'Hospital' } })).status, 403);
  assert.equal((await api('POST', '/manage/facilities', { token: t, body: { ...branch, lat: 48.8, lng: 2.3 } })).status, 400);
  assert.equal((await api('POST', '/manage/facilities', { token: tok.patient, body: branch })).status, 403);
  assert.equal((await api('POST', '/manage/facilities', { token: tok.pendingPharm, body: branch })).status, 403);
});

// ───────────────────────── medical records isolation & bilingual data ─────────────────────────
test('patients only ever see their own medical records', async () => {
  for (const key of ['p2', 'patient']) {
    const me = await api('GET', '/me', { token: tok[key] });
    for (const path of ['/prescriptions', '/lab-orders', '/reservations', '/appointments']) {
      const r = await api('GET', path, { token: tok[key] });
      assert.equal(r.status, 200, path);
      assert.ok(r.data.items.every((x) => x.patientId === me.data.id), `${path} leaked another patient's data`);
    }
  }
});

test('notifications are bilingual and dates are ISO-8601', async () => {
  const r = await api('GET', '/notifications', { token: tok.patient });
  assert.equal(r.status, 200);
  assert.ok(r.data.items.length > 0);
  for (const n of r.data.items) {
    assert.ok(n.title.en && n.title.ar, 'title in both languages');
    assert.ok(n.body.en && n.body.ar, 'body in both languages');
    assert.ok(!Number.isNaN(Date.parse(n.createdAt)));
  }
});

test('bad input returns ProblemDetails, never a stack trace', async () => {
  const r = await api('POST', '/appointments', { token: tok.patient, body: { assignmentId: 'abc' } });
  assert.equal(r.status, 400);
  assert.equal(r.data.code, 'VALIDATION_ERROR');
  assert.ok(!JSON.stringify(r.data).includes('at '));
});

// ───────────────────────── profiles & patient uploads (Phase 3) ─────────────────────────
test('a user edits their own profile and changes their password', async () => {
  const r = await api('PUT', '/me', { token: tok.p4, body: { phone: '01223334444', fullNameEn: 'Mariam Tarek Ali' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.phone, '01223334444');
  // roles / e-mail can never be changed this way
  assert.equal((await api('PUT', '/me', { token: tok.p4, body: { roles: ['Admin'] } })).status, 400);
  assert.equal((await api('PUT', '/me', { token: tok.p4, body: { email: 'x@y.z' } })).status, 400);

  const wrong = await api('PUT', '/me/password', { token: tok.p4, body: { currentPassword: 'Nope@1234', newPassword: 'NewPass@123' } });
  assert.equal(wrong.status, 400);
  assert.equal(wrong.data.code, 'WRONG_PASSWORD');
  assert.equal((await api('PUT', '/me/password', { token: tok.p4, body: { currentPassword: PASSWORD, newPassword: 'short' } })).status, 400);
  assert.equal((await api('PUT', '/me/password', { token: tok.p4, body: { currentPassword: PASSWORD, newPassword: 'NewPass@123' } })).status, 204);
  assert.equal((await api('POST', '/auth/login', { body: { email: 'mariam@hakeem.demo', password: 'NewPass@123' } })).status, 200);
  assert.equal((await api('POST', '/auth/login', { body: { email: 'mariam@hakeem.demo', password: PASSWORD } })).status, 401);
  // restore the demo password for anyone re-running by hand
  assert.equal((await api('PUT', '/me/password', { token: tok.p4, body: { currentPassword: 'NewPass@123', newPassword: PASSWORD } })).status, 204);
});

test('a doctor edits their public profile (title, bio, specialties, qualifications)', async () => {
  const body = {
    title: { en: 'Consultant Cardiologist', ar: 'استشاري أمراض القلب' },
    bio: { en: 'Heart care for adults.', ar: 'رعاية القلب للبالغين.' },
    gender: 'male',
    yearsOfExperience: 15,
    specialtyIds: [1, 2],
    qualifications: [{ title: { en: 'MD Cardiology', ar: 'دكتوراه القلب' }, institution: { en: 'Tanta University', ar: 'جامعة طنطا' }, year: 2012 }],
  };
  const r = await api('PUT', '/doctor/profile', { token: tok.doctor, body });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.specialtyIds.sort(), [1, 2]);
  assert.equal(r.data.qualifications.length, 1);
  const pub = await api('GET', `/doctors/${r.data.id}`);
  assert.equal((pub.data.doctor ?? pub.data).title.en, 'Consultant Cardiologist');
  assert.equal((await api('PUT', '/doctor/profile', { token: tok.doctor, body: { ...body, specialtyIds: [9999] } })).status, 422);
  assert.equal((await api('PUT', '/doctor/profile', { token: tok.doctor, body: { ...body, specialtyIds: [] } })).status, 400);
  assert.equal((await api('PUT', '/doctor/profile', { token: tok.patient, body })).status, 403);
});

test('patient prescription uploads are private to their owner', async () => {
  const fake = await api('POST', '/prescriptions/uploads', { token: tok.patient, form: fileForm({}, 'file', Buffer.from('nope'), 'rx.png', 'image/png') });
  assert.equal(fake.status, 400);
  const up = await api('POST', '/prescriptions/uploads', { token: tok.patient, form: fileForm({ note: 'Dr. Samy — Dec' }, 'file', PNG, 'روشتة.png', 'image/png') });
  assert.equal(up.status, 201, JSON.stringify(up.data));
  assert.equal(up.data.fileName, 'روشتة.png');
  const list = await api('GET', '/prescriptions/uploads', { token: tok.patient });
  assert.ok(list.data.items.some((d) => d.id === up.data.id));
  assert.ok(!(await api('GET', '/prescriptions/uploads', { token: tok.p2 })).data.items.some((d) => d.id === up.data.id));
  assert.equal((await api('GET', `/prescriptions/uploads/${up.data.id}/file`, { token: tok.patient })).status, 200);
  assert.equal((await api('GET', `/prescriptions/uploads/${up.data.id}/file`, { token: tok.p2 })).status, 404);
  assert.equal((await api('DELETE', `/prescriptions/uploads/${up.data.id}`, { token: tok.p2 })).status, 404);
  assert.equal((await api('POST', '/prescriptions/uploads', { token: tok.doctor, form: fileForm({}, 'file', PNG, 'rx.png', 'image/png') })).status, 403);
  assert.equal((await api('DELETE', `/prescriptions/uploads/${up.data.id}`, { token: tok.patient })).status, 204);
  assert.equal((await api('GET', `/prescriptions/uploads/${up.data.id}/file`, { token: tok.patient })).status, 404);
});

// ───────────────────────── patient record, catalog, private clinic (Phase 3b) ─────────────────────────
test('a doctor opens the record of their own patients only (and it is audited)', async () => {
  const me = (await api('GET', '/me', { token: tok.patient })).data;
  // the patient uploads a document the doctor should be able to open
  const doc = await api('POST', '/prescriptions/uploads', { token: tok.patient, form: fileForm({ note: 'old prescription' }, 'file', PDF, 'old.pdf', 'application/pdf') });
  assert.equal(doc.status, 201);

  const r = await api('GET', `/doctor/patients/${me.id}`, { token: tok.doctor });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.patient.id, me.id);
  assert.ok(r.data.appointments.length >= 1);
  assert.ok(r.data.appointments.every((a) => a.patientId === me.id));
  assert.ok(Array.isArray(r.data.prescriptions) && Array.isArray(r.data.labOrders));
  assert.ok(r.data.documents.some((d) => d.id === doc.data.id));

  // files inside the record
  assert.equal((await api('GET', `/doctor/patients/${me.id}/documents/${doc.data.id}`, { token: tok.doctor })).status, 200);
  const withFile = r.data.labOrders.find((o) => o.result?.hasFile);
  if (withFile) assert.equal((await api('GET', `/doctor/patients/${me.id}/lab-orders/${withFile.id}/result`, { token: tok.doctor })).status, 200);

  // someone who never booked with this doctor → 404 (no hint that the account exists)
  assert.equal((await api('GET', '/doctor/patients/u-admin', { token: tok.doctor })).status, 404);
  // a document of another patient can't be fetched through this patient's record
  const other = await api('POST', '/prescriptions/uploads', { token: tok.p2, form: fileForm({}, 'file', PDF, 'p2.pdf', 'application/pdf') });
  assert.equal((await api('GET', `/doctor/patients/${me.id}/documents/${other.data.id}`, { token: tok.doctor })).status, 404);
  // patients / unverified doctors can't use it
  assert.equal((await api('GET', `/doctor/patients/${me.id}`, { token: tok.p2 })).status, 403);
  assert.equal((await api('GET', `/doctor/patients/${me.id}`, { token: tok.pendingDoc })).status, 403);

  const logs = await api('GET', '/admin/audit-logs', { token: tok.admin });
  assert.ok(logs.data.some((l) => l.action === 'PatientRecordViewed' && l.entity.includes(me.id)));
});

test('admin adds a medicine and a lab test; providers can then offer them', async () => {
  const med = {
    name: { en: 'Testocid', ar: 'تستوسيد' }, genericName: 'Testazole', strength: '20 mg',
    dosageForm: { en: 'Capsules', ar: 'كبسولات' }, manufacturer: 'Demo Pharma', requiresPrescription: false,
  };
  const m = await api('POST', '/admin/medicines', { token: tok.admin, body: med });
  assert.equal(m.status, 201, JSON.stringify(m.data));
  assert.equal((await api('POST', '/admin/medicines', { token: tok.admin, body: med })).status, 409);
  assert.equal((await api('POST', '/admin/medicines', { token: tok.pharm, body: { ...med, strength: '40 mg' } })).status, 403);
  // the pharmacist stocks it, and patients can find it
  const branches = await api('GET', '/manage/pharmacies', { token: tok.pharm });
  const add = await api('POST', `/manage/pharmacies/${branches.data[0].id}/inventory`, { token: tok.pharm, body: { medicineId: m.data.id, quantity: 12, price: 55 } });
  assert.equal(add.status, 201, JSON.stringify(add.data));
  const avail = await api('GET', `/medicines/${m.data.id}/availability`);
  assert.equal(avail.status, 200);

  const t = await api('POST', '/admin/lab-tests', { token: tok.admin, body: { code: 'vitd3', name: { en: 'Vitamin D3 (test)', ar: 'فيتامين د٣ (تجريبي)' } } });
  assert.equal(t.status, 201, JSON.stringify(t.data));
  assert.equal(t.data.code, 'VITD3');
  assert.equal((await api('POST', '/admin/lab-tests', { token: tok.admin, body: { code: 'VITD3', name: { en: 'Dup', ar: 'مكرر' } } })).status, 409);
  const labs = await api('GET', '/manage/labs', { token: tok.lab });
  const offer = await api('PUT', `/manage/labs/${labs.data[0].id}/tests/${t.data.id}`, { token: tok.lab, body: { offered: true, price: 300, turnaroundHours: 24, homeCollection: true } });
  assert.equal(offer.status, 200, JSON.stringify(offer.data));
  const cat = await api('GET', '/admin/catalog', { token: tok.admin });
  assert.ok(cat.data.medicines.some((x) => x.id === m.data.id) && cat.data.labTests.some((x) => x.id === t.data.id));
});

test('a doctor opens a private clinic, sets hours there, and patients can book it', async () => {
  const profile = (await api('GET', '/doctor/profile', { token: tok.doctor })).data;
  const busyDays = new Set(profile.assignments.flatMap((a) => a.schedules.map((s) => s.dayOfWeek)));
  const day = [0, 1, 2, 3, 4, 5, 6].find((d) => !busyDays.has(d)) ?? 5;
  const clinic = {
    name: { en: 'Dr. Karim Private Clinic', ar: 'عيادة د. كريم الخاصة' },
    address: { en: '5 Said St', ar: '٥ شارع سعيد' },
    city: { en: 'Tanta', ar: 'طنطا' },
    phone: '0403339999', lat: 30.8, lng: 31.0, consultationFee: 300,
  };
  const r = await api('POST', '/doctor/clinics', { token: tok.doctor, body: clinic });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.facility.type, 'Clinic');
  const sched = await api('PUT', `/doctor/assignments/${r.data.assignmentId}`, {
    token: tok.doctor,
    body: { consultationFee: 300, slotMinutes: 30, schedules: [{ dayOfWeek: day, start: '10:00', end: '12:00' }] },
  });
  assert.equal(sched.status, 200, JSON.stringify(sched.data));
  // find the next such day and book it as a patient
  const d = new Date();
  do d.setDate(d.getDate() + 1);
  while (d.getDay() !== day);
  const slots = await api('GET', `/assignments/${r.data.assignmentId}/slots?date=${localDate(d)}`);
  const free = slots.data.find((s) => s.available);
  assert.ok(free, 'new clinic has free slots');
  assert.equal((await api('POST', '/appointments', { token: tok.p3, body: { assignmentId: r.data.assignmentId, start: free.start } })).status, 201);
  // a pending doctor can't, a patient can't
  assert.equal((await api('POST', '/doctor/clinics', { token: tok.pendingDoc, body: clinic })).status, 403);
  assert.equal((await api('POST', '/doctor/clinics', { token: tok.patient, body: clinic })).status, 403);
});

// ───────────────────────── whole prescription at one pharmacy, facility reviews ─────────────────────────
test('a patient reserves a whole prescription at the best nearby pharmacy', async () => {
  const rx = (await api('GET', '/prescriptions', { token: tok.patient })).data.items[0];
  assert.ok(rx, 'demo patient has a prescription');
  const list = await api('GET', `/prescriptions/${rx.id}/pharmacies?lat=30.7865&lng=31.0004`, { token: tok.patient });
  assert.equal(list.status, 200, JSON.stringify(list.data));
  assert.ok(list.data.items.length > 0);
  const best = list.data.items[0];
  assert.ok(list.data.items.every((r) => r.available.length <= best.available.length), 'sorted by coverage');
  const r = await api('POST', `/prescriptions/${rx.id}/reserve`, { token: tok.patient, body: { facilityId: best.facility.id } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  assert.equal(r.data.reserved.length, best.available.length);
  assert.ok(r.data.reserved.every((x) => x.facilityId === best.facility.id && x.status === 'Pending'));
  // someone else's prescription → 404; a non-pharmacy → 404
  assert.equal((await api('GET', `/prescriptions/${rx.id}/pharmacies`, { token: tok.p2 })).status, 404);
  assert.equal((await api('POST', `/prescriptions/${rx.id}/reserve`, { token: tok.patient, body: { facilityId: 1 } })).status, 404);
});

test('patients rate a pharmacy / lab only after using it, once', async () => {
  // p3 collected a reservation at the first branch earlier in this run
  const { branch } = await pharmacyItem();
  const before = (await api('GET', `/facilities/${branch.id}`)).data;
  assert.equal((await api('POST', '/reviews/facility', { token: tok.p4, body: { facilityId: branch.id, rating: 4, comment: 'ok' } })).status, 422);
  const ok = await api('POST', '/reviews/facility', { token: tok.p3, body: { facilityId: branch.id, rating: 5, comment: 'Fast and friendly' } });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  assert.equal((await api('POST', '/reviews/facility', { token: tok.p3, body: { facilityId: branch.id, rating: 1, comment: 'again' } })).status, 409);
  const after = (await api('GET', `/facilities/${branch.id}`)).data;
  assert.equal((after.reviewCount ?? after.facility?.reviewCount), (before.reviewCount ?? before.facility?.reviewCount) + 1);
  assert.ok((await api('GET', '/reviews/mine/facility-ids', { token: tok.p3 })).data.includes(branch.id));
  const pub = await api('GET', `/reviews?facilityId=${branch.id}`);
  assert.equal(pub.status, 200);

  // the demo patient received a lab result earlier → can rate that lab
  const done = (await api('GET', '/lab-orders', { token: tok.patient })).data.items.find((o) => o.status === 'Ready');
  assert.ok(done);
  assert.equal((await api('POST', '/reviews/facility', { token: tok.patient, body: { facilityId: done.facilityId, rating: 4, comment: 'Clear results' } })).status, 201);
});
