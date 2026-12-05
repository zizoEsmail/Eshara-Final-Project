Hi! I'm building my DEPI graduation project **HAKEEM (حكيم)**. This message is a complete technical hand-off of everything built so far, so you can help me continue without guessing. Please read all of it before answering, and when you suggest code, follow the exact structure, names and conventions below.

---------------------------------------------------------------------
## 0. TL;DR
- Geospatial healthcare platform for Egypt (demo region Tanta & Gharbia). Patients find nearby doctors / hospitals / clinics / labs / pharmacies on a map, book doctor appointments (real time slots), check medicine stock per pharmacy branch and reserve it, request lab tests (incl. home sample collection) and see results.
- 6 roles: Patient, Doctor, FacilityManager, Pharmacist, LabManager, Admin.
- **Working MVP**: React frontend + Node/Express REST API + Prisma/SQLite database, fictional demo data, runs locally, not deployed yet.
- Deadline: Sunday Dec 6, 2026 (evening). Currency EGP. Bilingual Arabic/English.
- Project root: `D:\depi Graduation project\` → `frontend/`, `backend/`, `docs/`, `PROGRESS.md` (session log), `PROJECT_PLAN.md`, `README.md`.

---------------------------------------------------------------------
## 1. History / decisions (why things are the way they are)
1. Started from a master spec asking for React + ASP.NET Core 8 + EF Core + SQL Server, frontend first.
2. Frontend was converted from TypeScript to **plain JavaScript (JSX)** at my request.
3. Design went through several iterations → final: palette `#03045E · #0077B6 · #00B4D8 · #90E0EF · #CAF0F8` (~75% of UI), "glass + soft 3D" theme, no demo banner, language auto-detected from the device (no language switcher), brand name shown in the interface language only (حكيم / Hakeem).
4. Guest navbar = Home / Services / About / Contact; app links (Doctors, Hospitals, Clinics, Labs, Pharmacies, Medicines) only when logged in.
5. Each discovery section became a landing page (hero + sections) with the live finder embedded; some heroes use client-supplied photos (processed: upscaled, foreign brand text removed, backgrounds made transparent).
6. Backend switched to **Node.js + Express + Prisma** (no .NET on the machine, same language as frontend, tight deadline). SQLite locally, PostgreSQL for production.
7. The backend ports the frontend mock's business logic 1:1, and returns exactly the JSON shapes the frontend already consumed from the mock, so no page had to change.

---------------------------------------------------------------------
## 2. Frontend (`frontend/`)
### 2.1 Stack & scripts
- React 18.3, Vite 5, Tailwind 3.4 (+ PostCSS/autoprefixer), React Router 6.28 (data router `createBrowserRouter`), @tanstack/react-query 5, axios, react-hook-form 7 + zod 3 + @hookform/resolvers, leaflet 1.9 + react-leaflet 4 (OpenStreetMap tiles), lucide-react icons, clsx.
- Scripts: `npm run dev` (5173), `npm run build`, `npm run preview` (4173). Build passes; `vite.config.js` has `manualChunks` → react / map / data / icons chunks; alias `@` → `src` (also in `jsconfig.json`).
- Env (`frontend/.env`, only public values): `VITE_API_BASE_URL=http://localhost:5080/api/v1`, `VITE_USE_MOCKS=false` (true = in-browser mock DB).

### 2.2 Folder structure (`src/`)
```
main.jsx                      RouterProvider inside AppProviders
index.css                     Tailwind layers + design utilities (.glass, .btn…, motion CSS)
app/providers/AppProviders.jsx  QueryClient (staleTime 30s, no retry on 4xx) → I18nProvider → AuthProvider (+ GlobalMotion)
app/router/routes.jsx         all routes; errorElement = RouteErrorPage on top-level routes
app/router/guards.jsx         RequireRole({roles}) → /login?next=… or /403 ; GuestOnly
app/layouts/                  PublicLayout (Navbar, page transition, Footer), AuthLayout (centered glass), DashboardLayout(role) (sidebar NAV per role, verification alerts)
components/ui/                Button/ButtonLink/buttonClass, Card/CardHeader, Badge/Dot, Field (Input with leading/trailing, Select, Textarea, Toggle), Feedback (Spinner, Skeleton, EmptyState, ErrorState, Alert), Rating, StarInput, Modal (native <dialog>), DataTable, Logo/LogoMark, cn
components/layout/            Navbar (frosted, gliding active pill), UserMenu, Footer (CTA card + navy footer), AmbientBackground (parallax glass orbs)
components/motion/index.jsx   Link/NavLink/useNavigate wrappers with View Transitions, useIndicator+Indicator, CountUp, GlobalMotion (cursor spotlight + parallax), prefersReducedMotion
components/maps/MapView.jsx   Leaflet map, colored pins per facility type, FitBounds/FlyTo guarded against zero-size containers
components/shared/            PageKit (DashHeader, CardTitle, DetailsPill, PillTabs, MiniStat, FeatureCard, IconBubble), DoctorCard, DoctorAvatar(initials, morph), FacilityCard, LocationBar, StatusBadges, ReviewList, SpecialtyArt (photo per specialty from assets/specialties via import.meta.glob, SVG fallback), specialtyIcon
features/…                    pages per domain (landing, static, auth, doctors, hospitals, clinics, labs, pharmacies, medicines, facilities, appointments, emergency, patient, doctor, facility, pharmacy, lab, admin, notifications, errors)
hooks/                        useGeolocation (browser GPS only after the user clicks; default origin = Tanta centre), useDebounced, useScrollReveal
i18n/                         en.js, ar.js (identical keys, ~810), I18nProvider
services/api/client.js        axios instance, Bearer token + Accept-Language; on 401 → clear session + window event 'hakeem:signed-out'; errors → ApiError(status, code, title)
services/api/session.js       session in localStorage (remember me) or sessionStorage
services/endpoints/*.js       auth, discovery, medicines, patient, provider (doctor/pharmacy/lab/facility/admin), contact — each exports `USE_MOCKS ? mock : http`
services/mock/                seed.js (demo catalog), store.js (localStorage DB, STATE_VERSION 3 + migration), delay.js
services/queryKeys.js         all TanStack Query keys (qk.*)
utils/                        availability.js (isFacilityOpen, computeSlots), time.js, geo.js (DEFAULT_ORIGIN Tanta {30.7865,31.0004}, distanceKm Haversine, directionsUrl), apiError.js (code → i18n text; dev shows server message)
assets/                       hero photos (lab-hero.jpg, hospital-hero(-rtl).jpg, doctors-hero.webp, pharmacy-hero.webp), home/*, clinics/*, medicines/*, specialties/<slug>.jpg (15)
```

