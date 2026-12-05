# API — HAKEEM

Node.js 22 · Express 4 · Prisma 6. Base URL **`/api/v1`** (local: `http://localhost:5080/api/v1`).
This file is the reference for the API that is actually implemented. The endpoint table is generated from the route files.

## Conventions
- **JSON**, camelCase. Bilingual text is always `{ "en": "…", "ar": "…" }`. Dates are ISO-8601 (UTC). Schedules and opening hours are Egyptian local time (`TZ=Africa/Cairo`).
- **Auth:** `Authorization: Bearer <JWT>` (HS256, 2 h). The user is re-read from the database on every request, so a disabled account or changed role takes effect immediately.
- **Authorisation = role + ownership.** Every protected route checks the role, and every action on a resource checks that it belongs to the caller (own appointment, own facility's order, …). Providers (Doctor, Pharmacist, LabManager, FacilityManager) must be **verified** by an admin before any dashboard action (`403 NOT_VERIFIED`).
- **Lists:** `{ "items": [...], "total": n }` for patient/public lists; provider/admin lists return arrays.
- **Uploads:** `multipart/form-data`, PDF / JPG / PNG only, max 5 MB, real file content checked (magic bytes). Files are stored privately with random names and are **never** served statically — only streamed by the endpoints below after the role/ownership check (`Cache-Control: private, no-store`).

## Errors (RFC 7807 ProblemDetails)
```json
{ "type": "about:blank", "title": "This time is no longer available", "status": 409, "code": "APPOINTMENT_CONFLICT", "errors": { "field": ["message"] } }
```
| Status | Codes |
|---|---|
| 400 | `VALIDATION_ERROR` (with `errors`), `INVALID_UPLOAD`, `BAD_JSON`, `INVALID_TOKEN`, `WRONG_PASSWORD` |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN`, `NOT_VERIFIED`, `ACCOUNT_DISABLED` |
| 404 | `NOT_FOUND` (also used for "exists but not yours" — no information leak) |
| 409 | `APPOINTMENT_CONFLICT`, `INSUFFICIENT_STOCK`, `STALE_STATE`, `EMAIL_TAKEN`, `DUPLICATE`, `ALREADY_REVIEWED`, `SCHEDULE_OVERLAP`, `HAS_BOOKINGS`, `TRY_AGAIN` |
| 422 | `INVALID`, `INVALID_STATE`, `NOT_ELIGIBLE`, `NOT_OFFERED`, `NO_HOME_COLLECTION`, `NOT_EQUIVALENT` |
| 429 | `RATE_LIMITED` (login 10 / 15 min, sign-up & password endpoints 5 / 15 min per IP) |
| 500 | `SERVER_ERROR` (no stack traces in production) |

## Key business rules enforced by the server
| Rule | How |
|---|---|
| No double booking | slot re-computed server-side; per-doctor lock; `Appointment.slotKey` **UNIQUE** in the DB |
| No stock overselling | one atomic SQL `UPDATE … WHERE quantity - reservedQuantity >= n` |
| 24 h reservation hold | background job every 60 s + on every read; stock released exactly once |
| Status flows | appointment `Confirmed→CheckedIn→InProgress→Completed` (+`NoShow`/`Cancelled`); reservation `Pending→Ready→Collected` (+`Cancelled`/`Expired`); lab order `Requested→SampleCollected→Processing→Ready` (+`Cancelled`). Conditional updates → `409 STALE_STATE` on races |
| Suspended facilities | hidden from discovery, no slots, no bookings / reservations / lab orders |
| Public sign-up | always `Patient`; providers start `Pending` with documents |

## Endpoints

### auth

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/auth/login` | Public (rate-limited) |
| POST | `/api/v1/auth/register` | Public (rate-limited) |
| POST | `/api/v1/auth/register-provider` | Public (rate-limited) |
| POST | `/api/v1/auth/logout` | Signed-in |
| POST | `/api/v1/auth/forgot-password` | Public (rate-limited) |
| POST | `/api/v1/auth/reset-password` | Public (rate-limited) |
| GET | `/api/v1/me` | Signed-in |
| PUT | `/api/v1/me/password` | Signed-in |
| PUT | `/api/v1/me` | Signed-in |

### public

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/facilities` | Public |
| GET | `/api/v1/facilities/:id` | Public |
| GET | `/api/v1/facilities/:id/lab-tests` | Public |
| GET | `/api/v1/doctors` | Public |
| GET | `/api/v1/doctors/:id` | Public |
| GET | `/api/v1/assignments/:id/slots` | Public |
| GET | `/api/v1/specialties` | Public |
| GET | `/api/v1/reviews` | Public |
| GET | `/api/v1/medicines` | Public |
| GET | `/api/v1/medicine-categories` | Public |
| GET | `/api/v1/medicines/:id` | Public |
| GET | `/api/v1/medicines/:id/availability` | Public |
| GET | `/api/v1/medicines/:id/alternatives` | Public |
| GET | `/api/v1/pharmacies/:id/stock` | Public |
| POST | `/api/v1/contact` | Public |

### patient

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/appointments` | Signed-in (own data) |
| POST | `/api/v1/appointments` | Patient |
| POST | `/api/v1/appointments/:id/cancel` | Signed-in (own data) |
| POST | `/api/v1/appointments/:id/reschedule` | Signed-in (own data) |
| GET | `/api/v1/reservations` | Signed-in (own data) |
| POST | `/api/v1/reservations` | Patient |
| POST | `/api/v1/reservations/:id/cancel` | Signed-in (own data) |
| GET | `/api/v1/favorites` | Signed-in (own data) |
| POST | `/api/v1/favorites/toggle` | Signed-in (own data) |
| GET | `/api/v1/notifications` | Signed-in (own data) |
| POST | `/api/v1/notifications/read-all` | Signed-in (own data) |
| POST | `/api/v1/notifications/:id/read` | Signed-in (own data) |
| GET | `/api/v1/prescriptions` | Signed-in (own data) |
| GET | `/api/v1/prescriptions/:id/pharmacies` | Signed-in (own data) |
| POST | `/api/v1/prescriptions/:id/reserve` | Patient |
| GET | `/api/v1/prescriptions/uploads` | Signed-in (own data) |
| POST | `/api/v1/prescriptions/uploads` | Patient |
| GET | `/api/v1/prescriptions/uploads/:id/file` | Signed-in (own data) |
| DELETE | `/api/v1/prescriptions/uploads/:id` | Signed-in (own data) |
| GET | `/api/v1/lab-orders` | Signed-in (own data) |
| POST | `/api/v1/lab-orders` | Patient |
| POST | `/api/v1/lab-orders/:id/cancel` | Signed-in (own data) |
| GET | `/api/v1/lab-orders/:id/result` | Signed-in (own data) |
| GET | `/api/v1/reviews/mine/appointment-ids` | Signed-in (own data) |
| POST | `/api/v1/reviews` | Patient |
| GET | `/api/v1/reviews/mine/facility-ids` | Signed-in (own data) |
| POST | `/api/v1/reviews/facility` | Patient |
| POST | `/api/v1/reviews/:id/report` | Signed-in |

### doctor

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/doctor/profile` | Doctor (verified) |
| PUT | `/api/v1/doctor/profile` | Doctor (verified) |
| PUT | `/api/v1/doctor/status` | Doctor (verified) |
| GET | `/api/v1/doctor/appointments` | Doctor (verified) |
| POST | `/api/v1/doctor/appointments/:id/status` | Doctor (verified) |
| POST | `/api/v1/doctor/queue/call-next` | Doctor (verified) |
| PUT | `/api/v1/doctor/assignments/:id` | Doctor (verified) |
| POST | `/api/v1/doctor/assignments/:id/overrides` | Doctor (verified) |
| DELETE | `/api/v1/doctor/assignments/:id/overrides/:date` | Doctor (verified) |
| GET | `/api/v1/doctor/prescriptions` | Doctor (verified) |
| POST | `/api/v1/doctor/prescriptions` | Doctor (verified) |
| GET | `/api/v1/doctor/patients/:patientId` | Doctor (verified) |
| GET | `/api/v1/doctor/patients/:patientId/lab-orders/:orderId/result` | Doctor (verified) |
| GET | `/api/v1/doctor/patients/:patientId/documents/:docId` | Doctor (verified) |
| POST | `/api/v1/doctor/clinics` | Doctor (verified) |
| GET | `/api/v1/doctor/reviews` | Doctor (verified) |

### manage

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/manage/pharmacies` | Pharmacist (verified) |
| GET | `/api/v1/manage/pharmacies/:id/inventory` | Pharmacist (verified) |
| PUT | `/api/v1/manage/inventory/:id` | Pharmacist (verified) |
| POST | `/api/v1/manage/pharmacies/:id/inventory` | Pharmacist (verified) |
| GET | `/api/v1/manage/reservations` | Pharmacist (verified) |
| POST | `/api/v1/manage/reservations/:id/status` | Pharmacist (verified) |
| GET | `/api/v1/manage/alternatives` | Pharmacist (verified) |
| POST | `/api/v1/manage/alternatives` | Pharmacist (verified) |
| PUT | `/api/v1/manage/alternatives` | Pharmacist (verified) |
| GET | `/api/v1/manage/labs` | LabManager (verified) |
| GET | `/api/v1/manage/labs/:id/tests` | LabManager (verified) |
| PUT | `/api/v1/manage/labs/:id/tests/:testId` | LabManager (verified) |
| GET | `/api/v1/manage/lab-orders` | LabManager (verified) |
| POST | `/api/v1/manage/lab-orders/:id/status` | LabManager (verified) |
| POST | `/api/v1/manage/lab-orders/:id/results` | LabManager (verified) |
| GET | `/api/v1/manage/lab-orders/:id/result` | LabManager (verified) |
| POST | `/api/v1/manage/facilities` | FacilityManager, Pharmacist, LabManager (verified) |
| GET | `/api/v1/manage/facilities` | FacilityManager (verified) |
| PUT | `/api/v1/manage/facilities/:id` | FacilityManager (verified) |
| PUT | `/api/v1/manage/facilities/:id/hours` | FacilityManager (verified) |
| POST | `/api/v1/manage/facilities/:id/departments` | FacilityManager (verified) |
| DELETE | `/api/v1/manage/facilities/:id/departments/:depId` | FacilityManager (verified) |
| GET | `/api/v1/manage/doctors` | FacilityManager (verified) |
| POST | `/api/v1/manage/facilities/:id/doctors` | FacilityManager (verified) |
| DELETE | `/api/v1/manage/assignments/:id` | FacilityManager (verified) |
| GET | `/api/v1/manage/appointments` | FacilityManager (verified) |
| GET | `/api/v1/manage/verification` | FacilityManager, Doctor, Pharmacist, LabManager (any status) |

### admin

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/stats` | Admin |
| GET | `/api/v1/admin/verifications` | Admin |
| GET | `/api/v1/admin/verifications/:id/documents/:name` | Admin |
| POST | `/api/v1/admin/verifications/:id/approve` | Admin |
| POST | `/api/v1/admin/verifications/:id/reject` | Admin |
| GET | `/api/v1/admin/users` | Admin |
| PUT | `/api/v1/admin/users/:id/active` | Admin |
| GET | `/api/v1/admin/facilities` | Admin |
| PUT | `/api/v1/admin/facilities/:id/status` | Admin |
| POST | `/api/v1/admin/specialties` | Admin |
| GET | `/api/v1/admin/catalog` | Admin |
| POST | `/api/v1/admin/medicines` | Admin |
| POST | `/api/v1/admin/lab-tests` | Admin |
| GET | `/api/v1/admin/reviews` | Admin |
| PUT | `/api/v1/admin/reviews/:id/status` | Admin |
| GET | `/api/v1/admin/audit-logs` | Admin |

<!-- 111 endpoints + GET /api/v1/health -->

### Multipart bodies
| Endpoint | Fields |
|---|---|
| `POST /auth/register-provider` | `fullNameAr, fullNameEn, email, phone, password, lang, role, organizationName, licenseNumber` + `documents` (1–5 files) |
| `POST /manage/lab-orders/:id/results` | `file` (1 file), `summary` |
| `POST /prescriptions/uploads` | `file` (1 file), `note` |

The exact JSON shapes of every resource are listed in `docs/HAKEEM_TECHNICAL_HANDOFF.md` §6 and produced by `backend/src/lib/shapes.js` (they match the frontend mock services 1:1).
