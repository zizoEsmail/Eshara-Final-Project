# HAKEEM — Gap Analysis (Phase 1) & Fixes (Phase 2)

*Sat Dec 5, 2026 · inspected from the source code (backend `src/**`, `prisma/**`, frontend `src/**`), not from the docs.*

## Status legend
| Mark | Meaning |
|---|---|
| ✅T | Implemented **and** covered by an automated test written this session (see §4 — API tests must be run on the dev PC) |
| ✅ | Implemented, works in the UI (user-checked earlier), no automated test yet |
| 🟡 | Partially implemented |
| ❌ | Missing |
| 🔌 | Blocked by an external integration |

## 1. Feature matrix

### Patient
| Feature | Status | Notes |
|---|---|---|
| Profile & contact info | ✅ (Phase 3) | edit name/phone + change password |
| Doctor / facility discovery | ✅ | search, filters, map, details |
| Booking | ✅T | server re-computes slots; concurrent double booking blocked (§3) |
| Cancel / reschedule | ✅T (cancel) / ✅ (reschedule) | owner-only, `Confirmed` only |
| Favorites | ✅ | toggle + list |
| Reviews | ✅ | doctors: completed visit, once per visit; **pharmacies/labs/hospitals** after using them, once (Phase 3c); report |
| Prescriptions — view | ✅T | own records only (isolation test) |
| Prescription image/PDF **upload by patient** | ✅ (Phase 3) | private, owner-only |
| Lab orders & results | ✅T | real result file, owner-only download (new) |
| Home sample collection | ✅ | per-test flag + address |
| Medicine availability & reservations | ✅T | no oversell under concurrency, 24 h hold; **whole prescription at one pharmacy** (Phase 3c) |
| Notifications | ✅T | bilingual content verified |

### Doctor
| Feature | Status | Notes |
|---|---|---|
| Profile editing & qualifications | ✅ (Phase 3) | title, bio, gender, years, specialties, qualifications |
| Specialties & workplaces | ✅ | doctor edits specialties; workplaces assigned by facility managers **or the doctor opens a private clinic** (Phase 3b) |
| Independent schedule per workplace | ✅ | overlap across workplaces rejected |
| Day overrides (leave / extra hours) | ✅ | |
| Availability status | ✅ | |
| Appointments & queue | ✅T | status flow enforced server-side |
| Prescription creation | ✅ | own patient, during/after visit, once |
| Authorised patient info | ✅ (Phase 3b) | "Patient file": prescriptions, lab results (+files), visits, uploaded files — only patients who booked with this doctor; every opening audited. *(Earlier marked ✅ by mistake — only the appointment list existed.)* |
| Reviews & notifications | ✅ | |

### Facility manager
| Feature | Status | Notes |
|---|---|---|
| Facility info / hours / departments | ✅ | ownership checked |
| **Create new branches** | ✅ (Phase 3) | `POST /manage/facilities` + "Add branch" on the overview page (map pick / my location). Hospital or Clinic for facility managers |
| Doctor assignments | ✅ | can't remove a doctor with upcoming bookings |
| Appointments | ✅ | |
| Verification status | ✅T | |

### Pharmacist
| Feature | Status | Notes |
|---|---|---|
| Branch management | ✅ (Phase 3) | "Add branch" → type Pharmacy |
| Catalog / branch inventory & prices | ✅ | |
| Verified alternatives | ✅ | same active ingredient + strength enforced |
| Reservations & stock | ✅T | flow Pending→Ready→Collected; stock maths tested |

### Lab manager
| Feature | Status | Notes |
|---|---|---|
| Branch management | ✅ (Phase 3) | "Add branch" → type Laboratory |
| Test catalog, prices, home collection | ✅ | |
| Order status management | ✅T | |
| Result **file upload + secure access** | ✅T | new this session (was metadata only) |

### Admin
| Feature | Status | Notes |
|---|---|---|
| Users, activate/suspend | ✅ | self-disable blocked; audit logged |
| Change user roles | ❌ | not implemented (roles come from sign-up/verification) |
| Facilities, suspend | ✅T | suspended = hidden + no bookings/reservations/lab orders |
| Provider verification | ✅T | now can open the uploaded documents (new) |
| Specialties | ✅ | add only |
| Medicine & lab-test catalog | ✅ (Phase 3b) | admin adds medicines / tests; pharmacies and labs then offer them |
| Reviews moderation, audit log | ✅ | |

### Discovery & maps
| Feature | Status |
|---|---|
| All facility types, search, filters, Open Now, distance sort, map/list sync, location permission, emergency page | ✅ |

### External integrations
| Feature | Status |
|---|---|
| Password-reset **e-mail** | 🔌 link printed in the server console in development; needs an e-mail provider (e.g. Resend/SendGrid) |
| SMS / payment / maps tiles | 🔌 none used (OpenStreetMap tiles) |

## 2. Security & business rules (requested checklist)