### 2.3 Routes
Public (PublicLayout): `/`, `/about`, `/services`, `/contact`, `/doctors`, `/doctors/:id`, `/hospitals`, `/hospitals/:id`, `/clinics`, `/clinics/:id`, `/labs`, `/labs/:id`, `/pharmacies`, `/pharmacies/:id`, `/medicines`, `/emergency`, `/book/:doctorId` (Patient only), `/403`, `*`.
Guest only (AuthLayout): `/login`, `/register`, `/register/provider`, `/forgot-password`, `/reset-password?token=`.
Dashboards (DashboardLayout + RequireRole), each also has `/…/notifications`:
- `/patient` (overview), `appointments`, `reservations`, `favorites`, `prescriptions`, `lab-results`, `home-services`, `profile`
- `/doctor` (overview), `appointments`, `queue`, `schedule`, `prescriptions`, `profile`
- `/facility` (overview), `info`, `hours`, `doctors`, `appointments`
- `/pharmacy` (overview), `inventory`, `reservations`, `alternatives`
- `/lab` (overview), `orders`, `home-requests`, `tests`
- `/admin` (overview), `verifications`, `users`, `facilities`, `specialties`, `reviews`, `audit-logs`
ROLE_HOME: Patient→/patient, Doctor→/doctor, FacilityManager→/facility, Pharmacist→/pharmacy, LabManager→/lab, Admin→/admin.

### 2.4 Conventions
- i18n: `const { t, l, lang, dir, locale, fmtMoney, fmtDate, fmtTime, fmtRelative, fmtNumber } = useI18n()`; `t('key', {n})` with `{n}` interpolation; `l({en, ar})` picks the current language; locale `ar-EG-u-nu-latn` / `en-GB`. Arabic text never gets letter-spacing (use `ltr:` variants).
- RTL with Tailwind logical utilities (`ms/me/ps/pe/start/end`, `rtl:`/`ltr:` variants).
- Forms: react-hook-form + zod; zod messages are i18n keys. Egyptian mobile regex `^01[0125]\d{8}$`; password ≥8 with a letter and a digit; uploads PDF/JPG/PNG ≤5 MB.
- Data fetching only through `services/endpoints/*` + TanStack Query; never fetch in components directly.
- Design tokens (tailwind.config.js): brand 50 `#E9F9FC`, 100 `#CAF0F8`, 200/300 `#90E0EF`, 400/500 `#00B4D8`, 600/700 `#0077B6`, 800/900 `#03045E`; ink `#03045E`/soft `#2A3A78`/muted `#5E7196`; canvas `#EAF1FA`; line `#D3E3F1`; success `#1F8F5F`, warning `#C27A0E`, danger `#C23B3B`; shadows card/pop/glow/inset; easings `ease-soft` cubic-bezier(.22,1,.36,1), `ease-spring` cubic-bezier(.34,1.45,.64,1); fonts Readex Pro (h1–h3 + wordmark), IBM Plex Sans Arabic (Arabic body), Manrope (Latin body).
- Utilities in index.css: `.glass`, `.glass-strong`, `.field-input`, `.caps-caption`, `.btn` + `.btn-primary | .btn-dark | .btn-outline | .btn-light | .btn-ghost | .btn-danger` + `.btn-sm | .btn-lg` (pill, h-12, px-8, min-w 9.5rem, gradient blue→navy like the navbar active pill), `.stagger`, `.stat-tile`, `.reveal`, `.lift` (hover rise + cursor spotlight), `.btn-shine`, `.line-mask/.line-rise`, `.hero-map-in`, `.chip-in`, `.live-dot`, `.scroll-progress`, `.parallax`, view-transition rules; everything disabled under `prefers-reduced-motion`.

---------------------------------------------------------------------
## 3. Backend (`backend/`)
### 3.1 Stack, scripts, env
- Node ≥20 (machine has v24), ES modules, Express 4.21, Prisma 6 (`@prisma/client` + `prisma`), bcryptjs, jsonwebtoken, zod, helmet, cors, express-rate-limit 7, multer, morgan.
- Scripts: `npm run dev` (`node --watch --env-file=.env src/server.js`), `start`, `db:push` (`prisma db push`), `db:seed`, `db:reset` (force-reset + seed), `db:studio`.
- `.env` (git-ignored; `.env.example` committed): `PORT=5080`, `NODE_ENV`, `DATABASE_URL="file:./dev.db"`, `JWT_SECRET` (≥32 chars, random), `JWT_EXPIRES_IN=2h`, `CORS_ORIGIN=http://localhost:5173,http://localhost:4173`, `FRONTEND_URL=http://localhost:5173`, `TZ=Africa/Cairo`. Validated with zod in `src/config/env.js` (server exits on invalid config); `process.env.TZ` defaults to Africa/Cairo because schedules/opening hours are local time.

### 3.2 Structure
```
src/server.js            listen(PORT)
src/app.js               helmet → CORS allow-list → express.json(1mb) → morgan(dev) → /api/v1 router → 404 → errorHandler
src/routes/index.js      GET /health; mounts (order matters): authRoutes, publicRoutes, patientRoutes, doctorRoutes, manageRoutes, adminRoutes
src/config/env.js
src/lib/prisma.js        shared PrismaClient
src/lib/errors.js        ApiError(status, code, title, errors) + helpers badRequest/unauthorized/forbidden/notFound/conflict
src/lib/http.js          handler(fn) async wrapper; loc(row, field)
src/lib/jwt.js           signAccessToken(user) → { roles } payload, sub = user.id, issuer 'hakeem-api'; verifyAccessToken
src/lib/shapes.js        DB rows → frontend JSON (facilityShape, doctorShape, assignmentShape, appointmentShape, medicineShape, inventoryShape, reservationShape, labTestShape, labOrderShape, prescriptionShape, reviewShape, notificationShape, verificationShape, specialtyShape) + loaders loadFacilities/loadDoctors/loadAppointments (+ include objects)
src/lib/activity.js      notify(userId, category, {en,ar} title, {en,ar} body, link), audit(userId, action, entity), L(en, ar)
src/lib/availability.js, time.js, geo.js   copied from frontend utils (identical logic)
src/middleware/auth.js   requireAuth (Bearer → verify → re-read user incl. roles & organizations from DB → 403 ACCOUNT_DISABLED if inactive → req.user = {...user, roles[], organizationIds[]}), requireRole(...roles), requireApproved
src/middleware/error.js  ZodError → 400 VALIDATION_ERROR (+ errors per field), ApiError → its status, MulterError → 400 INVALID_UPLOAD, bad JSON → 400 BAD_JSON, else 500 (message hidden in production)
src/modules/auth/        auth.routes.js, dto.js (toUserDto)
src/modules/public/      public.routes.js (+ exported helpers matches, decorateFacility, summarizeDoctor)
src/modules/patient/     patient.routes.js (+ exported expireReservations)
src/modules/provider/    doctor.routes.js, manage.routes.js
src/modules/admin/       admin.routes.js
prisma/schema.prisma, prisma/seed.js, prisma/seed-data.js (copy of frontend mock seed)
uploads/verification/    provider documents (random UUID names), git-ignored
```

