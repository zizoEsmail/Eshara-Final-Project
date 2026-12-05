Hi! I'm working on my DEPI graduation project called **HAKEEM (حكيم)**. Below is the full context of what has been built so far, so you can help me continue. Please read it all before answering.

# 1. What the project is
A geospatial healthcare platform for Egypt (demo region: Tanta & Gharbia governorate). Patients find nearby doctors, hospitals, clinics, labs and pharmacies on a map, book doctor appointments, check medicine stock in pharmacy branches and reserve it, request lab tests (incl. home sample collection) and get results online. Deadline: Sunday Dec 6, 2026 (evening). Currency EGP. All data is fictional demo data.

Six roles: **Patient, Doctor, FacilityManager, Pharmacist, LabManager, Admin**. Public sign-up only creates Patients (never Admin). Providers (doctor / facility / pharmacy / lab) register with documents and stay "Pending" until an Admin approves them.

It is a **working MVP**: real frontend + real backend + real database, with fictional data; not deployed yet.

# 2. Tech stack
**Frontend** (`frontend/`): React 18 + Vite + JavaScript (JSX, no TypeScript), Tailwind CSS 3, React Router 6 (data router), TanStack Query v5, Axios, React Hook Form + Zod, Leaflet/react-leaflet + OpenStreetMap, lucide-react icons.
**Backend** (`backend/`): Node.js (v24 on my machine) + Express 4, Prisma ORM 6, SQLite for local dev (file `backend/prisma/dev.db`), PostgreSQL planned for production, JWT auth (jsonwebtoken, HS256, 2h), bcryptjs, Zod validation, helmet, CORS allow-list, express-rate-limit, multer (uploads). ES modules.
(Originally planned ASP.NET Core 8 + SQL Server, switched to Node.js because .NET wasn't installed and to stay in one language.)

# 3. Frontend — what exists
- **Bilingual AR/EN**, language detected automatically from the device (no switcher), full RTL support. Translations in `src/i18n/en.js` and `src/i18n/ar.js` (identical keys, ~800).
- **Design**: palette #03045E · #0077B6 · #00B4D8 · #90E0EF · #CAF0F8; "glass + soft 3D" theme (frosted cards, glow buttons, ambient orbs); fonts Readex Pro (headings), IBM Plex Sans Arabic / Manrope (body). One button system in `src/index.css` (`.btn` + `.btn-primary/.btn-outline/...`, pill shaped like the navbar's active link).
- **Motion**: View Transitions for route changes, gliding active indicator (navbar/sidebar/tabs), count-up numbers, scroll reveal, staggered cards, map pins drop-in; respects prefers-reduced-motion. Kit in `src/components/motion/index.jsx`.
- **Public pages**: Home (hero + map, services, why-us, open-near-you, provider CTA), Doctors (hero photo, auto-rotating 3-up specialty carousel with photos for 15 specialties, top-rated rail, full finder), Hospitals, Clinics, Labs, Pharmacies, Medicines (each a landing page + embedded live finder with list/map, filters, distance, open-now), doctor & facility details, booking page with slot picker, emergency, about, services, contact, login/register/provider register/forgot/reset password.
- **Dashboards** (all roles): Patient (overview, appointments, reservations, favorites, prescriptions, lab results, home services, profile), Doctor (appointments, live queue with call-next, schedules + date overrides, prescriptions, profile/status), Pharmacist (inventory, reservations, alternatives), Lab manager (orders, home requests, tests & prices, release results), Facility manager (info, hours, departments, doctors, appointments), Admin (stats, verifications, users, facilities, specialties, review moderation, audit log), notifications for everyone.
- **Service layer**: every `src/services/endpoints/*.js` has a mock implementation (in-browser localStorage DB) and an HTTP implementation, selected by `VITE_USE_MOCKS` in `frontend/.env`. Now set to **false** → the app calls the real API at `http://localhost:5080/api/v1`.
- Production build passes (`npm run build`), vendor libs split into chunks (react / map / data / icons).

# 4. Backend — what exists
Structure: `src/config/env.js` (Zod-validated env, server TZ forced to Africa/Cairo), `src/app.js`, `src/server.js`, `src/lib/` (prisma client, errors, jwt, shapes = DB→frontend JSON converters, activity = notifications/audit, availability/time/geo copied from frontend), `src/middleware/` (auth: requireAuth re-reads the user each request and blocks disabled accounts, requireRole, requireApproved; central error handler), `src/modules/`:
- `auth` — POST /auth/login (rate-limited, constant-time miss), /auth/register (Patient only), /auth/register-provider (multipart, PDF/JPG/PNG ≤5 MB ×5, random file names, creates Pending user + VerificationRequest), /auth/logout, /auth/forgot-password (token stored only as SHA-256, 1 h, single use; link printed in the server console in dev — no email service yet), /auth/reset-password, GET/PUT /me.
- `public` — GET /facilities (types, q, openNow, emergency, homeCollection, radiusKm, lat/lng), /facilities/:id, /facilities/:id/lab-tests, /doctors (q, specialtyId, facilityId, gender, maxFee, availableToday, radiusKm, sort), /doctors/:id, /assignments/:id/slots?date=, /specialties, /reviews, /medicines, /medicine-categories, /medicines/:id, /medicines/:id/availability, /medicines/:id/alternatives (verified only), /pharmacies/:id/stock, POST /contact.
- `patient` — appointments (book with server-side slot validation, cancel, reschedule), reservations (race-safe stock hold, 24 h expiry releases stock), favorites toggle, notifications (read / read-all), prescriptions, lab orders (create/cancel), reviews (only for own Completed visit, once; updates doctor rating), report review.
- `provider/doctor` — /doctor/profile, /doctor/status, /doctor/appointments (+status flow Confirmed→CheckedIn→InProgress→Completed / NoShow / Cancelled), /doctor/queue/call-next, /doctor/assignments/:id (fee, slot length, weekly schedules with cross-workplace overlap check), overrides, prescriptions, reviews.
- `provider/manage` — pharmacist (/manage/pharmacies, inventory CRUD, reservations status Pending→Ready→Collected/Cancelled with stock math, alternatives), lab manager (/manage/labs, tests & prices, lab orders status, release result), facility manager (/manage/facilities info/hours/departments, doctors assign/remove, appointments), /manage/verification. Every action checks role AND that the facility belongs to the user's organization.
- `admin` — stats, verifications approve/reject (approval creates a Doctor profile or an Organization for the provider), users enable/disable, facility suspend/activate, specialties, review hide/publish, audit log.
Errors are RFC 7807 ProblemDetails `{ type, title, status, code, errors? }`. Lists return `{ items, total }`. JSON shapes match the frontend mock exactly (bilingual fields as `{ en, ar }`).

# 5. Database (Prisma schema `backend/prisma/schema.prisma`, 34 models)
Identity: User, UserRole, PasswordResetToken, VerificationRequest, AuditLog. Organizations: Organization, OrganizationMember, Facility (type Hospital/Clinic/OutpatientClinic/Laboratory/Pharmacy, lat/lng, parent facility, 24h, emergency, home collection, status), FacilityHour, Department, Specialty. Doctors: Doctor, DoctorSpecialty, Qualification, **Assignment** (doctor × facility with own fee + slot length), Schedule, ScheduleOverride, Appointment. Engagement: Review, Favorite, Notification, ContactMessage. Pharmacy: MedicineCategory, Medicine, MedicineAlternative, InventoryItem (quantity + reservedQuantity + price), Reservation, Prescription, PrescriptionItem. Labs: LabTestCategory, LabTest, FacilityLabTest (price per lab), LabOrder, LabOrderItem.
User-facing text stored as `xxxEn` / `xxxAr` columns; status values are strings validated in the API (portable SQLite ↔ PostgreSQL).
Seed (`npm run db:seed` / `npm run db:reset`): 43 facilities, 26 doctors, 15 specialties, 20 medicines, 219 stock rows, 10 lab tests, 16 reviews, 11 demo users, sample appointments (incl. today's queue), reservation, prescription, lab orders, pending verifications.

# 6. How to run (Windows / PowerShell)
Backend: `cd backend` → `npm install` → `npx prisma db push` → `npm run db:seed` → `npm run dev` (http://localhost:5080/api/v1/health).
Frontend: `cd frontend` → `npm install` → `npm run dev` (http://localhost:5173).
Demo accounts (password for all: `Demo@1234`): patient@hakeem.demo, doctor@hakeem.demo, facility@hakeem.demo, pharmacist@hakeem.demo, lab@hakeem.demo, admin@hakeem.demo (pending providers: nabil@hakeem.demo, reda@hakeem.demo).

# 7. Current status
- Frontend: complete, builds without errors.
- Backend: all endpoints written; public discovery endpoints verified working with the real DB. A first booking test failed only because the browser still held an old mock-mode token (fixed: mock tokens are now dropped and any 401 signs the user out). Full end-to-end testing of every role on the real backend is the next step.

# 8. What's left
1. End-to-end test of every role on the real backend and fix bugs.
2. Deploy: PostgreSQL (e.g. Neon) + backend (e.g. Render) + frontend (e.g. Vercel); env vars, CORS, seed.
3. ~~Update README/docs~~ — done Dec 5 (README, PROJECT_PLAN, API_DESIGN, DATABASE_DESIGN, DEPLOYMENT).
4. Nice-to-have: real lab-result file upload/download, password-reset emails, refresh tokens, patient prescription upload, polish older pages (about/services/contact/emergency/details/booking), cleanup unused files, image licensing check.
5. For scaling to all of Egypt later: filter in the DB instead of in memory, PostGIS geo queries, pagination, cached availability, Redis, extra indexes, hosting compliant with Egypt's Personal Data Protection Law (151/2020).