| # | Rule | Before | Now |
|---|---|---|---|
| 1 | Concurrent double booking | ❌ race between "slot free?" and insert | ✅T per-doctor lock **+** `Appointment.slotKey` UNIQUE in the DB |
| 2 | Stock overselling | 🟡 optimistic check inside an interactive transaction (can fail with SQLite locks) | ✅T one atomic SQL `UPDATE … WHERE quantity - reserved >= n` |
| 3 | Reservation expiry | 🟡 only when someone opened a reservations page; a race could release stock twice | ✅T background job every 60 s + "claim status first" so stock is released exactly once |
| 4 | Other patients' records | ✅ | ✅T isolation test |
| 5 | Role **and** ownership | 🟡 `/doctor/*` and `/manage/*` did not check verification | ✅T `requireApproved` added (own verification page stays readable) |
| 6 | Private uploads | ✅ not served statically, but **no way to read them** | ✅T owner/admin-only streaming endpoints, `Cache-Control: no-store` |
| 7 | File type/size | 🟡 MIME type only (spoofable); UI said 10 MB, server 5 MB | ✅T magic-byte check (PDF/JPG/PNG); UI aligned to 5 MB |
| 8 | Server-side state transitions | ✅ | ✅T + transitions are now conditional updates (two clicks can't apply twice → 409 `STALE_STATE`) |
| 9 | Verification before publishing | 🟡 | ✅T |
| 10 | Suspended facilities | 🟡 lab orders were accepted; slots still listed | ✅T lab orders refused, slots empty |

## 3. Files changed in Phase 2
**Backend**
- `prisma/schema.prisma` — `Appointment.slotKey String? @unique`; `LabOrder.resultFileKey String?`
- `prisma/seed.js` — seeded appointments get their `slotKey`
- `src/lib/booking.js` *(new)* — slot key + per-doctor lock
- `src/lib/files.js` *(new)* — uploader, magic-byte check, private file streaming
- `src/modules/patient/patient.routes.js` — booking/reschedule protection, atomic reservation hold/release, lab-order facility checks, `GET /lab-orders/:id/result`
- `src/modules/provider/doctor.routes.js` — `requireApproved`, conditional status changes, slot key cleared on cancel/no-show
- `src/modules/provider/manage.routes.js` — `requireApproved`, real result upload (`multipart/form-data`, field `file`), `GET /manage/lab-orders/:id/result`, conditional status changes
- `src/modules/admin/admin.routes.js` — `GET /admin/verifications/:id/documents/:name` (audited)
- `src/modules/auth/auth.routes.js` — magic-byte check on provider documents; rate limit skipped only when `NODE_ENV=test`
- `src/modules/public/public.routes.js` — suspended facility → no slots
- `src/middleware/error.js` — DB write conflicts → 409 `TRY_AGAIN`
- `src/server.js` — reservation-expiry job
- `src/lib/shapes.js` — `result.hasFile`
- `package.json` — `test`, `test:api`, `test:all`, `postinstall: prisma generate`
- `test/unit/availability.test.js`, `test/api/hakeem.api.test.js`, `test/run-api-tests.js` *(new)*

**Frontend**
- `src/services/api/download.js` *(new)* — authenticated blob download
- `src/services/endpoints/provider.js` — result upload sends the real file (FormData); mock accepts the same input
- `src/features/lab/LabOrdersPage.jsx` — sends the file; 5 MB limit
- `src/features/patient/PatientLabOrdersPage.jsx` — "Download result file" button
- `src/features/admin/AdminVerificationsPage.jsx` — documents open on click
- `src/i18n/en.js`, `ar.js` — 2 new keys each (819 = 819)

## 4. Tests — what was actually run
| Suite | Where | Result |
|---|---|---|
| `npm test` (8 unit tests: slots, overrides, opening hours past midnight, parent hours, slot key, doctor lock) | agent sandbox, Node 22 | **8 / 8 pass** |
| Route smoke test (health, 401 guards on the new file endpoints, validation, 404) | agent sandbox | pass |
| Frontend syntax (48 changed/related files) + i18n key parity | agent sandbox (esbuild) | pass, 819/819 keys |
| `npm test` on the dev PC (Windows, Node 24) | dev PC | **8 / 8 pass** |
| `npm run test:api` (18 integration tests, real Express + Prisma + SQLite `test.db`) | dev PC, Sat Dec 5 01:50 | **18 / 18 pass** (3.1 s) |
| `npm run test:api` after Phase 3 (26 integration tests) | dev PC, Sat Dec 5 02:44 | **26 / 26 pass** (3.3 s) |
| `npm run build` (frontend, Vite 5) | dev PC, Sat Dec 5 02:44 | **pass** — 1921 modules, largest chunk 475 kB (124 kB gzip) |

## 5. Remaining (proposed Phase 3, in priority order)
1. ~~Frontend build~~ — passes.
2. ~~Providers can create a branch~~ — done in Phase 3 (API test added to the verification test).
3. ~~Patient profile edit~~ 4. ~~Doctor profile edit~~ 5. ~~Prescription upload~~ — done in Phase 3.
6. Admin role change (optional).
7. Phase 6: PostgreSQL schema for production, Render/Vercel config, README/PROJECT_PLAN cleanup (still mention ASP.NET).