### 3.3 API conventions
- Base `/api/v1`, JSON camelCase, bilingual fields as `{ "en": "...", "ar": "..." }`, dates ISO-8601 UTC strings.
- Lists that the frontend reads with `.items`: `{ items: [...], total }` (facilities, doctors, reviews, medicines, appointments, reservations, notifications, prescriptions, lab-orders). Others return arrays/objects directly.
- Errors (RFC 7807): `{ type: "about:blank", title, status, code, errors? }`. Codes used: VALIDATION_ERROR, BAD_JSON, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, ACCOUNT_DISABLED, NOT_VERIFIED, INVALID_CREDENTIALS, EMAIL_TAKEN, RATE_LIMITED, INVALID_TOKEN, INVALID_UPLOAD, INVALID (422), INVALID_STATE (422), NOT_ELIGIBLE, ALREADY_REVIEWED, APPOINTMENT_CONFLICT (409), INSUFFICIENT_STOCK (409), SCHEDULE_OVERLAP (409), DUPLICATE (409), HAS_BOOKINGS (409), NOT_EQUIVALENT, NOT_OFFERED, NO_HOME_COLLECTION, SERVER_ERROR.
- Auth: `Authorization: Bearer <jwt>`; login/register return `{ accessToken, user }` where user = `{ id, email, fullName{en,ar}, phone, roles[], preferredLanguage, isActive, createdAt, verificationStatus? }`. No refresh token yet (token lives 2 h).
### 3.4 Endpoints (all under /api/v1)
| Module | Method | Path | Access | Body / behaviour |
|---|---|---|---|---|
| auth | POST | `/auth/login` | public, 10 req/15 min | {email,password} → {accessToken,user}; same 401 for unknown email/wrong password (bcrypt against dummy hash) |
| auth | POST | `/auth/register` | public, 5/15 min | {fullNameAr,fullNameEn,email,phone,password,lang} → creates Patient + welcome notification |
| auth | POST | `/auth/register-provider` | public, 5/15 min, multipart | fields + role ∈ Doctor/FacilityManager/Pharmacist/LabManager, organizationName, licenseNumber, documents[] (≤5 files, PDF/JPG/PNG ≤5MB) → user verificationStatus=Pending + VerificationRequest |
| auth | POST | `/auth/logout` | auth | 204 (stateless) |
| auth | POST | `/auth/forgot-password` | public, 5/15 min | {email} → always 204; 32-byte token, SHA-256 stored, 1 h, link printed to server console in dev |
| auth | POST | `/auth/reset-password` | public, 5/15 min | {token,password} → 204, token single-use |
| auth | GET | `/me` | auth | user DTO |
| auth | PUT | `/me` | auth | {fullNameAr?,fullNameEn?,phone?,preferredLanguage?} (strict; no roles/email) |
| public | GET | `/facilities` | public | ?types=Hospital,Clinic&q&openNow&emergency&homeCollection&radiusKm&lat&lng → {items} each + distanceKm + isOpenNow; excludes suspended/unverified; sorted by distance |
| public | GET | `/facilities/:id` | public | facility + children[] + parent |
| public | GET | `/facilities/:id/lab-tests` | public | {tests:[{facilityId,testId,price,turnaroundHours,homeCollection,test}],categories} |
|  public | GET | `/doctors` | public | ?q&specialtyId&facilityId&gender&maxFee&availableToday&radiusKm&sort=distance / rating / price&lat&lng → {items} each + minFee, nearestDistanceKm, availableToday  |
| public | GET | `/doctors/:id` | public | doctor summary (assignments with schedules/overrides) |
| public | GET | `/assignments/:id/slots` | public | ?date=YYYY-MM-DD → [{start,end,available}] |
| public | GET | `/specialties` | public | [{id,name,icon}] |
|  public | GET | `/reviews` | public | ?doctorId / facilityId → {items} (not Hidden)  |
| public | GET | `/medicines` | public | ?q → {items} |
| public | GET | `/medicine-categories` | public | [{id,name}] |
| public | GET | `/medicines/:id` | public | medicine |
| public | GET | `/medicines/:id/availability` | public | ?lat&lng&facilityId → [{inventoryId,available,price,updatedAt,facility(+distanceKm,isOpenNow)}] in-stock first then nearest |
| public | GET | `/medicines/:id/alternatives` | public | verified alternatives only |
| public | GET | `/pharmacies/:id/stock` | public | [{medicine,available,price,updatedAt}] |
| public | POST | `/contact` | public, 5/15 min | {name,email,topic,message} → stored in ContactMessage |
| patient | GET | `/appointments` | auth | {items} own, newest first |
| patient | POST | `/appointments` | Patient | {assignmentId,start(ISO),notes?} → server recomputes slots, 409 APPOINTMENT_CONFLICT if not free; status Confirmed; notification |
| patient | POST | `/appointments/:id/cancel` | owner | {reason?} only from Confirmed |
| patient | POST | `/appointments/:id/reschedule` | owner | {start} only Confirmed, slot re-validated |
| patient | GET | `/reservations` | auth | {items}; expires overdue reservations first |
| patient | POST | `/reservations` | Patient | {inventoryId,quantity 1–20} → transaction + optimistic check on reservedQuantity; hold 24 h |
| patient | POST | `/reservations/:id/cancel` | owner | Pending/Ready only; releases stock |
|  patient | GET | `/favorites` | auth | [{id,userId,doctorId? / facilityId?}]  |
|  patient | POST | `/favorites/toggle` | auth | {doctorId} / {facilityId} → {isFavorite}  |
| patient | GET | `/notifications` | auth | {items} (max 200) |
| patient | POST | `/notifications/:id/read · /notifications/read-all` | auth | 204 |
| patient | GET | `/prescriptions` | auth | {items} + doctor + item.medicine |
| patient | GET | `/lab-orders` | auth | {items} + facility + tests |
| patient | POST | `/lab-orders` | Patient | {facilityId,testIds[],homeCollection,scheduledAt(future),address?(required if home)} |
| patient | POST | `/lab-orders/:id/cancel` | owner | only Requested |
| patient | GET | `/reviews/mine/appointment-ids` | auth | [appointmentId] |
| patient | POST | `/reviews` | Patient | {appointmentId,rating 1–5,comment} only own Completed visit, once; updates doctor rating/reviewCount |
| patient | POST | `/reviews/:id/report` | auth | sets reported=true |
| doctor | GET | `/doctor/profile` | Doctor | doctor + workplaces[{…assignment, facility}] |
| doctor | PUT | `/doctor/status` | Doctor | {status ∈ Available,InConsultation,Busy,OnBreak,Offline} |
| doctor | GET | `/doctor/appointments` | Doctor | own, oldest first |
| doctor | POST | `/doctor/appointments/:id/status` | Doctor (own) | {status} following APPT_FLOW; notifies patient |
| doctor | POST | `/doctor/queue/call-next` | Doctor | {assignmentId,date} → completes InProgress, moves next CheckedIn → InProgress; returns it or null |
| doctor | PUT | `/doctor/assignments/:id` | Doctor (own) | {consultationFee,slotMinutes ∈ 10/15/20/30/45/60,schedules[{dayOfWeek,start,end}]} → overlap check across all own workplaces (409 SCHEDULE_OVERLAP) |
| doctor | POST | `/doctor/assignments/:id/overrides` | Doctor (own) | {date,isUnavailable,start?,end?,note?} upsert per date |
| doctor | DELETE | `/doctor/assignments/:id/overrides/:date` | Doctor (own) | returns assignment |
| doctor | GET | `/doctor/prescriptions` | Doctor | own |
| doctor | POST | `/doctor/prescriptions` | Doctor | {appointmentId (own, InProgress/Completed, one per visit),notes?,items[{medicineId,dosage,frequency{en,ar},durationDays}]} |
| doctor | GET | `/doctor/reviews` | Doctor | own, not Hidden |
| manage | GET | `/manage/pharmacies` | Pharmacist | own pharmacy facilities (via organization membership) |
| manage | GET | `/manage/pharmacies/:id/inventory` | Pharmacist (own) | items + medicine |
| manage | POST | `/manage/pharmacies/:id/inventory` | Pharmacist (own) | {medicineId,quantity,price} (409 DUPLICATE) |
| manage | PUT | `/manage/inventory/:id` | Pharmacist (own) | {quantity ≥ reserved,price>0} |
| manage | GET | `/manage/reservations` | Pharmacist | own branches + medicine + patientName |
|  manage | POST | `/manage/reservations/:id/status` | Pharmacist (own) | Pending→Ready / Cancelled, Ready→Collected / Cancelled; Collected decrements quantity & reserved, Cancelled releases reserved  |
| manage | GET · POST · PUT | `/manage/alternatives` | Pharmacist | list pairs; add requires same genericName + strength (both directions, verified); PUT {medicineId,alternativeId,verified} |
| manage | GET | `/manage/labs` | LabManager | own labs |
| manage | GET | `/manage/labs/:id/tests` | LabManager (own) | every catalog test + offered/price/turnaround/homeCollection |
| manage | PUT | `/manage/labs/:id/tests/:testId` | LabManager (own) | {offered,price,turnaroundHours,homeCollection}; offered=false deletes the row |
| manage | GET | `/manage/lab-orders` | LabManager | own labs' orders + tests |
|  manage | POST | `/manage/lab-orders/:id/status` | LabManager (own) | Requested→SampleCollected / Cancelled, SampleCollected→Processing (Ready only via results)  |
| manage | POST | `/manage/lab-orders/:id/results` | LabManager (own) | {fileName,summary} only from Processing → Ready (metadata only, no real file yet) |
| manage | GET | `/manage/facilities` | FacilityManager | own facilities |
| manage | PUT | `/manage/facilities/:id` | FacilityManager (own) | {name{en,ar},address?,phone,description?} |
| manage | PUT | `/manage/facilities/:id/hours` | FacilityManager (own) | {is24Hours,hours[{dayOfWeek,open,close,isClosed?}]} (open≠close, unique days; close may pass midnight) |
| manage | POST · DELETE | `/manage/facilities/:id/departments(/:depId)` | FacilityManager (own) | add {name{en,ar}} (no duplicates) / remove |
| manage | GET | `/manage/doctors` | FacilityManager | [{doctor,assignment,facility}] for own facilities |
| manage | POST | `/manage/facilities/:id/doctors` | FacilityManager (own) | {doctorId,consultationFee} (re-activates old assignment) |
| manage | DELETE | `/manage/assignments/:id` | FacilityManager (own) | soft delete (isActive=false); 409 HAS_BOOKINGS if upcoming Confirmed |
| manage | GET | `/manage/appointments` | FacilityManager | own facilities' appointments |
| manage | GET | `/manage/verification` | any provider role | own verification requests |
| admin | GET | `/admin/stats` | Admin | {users,doctors,facilities,pendingVerifications,appointments,reservations,reportedReviews} |
| admin | GET | `/admin/verifications` | Admin | requests + user |
| admin | POST | `/admin/verifications/:id/approve · /reject` | Admin | reject needs {reason}; approve → Doctor role gets a new Doctor profile (user.doctorId), other roles get a new Organization + membership; notification + audit log |
| admin | GET | `/admin/users` | Admin | users + doctorId + organizationIds |
| admin | PUT | `/admin/users/:id/active` | Admin | {active}; cannot disable yourself; audit |
| admin | GET | `/admin/facilities` | Admin | all facilities |
|  admin | PUT | `/admin/facilities/:id/status` | Admin | {status: Active / Suspended}; suspended facilities disappear from public endpoints  |
| admin | POST | `/admin/specialties` | Admin | {name{en,ar}} (no duplicates) |
| admin | GET | `/admin/reviews` | Admin | all + doctor/facility |
|  admin | PUT | `/admin/reviews/:id/status` | Admin | {status: Published / Hidden}; publish clears reported  |
| admin | GET | `/admin/audit-logs` | Admin | latest 500 + user name |

### 3.5 Business rules implemented (server-side, mirrored in the mock)
1. Public sign-up creates only Patients; Admin can never be self-registered. Providers are Pending until an Admin approves; their dashboards show a pending/rejected banner.
2. Every provider action checks the role AND resource ownership (facility.organizationId ∈ user's organizations; doctor acts only on own appointments/assignments).
3. **Slots** (`computeSlots(assignment, day, facility, allFacilities, doctorAppointments)`): weekly `Schedule` windows for that weekday + override windows (`isUnavailable=false` adds hours; `isUnavailable=true` without times = day off; with times = blocked window); slots of `slotMinutes`; a slot is available only if not blocked, not overlapping ANY active appointment of the same doctor across all workplaces (Confirmed/CheckedIn/InProgress), the facility is open at that time, and it's in the future. Booking/rescheduling recomputes and requires an exact match of `start`.
4. **Opening hours** (`isFacilityOpen`): 24h flag, per-day open/close, closing past midnight handled via the previous day, child facilities with `followsParentHours` are closed whenever the parent is.
5. Doctor schedules may not overlap across his workplaces (409 SCHEDULE_OVERLAP). Slot length ∈ {10,15,20,30,45,60}.
6. Appointment flow: Confirmed → CheckedIn | NoShow | Cancelled; CheckedIn → InProgress | NoShow; InProgress → Completed. Patient can cancel/reschedule only Confirmed. Each change notifies the patient.
7. **Stock**: available = quantity − reservedQuantity; reservation can't exceed available (transaction + conditional update to avoid overselling); reservation holds 24 h, then Expired and released (`expireReservations()` runs before reservation reads/creates); quantity can't be set below reserved.
8. Reservation flow: Pending → Ready | Cancelled; Ready → Collected | Cancelled (Collected removes stock).
9. Alternatives shown to patients only when verified; a pharmacist can only link medicines with the same generic name and strength.
10. Lab order flow: Requested → SampleCollected | Cancelled → Processing → Ready (Ready only by releasing a result). Home collection only if the lab offers it for every chosen test; scheduled time must be in the future; address required.
11. Reviews: only for the patient's own Completed appointment, one per appointment; updates doctor rating (rounded to 0.1) and count; admins can hide/publish; anyone signed in can report.
12. Removing a doctor from a facility is blocked if he has upcoming Confirmed bookings there; it's a soft delete to keep history.
13. Suspended facilities disappear from public discovery and can't be booked.
14. Distances: Haversine from the user's location (only after the user clicks "use my location") or from Tanta centre by default.

### 3.6 Example JSON shapes (what the frontend expects)
```json
// facility
{ "id": 1, "organizationId": 1, "parentFacilityId": null, "type": "Hospital",
  "name": {"en":"Al-Shifa General Hospital","ar":"مستشفى الشفاء العام"}, "address": {...}, "city": {...},
  "phone": "040 333 1200", "location": {"lat":30.793,"lng":30.999}, "is24Hours": true, "followsParentHours": false,
  "hasEmergency": true, "emergencyPhone": "040 333 1299", "homeCollection": false, "description": {...},
  "rating": 4.3, "reviewCount": 128, "verified": true, "status": "Active",
  "hours": [{"dayOfWeek":0,"open":"00:00","close":"23:59"}], "departments": [{"id":2,"name":{...},"specialtyId":1}],
  "distanceKm": 0.8, "isOpenNow": true }
// doctor (from /doctors)
{ "id": 1, "name": {...}, "title": {...}, "gender": "male", "bio": {...}, "specialtyIds": [1], "yearsOfExperience": 18,
  "status": "Available", "statusUpdatedAt": "…", "rating": 4.8, "reviewCount": 143, "verified": true,
  "qualifications": [{"title":{...},"institution":{...},"year":2012}],
  "assignments": [{"id":1,"doctorId":1,"facilityId":8,"departmentId":null,"consultationFee":400,"slotMinutes":20,
                   "schedules":[{"dayOfWeek":0,"start":"17:00","end":"22:00"}],"overrides":[{"date":"2026-12-10","isUnavailable":true}]}],
  "minFee": 250, "nearestDistanceKm": 1.2, "availableToday": true }
// appointment
{ "id": 7, "assignmentId": 1, "doctorId": 1, "facilityId": 8, "patientId": "u-patient", "patientName": {...},
  "start": "2026-12-06T16:00:00.000Z", "end": "2026-12-06T16:20:00.000Z", "status": "Confirmed", "fee": 400, "createdAt": "…" }
// reservation
{ "id": 50, "inventoryId": 120, "medicineId": 1, "facilityId": 16, "patientId": "u-patient", "quantity": 2, "unitPrice": 28,
  "status": "Pending", "createdAt": "…", "expiresAt": "…" }
// lab order
{ "id": 1, "facilityId": 12, "patientId": "u-patient", "patientName": {...}, "status": "Ready", "isHomeCollection": false,
  "scheduledAt": "…", "createdAt": "…", "items": [{"testId":1,"price":150}],
  "result": {"fileName":"CBC-FBS-result.pdf","summary":{...},"releasedAt":"…"} }
// notification
{ "id": 3, "userId": "u-patient", "category": "Appointment", "title": {...}, "body": {...}, "link": "/patient/appointments", "isRead": false, "createdAt": "…" }
```

---------------------------------------------------------------------
## 4. Database
- Prisma, provider `sqlite` (file `backend/prisma/dev.db`, git-ignored). For production change provider to `postgresql` and `DATABASE_URL`.
- Bilingual text = `xxxEn` / `xxxAr` columns; enum-like values are strings validated by zod (portable SQLite ↔ PostgreSQL); user ids are strings (cuid, demo users have fixed ids like `u-patient`), everything else autoincrement ints.
- Seed (`prisma/seed.js`, data from `prisma/seed-data.js` = copy of `frontend/src/services/mock/seed.js`): 29 organizations, 43 facilities (22 in Tanta + El-Mahalla, Kafr El-Zayat, Zefta, Samanoud, Santa, Basyoun, Qutur) with hours & departments, 15 specialties, 26 doctors with qualifications/assignments/schedules, 7 medicine categories, 20 medicines, 6 alternative links, 219 inventory rows, 4 lab categories, 10 lab tests, 82 lab prices, 16 reviews, 11 users (bcrypt), 5 appointments (1 upcoming, 1 completed, 3 in today's queue), 1 pending reservation (holds 2 units), 2 favorites, 2 notifications, 1 prescription, 2 lab orders, 3 verification requests (2 pending), 2 audit logs.

Full schema (`backend/prisma/schema.prisma`):
```prisma
// HAKEEM database schema (Prisma).
// Local development: SQLite (file). Production: switch provider to "postgresql" and set DATABASE_URL.
// Text shown to users is stored in both languages (…En / …Ar); enum-like values are strings
// validated in the API layer (keeps the schema portable between SQLite and PostgreSQL).

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

// ───────────────────────────── Identity ─────────────────────────────

model User {
  id                 String    @id @default(cuid())
  email              String    @unique
  passwordHash       String
  fullNameEn         String
  fullNameAr         String
  phone              String?
  preferredLanguage  String    @default("ar") // ar | en
  isActive           Boolean   @default(true)
  verificationStatus String? // providers only: Pending | Approved | Rejected
  doctorId           Int?      @unique // set when the user is a doctor
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt

  roles              UserRole[]
  organizations      OrganizationMember[]
  doctor             Doctor?               @relation(fields: [doctorId], references: [id])
  appointments       Appointment[]
  reviews            Review[]
  favorites          Favorite[]
  notifications      Notification[]
  reservations       Reservation[]
  labOrders          LabOrder[]
  prescriptions      Prescription[]
  verificationRequests VerificationRequest[] @relation("requester")
  reviewedRequests   VerificationRequest[] @relation("reviewer")
  auditLogs          AuditLog[]
  resetTokens        PasswordResetToken[]
}

model UserRole {
  userId String
  role   String // Patient | Doctor | FacilityManager | Pharmacist | LabManager | Admin
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([userId, role])
}

model PasswordResetToken {
  id        Int       @id @default(autoincrement())
  userId    String
  tokenHash String    @unique // only a SHA-256 hash is stored, never the token
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime  @default(now())
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationRequest {
  id                 Int       @id @default(autoincrement())
  userId             String
  role               String
  organizationNameEn String
  organizationNameAr String
  licenseNumber      String
  documents          String    @default("[]") // JSON array of stored file names
  status             String    @default("Pending") // Pending | Approved | Rejected
  rejectionReason    String?
  reviewedById       String?
  reviewedAt         DateTime?
  createdAt          DateTime  @default(now())
  user               User      @relation("requester", fields: [userId], references: [id], onDelete: Cascade)
  reviewedBy         User?     @relation("reviewer", fields: [reviewedById], references: [id])
}

model AuditLog {
  id        Int      @id @default(autoincrement())
  userId    String?
  action    String
  entity    String
  createdAt DateTime @default(now())
  user      User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
}

// ───────────────────────────── Organizations & facilities ─────────────────────────────

model Organization {
  id         Int                  @id @default(autoincrement())
  nameEn     String
  nameAr     String
  createdAt  DateTime             @default(now())
  facilities Facility[]
  members    OrganizationMember[]
}

model OrganizationMember {
  userId         String
  organizationId Int
  user           User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)

  @@id([userId, organizationId])
}

model Specialty {
  id          Int               @id @default(autoincrement())
  nameEn      String
  nameAr      String
  icon        String            @default("stethoscope")
  doctors     DoctorSpecialty[]
  departments Department[]
}

model Facility {
  id                 Int       @id @default(autoincrement())
  organizationId     Int?
  parentFacilityId   Int?
  type               String // Hospital | Clinic | OutpatientClinic | Laboratory | Pharmacy
  nameEn             String
  nameAr             String
  addressEn          String
  addressAr          String
  cityEn             String
  cityAr             String
  phone              String?
  lat                Float
  lng                Float
  is24Hours          Boolean   @default(false)
  followsParentHours Boolean   @default(false)
  hasEmergency       Boolean   @default(false)
  emergencyPhone     String?
  homeCollection     Boolean   @default(false)
  descriptionEn      String?
  descriptionAr      String?
  rating             Float     @default(0)
  reviewCount        Int       @default(0)
  verified           Boolean   @default(true)
  status             String    @default("Active") // Active | Suspended
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt

  organization       Organization?     @relation(fields: [organizationId], references: [id])
  parent             Facility?         @relation("children", fields: [parentFacilityId], references: [id])
  children           Facility[]        @relation("children")
  hours              FacilityHour[]
  departments        Department[]
  assignments        Assignment[]
  appointments       Appointment[]
  inventory          InventoryItem[]
  reservations       Reservation[]
  labTests           FacilityLabTest[]
  labOrders          LabOrder[]
  reviews            Review[]
  favorites          Favorite[]

  @@index([type])
  @@index([lat, lng])
}

model FacilityHour {
  id         Int      @id @default(autoincrement())
  facilityId Int
  dayOfWeek  Int // 0 = Sunday … 6 = Saturday
  open       String // "09:00" facility local time
  close      String // may be past midnight, e.g. open 18:00 close 02:00
  isClosed   Boolean  @default(false)
  facility   Facility @relation(fields: [facilityId], references: [id], onDelete: Cascade)

  @@unique([facilityId, dayOfWeek])
}

model Department {
  id          Int          @id @default(autoincrement())
  facilityId  Int
  nameEn      String
  nameAr      String
  specialtyId Int?
  facility    Facility     @relation(fields: [facilityId], references: [id], onDelete: Cascade)
  specialty   Specialty?   @relation(fields: [specialtyId], references: [id])
  assignments Assignment[]
}

// ───────────────────────────── Doctors & scheduling ─────────────────────────────

model Doctor {
  id                Int               @id @default(autoincrement())
  nameEn            String
  nameAr            String
  titleEn           String
  titleAr           String
  gender            String // male | female
  bioEn             String?
  bioAr             String?
  yearsOfExperience Int               @default(0)
  status            String            @default("Available") // Available | InConsultation | Busy | OnBreak | Offline
  statusUpdatedAt   DateTime          @default(now())
  rating            Float             @default(0)
  reviewCount       Int               @default(0)
  verified          Boolean           @default(true)
  createdAt         DateTime          @default(now())

  user              User?
  specialties       DoctorSpecialty[]
  qualifications    Qualification[]
  assignments       Assignment[]
  appointments      Appointment[]
  reviews           Review[]
  prescriptions     Prescription[]
  favorites         Favorite[]
}

model DoctorSpecialty {
  doctorId    Int
  specialtyId Int
  doctor      Doctor    @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  specialty   Specialty @relation(fields: [specialtyId], references: [id], onDelete: Cascade)

  @@id([doctorId, specialtyId])
}

model Qualification {
  id            Int    @id @default(autoincrement())
  doctorId      Int
  titleEn       String
  titleAr       String
  institutionEn String
  institutionAr String
  year          Int
  doctor        Doctor @relation(fields: [doctorId], references: [id], onDelete: Cascade)
}

/// A doctor working at one facility, with its own fee, slot length and weekly schedule.
model Assignment {
  id              Int                @id @default(autoincrement())
  doctorId        Int
  facilityId      Int
  departmentId    Int?
  consultationFee Int
  slotMinutes     Int                @default(20)
  isActive        Boolean            @default(true)
  doctor          Doctor             @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  facility        Facility           @relation(fields: [facilityId], references: [id], onDelete: Cascade)
  department      Department?        @relation(fields: [departmentId], references: [id])
  schedules       Schedule[]
  overrides       ScheduleOverride[]
  appointments    Appointment[]

  @@unique([doctorId, facilityId])
}

model Schedule {
  id           Int        @id @default(autoincrement())
  assignmentId Int
  dayOfWeek    Int
  start        String // "17:00"
  end          String // "22:00"
  assignment   Assignment @relation(fields: [assignmentId], references: [id], onDelete: Cascade)
}

/// One-off change for a date: day off, blocked window, or extra hours.
model ScheduleOverride {
  id            Int        @id @default(autoincrement())
  assignmentId  Int
  date          String // "2026-12-05"
  isUnavailable Boolean    @default(true)
  start         String?
  end           String?
  note          String?
  assignment    Assignment @relation(fields: [assignmentId], references: [id], onDelete: Cascade)

  @@unique([assignmentId, date])
}

model Appointment {
  id           Int           @id @default(autoincrement())
  assignmentId Int
  doctorId     Int
  facilityId   Int
  patientId    String
  start        DateTime
  end          DateTime
  status       String        @default("Confirmed") // Pending | Confirmed | CheckedIn | InProgress | Completed | Cancelled | NoShow
  fee          Int
  cancelReason String?
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
  assignment   Assignment    @relation(fields: [assignmentId], references: [id])
  doctor       Doctor        @relation(fields: [doctorId], references: [id])
  facility     Facility      @relation(fields: [facilityId], references: [id])
  patient      User          @relation(fields: [patientId], references: [id], onDelete: Cascade)
  review       Review?
  prescription Prescription?

  @@index([doctorId, start])
  @@index([patientId])
}

// ───────────────────────────── Reviews, favorites, notifications ─────────────────────────────

model Review {
  id            Int          @id @default(autoincrement())
  doctorId      Int?
  facilityId    Int?
  patientId     String?
  appointmentId Int?         @unique // one review per completed visit
  patientNameEn String
  patientNameAr String
  rating        Int // 1..5
  comment       String       @default("")
  status        String       @default("Published") // Published | Hidden
  reported      Boolean      @default(false)
  createdAt     DateTime     @default(now())
  doctor        Doctor?      @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  facility      Facility?    @relation(fields: [facilityId], references: [id], onDelete: Cascade)
  patient       User?        @relation(fields: [patientId], references: [id], onDelete: SetNull)
  appointment   Appointment? @relation(fields: [appointmentId], references: [id], onDelete: SetNull)
}

model Favorite {
  id         Int       @id @default(autoincrement())
  userId     String
  doctorId   Int?
  facilityId Int?
  createdAt  DateTime  @default(now())
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  doctor     Doctor?   @relation(fields: [doctorId], references: [id], onDelete: Cascade)
  facility   Facility? @relation(fields: [facilityId], references: [id], onDelete: Cascade)

  @@unique([userId, doctorId, facilityId])
}

model Notification {
  id        Int      @id @default(autoincrement())
  userId    String
  category  String // Appointment | Reservation | LabOrder | Account | System
  titleEn   String
  titleAr   String
  bodyEn    String
  bodyAr    String
  link      String?
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, isRead])
}

model ContactMessage {
  id        Int      @id @default(autoincrement())
  name      String
  email     String
  topic     String
  message   String
  createdAt DateTime @default(now())
}

// ───────────────────────────── Medicines & pharmacy ─────────────────────────────

model MedicineCategory {
  id        Int        @id @default(autoincrement())
  nameEn    String
  nameAr    String
  medicines Medicine[]
}

model Medicine {
  id                   Int                   @id @default(autoincrement())
  categoryId           Int?
  nameEn               String
  nameAr               String
  genericName          String
  strength             String
  dosageFormEn         String
  dosageFormAr         String
  manufacturer         String
  requiresPrescription Boolean               @default(false)
  category             MedicineCategory?     @relation(fields: [categoryId], references: [id])
  inventory            InventoryItem[]
  alternatives         MedicineAlternative[] @relation("original")
  alternativeOf        MedicineAlternative[] @relation("alternative")
  reservations         Reservation[]
  prescriptionItems    PrescriptionItem[]
}

model MedicineAlternative {
  medicineId    Int
  alternativeId Int
  verified      Boolean  @default(false)
  medicine      Medicine @relation("original", fields: [medicineId], references: [id], onDelete: Cascade)
  alternative   Medicine @relation("alternative", fields: [alternativeId], references: [id], onDelete: Cascade)

  @@id([medicineId, alternativeId])
}

model InventoryItem {
  id               Int           @id @default(autoincrement())
  facilityId       Int
  medicineId       Int
  quantity         Int           @default(0)
  reservedQuantity Int           @default(0)
  price            Int
  updatedAt        DateTime      @updatedAt
  facility         Facility      @relation(fields: [facilityId], references: [id], onDelete: Cascade)
  medicine         Medicine      @relation(fields: [medicineId], references: [id], onDelete: Cascade)
  reservations     Reservation[]

  @@unique([facilityId, medicineId])
}

model Reservation {
  id          Int           @id @default(autoincrement())
  inventoryId Int
  medicineId  Int
  facilityId  Int
  patientId   String
  quantity    Int
  unitPrice   Int
  status      String        @default("Pending") // Pending | Ready | Collected | Cancelled | Expired | Rejected
  expiresAt   DateTime
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
  inventory   InventoryItem @relation(fields: [inventoryId], references: [id])
  medicine    Medicine      @relation(fields: [medicineId], references: [id])
  facility    Facility      @relation(fields: [facilityId], references: [id])
  patient     User          @relation(fields: [patientId], references: [id], onDelete: Cascade)
}

model Prescription {
  id            Int                @id @default(autoincrement())
  appointmentId Int?               @unique
  doctorId      Int
  patientId     String
  status        String             @default("Active") // Active | Completed | Cancelled
  notesEn       String?
  notesAr       String?
  issuedAt      DateTime           @default(now())
  appointment   Appointment?       @relation(fields: [appointmentId], references: [id], onDelete: SetNull)
  doctor        Doctor             @relation(fields: [doctorId], references: [id])
  patient       User               @relation(fields: [patientId], references: [id], onDelete: Cascade)
  items         PrescriptionItem[]
}

model PrescriptionItem {
  id             Int          @id @default(autoincrement())
  prescriptionId Int
  medicineId     Int
  dosage         String
  frequencyEn    String
  frequencyAr    String
  durationDays   Int
  prescription   Prescription @relation(fields: [prescriptionId], references: [id], onDelete: Cascade)
  medicine       Medicine     @relation(fields: [medicineId], references: [id])
}

// ───────────────────────────── Laboratories ─────────────────────────────

model LabTestCategory {
  id     Int       @id @default(autoincrement())
  nameEn String
  nameAr String
  tests  LabTest[]
}

model LabTest {
  id            Int               @id @default(autoincrement())
  categoryId    Int?
  code          String            @unique
  nameEn        String
  nameAr        String
  preparationEn String?
  preparationAr String?
  category      LabTestCategory?  @relation(fields: [categoryId], references: [id])
  facilities    FacilityLabTest[]
  orderItems    LabOrderItem[]
}

model FacilityLabTest {
  facilityId      Int
  testId          Int
  price           Int
  turnaroundHours Int
  homeCollection  Boolean  @default(false)
  facility        Facility @relation(fields: [facilityId], references: [id], onDelete: Cascade)
  test            LabTest  @relation(fields: [testId], references: [id], onDelete: Cascade)

  @@id([facilityId, testId])
}

model LabOrder {
  id               Int            @id @default(autoincrement())
  facilityId       Int
  patientId        String
  status           String         @default("Requested") // Requested | Scheduled | SampleCollected | Processing | Ready | Cancelled
  isHomeCollection Boolean        @default(false)
  address          String?
  scheduledAt      DateTime?
  resultFileName   String?
  resultSummaryEn  String?
  resultSummaryAr  String?
  resultReleasedAt DateTime?
  createdAt        DateTime       @default(now())
  updatedAt        DateTime       @updatedAt
  facility         Facility       @relation(fields: [facilityId], references: [id])
  patient          User           @relation(fields: [patientId], references: [id], onDelete: Cascade)
  items            LabOrderItem[]
}

model LabOrderItem {
  id      Int      @id @default(autoincrement())
  orderId Int
  testId  Int
  price   Int
  order   LabOrder @relation(fields: [orderId], references: [id], onDelete: Cascade)
  test    LabTest  @relation(fields: [testId], references: [id])
}
```

---------------------------------------------------------------------
## 5. How to run (Windows / PowerShell)
```
# backend (terminal 1)
cd "D:\depi Graduation project\backend"
npm install
npx prisma db push      # creates tables in prisma/dev.db + generates the client
npm run db:seed         # or: npm run db:reset  (wipe + seed)
npm run dev             # http://localhost:5080/api/v1/health
npx prisma studio       # optional DB browser

# frontend (terminal 2)
cd "D:\depi Graduation project\frontend"
npm install
npm run dev             # http://localhost:5173   (restart after editing .env)
npm run build && npm run preview
```
Demo accounts (password `Demo@1234` for all): patient@hakeem.demo, doctor@hakeem.demo (Dr. Karim El-Sayed, doctorId 1), facility@hakeem.demo (org 6), pharmacist@hakeem.demo (org 10), lab@hakeem.demo (org 8), admin@hakeem.demo; pending providers nabil@hakeem.demo (Doctor), reda@hakeem.demo (Pharmacist); queue patients amira@, hassan@, mariam@hakeem.demo.

---------------------------------------------------------------------
## 6. Current status (honest)
- Frontend: complete; `npm run build` passes with no warnings.
- Backend: all 90 endpoints written; `/health`, all public discovery endpoints (facilities, doctors, slots, medicines, reviews, specialties) confirmed working against the real DB from the running site.
- First booking attempt returned 401 only because the browser still had a mock-mode token (`mock.u-patient`). Fixed: mock tokens are dropped when `VITE_USE_MOCKS=false`, and any 401 now signs the user out in the UI. Authenticated flows (patient / doctor / pharmacist / lab / facility / admin) still need end-to-end testing.
- The backend code was syntax-checked and smoke-tested without a DB (Prisma engines couldn't be downloaded in my assistant's sandbox), so DB-touching endpoints are being tested for the first time now.

## 7. Known limitations / TODO
1. End-to-end test of every role on the real API and fix bugs (next step).
2. Deploy: PostgreSQL (e.g. Neon) + backend (e.g. Render: `npm start`, env vars, `prisma db push` + seed) + frontend (e.g. Vercel, `VITE_API_BASE_URL` = deployed API, `VITE_USE_MOCKS=false`, SPA rewrite in `vercel.json` exists); set `CORS_ORIGIN`/`FRONTEND_URL` to the Vercel URL.
3. Docs: README / docs still mention ASP.NET Core + SQL Server in places → update to Node/Express/Prisma.
4. Not implemented yet: real lab-result file upload/download (only file name + summary), password-reset e-mails (link is logged), refresh tokens, patient prescription upload, phone OTP/SMS, payments.
5. Public discovery endpoints load the whole catalog and filter in memory (fine for 43 facilities). For national scale: filter in SQL, PostGIS for geo queries, pagination, cached availability, Redis, extra indexes.
6. Some heroes/cards use images taken from reference designs; check licensing before a public launch. Unused leftovers to clean: `_preview/`, `_backup/`, `_image_pool/`, old SVG art (HospitalArt, LabScene, Capsule).
7. Legal for a real launch in Egypt: Personal Data Protection Law 151/2020 (licence from the PDPC, health data is sensitive, cross-border transfer needs a permit), contracts/ToS/privacy policy, real licence verification of providers, pharmacy rules (platform = directory + reservation, dispensing stays inside licensed pharmacies).

When you help me, please: keep JavaScript (no TypeScript), keep the existing folder structure and naming, keep API responses in the exact shapes above, keep bilingual `{en, ar}` texts and add new i18n keys to BOTH en.js and ar.js, and keep every server action checking role + ownership.
