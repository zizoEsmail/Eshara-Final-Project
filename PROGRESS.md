# PROGRESS — HAKEEM

## Session 5b — Sat Dec 5, 2026 (19:50) — doctor photos, provider entry points
- Team-supplied portraits cropped to square head-and-shoulders (name tags / badges / AI watermarks cropped out) → `src/assets/doctors/doctor-<id>.webp` (19 doctors). `DoctorAvatar` picks them up automatically (import.meta.glob) and falls back to initials; doctor page hero and doctor profile card use them too.
- Not used: one photo with an Adobe Stock watermark; one photo of a doctor with a child. Second batch added later → **all 26 doctors have a photo**; visible name tags on coats were cropped out.
- Navbar: quiet "For providers" link; both sign-up pages: Patient / Healthcare provider switch.

## Session 5 — Sat Dec 5, 2026 (19:15) — team logo + name
- New brand from the team's logo: pin + cross + heartbeat mark, tagline **"Your Smart Healthcare Companion" / "حكيم .. صحتك أسهل"**.
- Mark extracted from the supplied PNG (already transparent); the cross was a see-through cut-out, filled white so the mark also works on the navy footer and slides. Files: `src/assets/brand/hakeem-mark.webp`, `hakeem-lockup.webp`; favicons `public/favicon-32/48.png`, `apple-touch-icon.png`, `icon-192/512.png`.
- `Logo`/`LogoMark` use the mark; new `LogoLockup` (full artwork) on sign-in/sign-up pages; footer logo shows the tagline; browser tab title and description updated; `brand.tagline` in both languages.
- Presentation title and closing slides use the new logo and tagline.

## Session 4g — Sat Dec 5, 2026 (04:10) — mobile check (375 px) by the agent in the app's browser
- Checked every public page and every dashboard page of all six roles at 375×812 (and a tablet pass at 768): automatic horizontal-overflow scan + screenshots of key pages (home, hospitals, prescriptions, patient overview, menu drawer, doctor schedule, admin catalog, patient-file modal).
- **Fixed:** `/clinics` was 820 px wide on phones (doctor rail inside a grid); `/doctor/profile` and `/admin/catalog` overflowed (long truncated text in single-column grids). Global rule in `index.css`: single-column grids use `minmax(0,1fr)` (specificity 0, so `sm:/lg:grid-cols-*` still apply — verified at 768 px). `CardTitle` wraps.
- After the fixes: **0 overflowing elements on all pages** at 375 px; no page crashed.
- Dev setup: Vite proxies `/api` → `http://localhost:5080`; `frontend/.env` now uses `VITE_API_BASE_URL=/api/v1` (same origin, no CORS locally). Production still sets the full API URL in Vercel.

## Session 4f — Sat Dec 5, 2026 (03:50) — whole-prescription reservation, facility reviews
- **Reserve a whole prescription at one pharmacy:** `GET /prescriptions/:id/pharmacies` ranks pharmacies by how many prescribed medicines are in stock now (then open-now, then distance); `POST /prescriptions/:id/reserve` holds one pack of each available medicine (same atomic stock hold as single reservations) and reports what was missing. "Reserve at one pharmacy" on each active prescription.
- **Rate pharmacies / labs / hospitals:** `POST /reviews/facility` — only after a collected reservation / released lab result / completed visit at that place, once per facility; facility rating updated. Buttons on Reservations (collected) and Lab results (ready). Reviews show on the facility page.
- 2 new API tests. i18n 926 = 926; whole-frontend scan clean. API doc regenerated.
- **Verified on the dev PC (02:44):** `npm run test:api` **26/26 pass**; `npm run build` passes (largest chunk 475 kB / 124 kB gzip).

## Session 4e — Sat Dec 5, 2026 (03:30) — Phase 3b: gaps found in review
- **Doctor → patient file:** `GET /doctor/patients/:id` (+ lab-result and uploaded-file downloads). Allowed only if the patient has a non-cancelled appointment with this doctor (else 404); each opening goes to the audit log. "Patient file" button on Appointments and Queue.
- **Admin catalog:** `GET /admin/catalog`, `POST /admin/medicines`, `POST /admin/lab-tests` (duplicates refused, audited). New Admin → Catalog page. Pharmacies/labs can offer the new items immediately.
- **Doctor private clinic:** `POST /doctor/clinics` creates the doctor's organisation (first time), a Clinic facility and the workplace assignment; the doctor then sets hours on the Schedule page and patients can book. "Open my clinic" on the doctor profile.
- Shared `lib/branch.js` (validation + facility creation) used by branches and clinics.
- 3 new API tests (record access rules + audit, catalog → inventory/lab offer, clinic → schedule → booking). i18n 913 = 913; whole-frontend scan clean. `docs/API_DESIGN.md` regenerated.

## Session 4d — Sat Dec 5, 2026 (03:00) — Phase 6: deployment readiness + docs
- **PostgreSQL for production without touching local SQLite:** `npm run pg:schema` generates `prisma/postgres/schema.prisma` from the one schema; `build:prod` / `start:prod` scripts; seed moves PG id sequences past the demo ids; `seed-if-empty.js` seeds only the first deploy.
- **render.yaml** blueprint (root `backend`, health check, generated `JWT_SECRET`, `npm ci --include=dev`). `frontend/.env.production.example`; `vercel.json` SPA rewrite already present.
- **Env validation in production:** refuses localhost `CORS_ORIGIN`/`FRONTEND_URL`, non-PostgreSQL `DATABASE_URL`, placeholder `JWT_SECRET` (verified by running it). Optional `UPLOAD_DIR` for a persistent disk. Graceful shutdown on SIGTERM.
- All uploads now use the shared private uploader. Root `.gitignore` added.
- **Docs rewritten:** README (Node stack, run, tests, accounts, honest limitations), PROJECT_PLAN (stack + decisions updated), `docs/API_DESIGN.md` (generated: 100 endpoints + access, error codes, rules), `docs/DATABASE_DESIGN.md` (generated: 35 Prisma models + constraints), new `docs/DEPLOYMENT.md`. No ASP.NET/SQL Server left except the decision history.
- Not verified by the agent: an actual deploy (needs the user's Render/Vercel/Neon sign-in) and `prisma db push` against PostgreSQL.

## Session 4c — Sat Dec 5, 2026 (02:30) — profiles & patient uploads
- **Patient / any user:** edit name & phone (`PUT /me`, session updated in place) and change password (`PUT /me/password`, current password required). "Edit details" + "Change password" on the patient profile; "Change password" on the doctor profile.
- **Doctor:** edit public profile — title, bio (AR/EN), gender, years of experience, specialties (1–5), qualifications (≤10) via `PUT /doctor/profile`; profile card now shows specialties and qualifications. Name stays admin-controlled.
- **Patient prescription upload:** new `PatientDocument` model; `GET/POST /prescriptions/uploads`, `GET /prescriptions/uploads/:id/file`, `DELETE /prescriptions/uploads/:id` — owner-only, magic-byte check, Arabic file names kept. UI card on the Prescriptions page.
- Upload display names: Arabic names are decoded correctly (busboy latin1 → UTF-8) for lab results too.
- New API tests (3): profile/password, doctor profile, private uploads. i18n 884 = 884; whole-frontend undefined-name scan clean.
- **Dev PC:** `npm run db:push` (new table) → `npm run test:api`.

## Session 4b — Sat Dec 5, 2026 (02:15) — Phase 3 start
- Providers can add branches: `POST /manage/facilities` (role decides the type; Egypt bounds on coordinates; default hours 09:00–22:00; audit log) and an **Add branch** button on the Pharmacy / Lab / Facility overview pages (bilingual form, click-on-map or "use my location"). Mock mode supports it too.
- API test extended: newly approved pharmacist creates a branch → visible in discovery; Hospital refused for a pharmacist; coordinates outside Egypt refused; patient / unverified refused. **To run on the dev PC.**
- Morgan request log is now only printed in development (tests are quiet).
- i18n: 841 = 841 keys.
- Fixed (pre-existing bug): every pharmacy details page crashed (`isPatient is not defined`) — the lab-test request block had been duplicated into the pharmacy stock card. Removed; empty-stock message added.
- Fixed: "Use my location" in Add branch crashed the map (NaN LatLng while the modal animates) — safe re-centre.
- Dev-only: the error page now shows the real error message.
- Whole-frontend scan (TypeScript checker on all 127 JS/JSX files): **no other undefined variables**.

## Session 4 — Sat Dec 5, 2026 (02:00) — gap analysis + security fixes
- Full gap analysis from the code: **docs/GAP_ANALYSIS.md** (feature matrix for all six roles, security checklist, files changed, tests run).
- Fixed: concurrent double booking (lock + unique `slotKey`), stock overselling (atomic SQL), reservation expiry (60 s job, release exactly once), unverified providers blocked from `/doctor/*` and `/manage/*`, suspended labs refused, conditional status transitions, magic-byte file validation.
- New: real lab-result file upload + owner-only download; admin can open provider documents.
- Tests on the dev PC: `npm test` **8/8 pass**, `npm run test:api` **18/18 pass** (double booking, oversell, expiry, auth/roles, ownership, private files, suspension, bilingual data).

## Session 2b — Thu Dec 3, 2026 (02:30)
- Dashboard top bar and sidebar are now frosted/semi-transparent like the public navbar (whole site consistent).
- Demo data expanded (all fictional, Gharbia): 43 facilities (9 hospitals incl. children's & internal labs/pharmacies, 12 clinics, 9 labs, 13 pharmacies) across Tanta, El-Mahalla, Kafr El-Zayat, Zefta, Samanoud, Santa, Basyoun and Qutur; 26 doctors; 15 specialties (+ Urology, Endocrinology, Chest, Psychiatry, General Surgery); 20 medicines; 219 stock rows; 16 reviews.
- Mock state v3: migration merges the new catalog rows into browsers that already have data — existing bookings and provider edits are kept; original stock row ids unchanged (verified).
- Verified: all doctor schedules fall inside their facility's opening hours; department and assignment ids unique; 26 workflow checks still pass.

## Session 2 — Thu Dec 3, 2026 (02:00) — frontend completed
- **All role dashboards implemented** (see docs/FRONTEND_ROUTES.md): Doctor, Pharmacist, Lab manager, Facility manager, Admin — no placeholder pages left.
- **Patient additions:** prescriptions, lab results (view result), home services, request lab tests from a lab page (with home collection), rate completed visits (one review per visit), report a review.
- **Auth additions:** forgot / reset password; disabled accounts cannot log in.
- **Data layer:** doctors, facilities, lab tests, reviews, specialties and alternatives are now editable mock data (state v2 with migration that keeps existing bookings). New: prescriptions, lab orders/results, verification requests, audit log. `services/endpoints/provider.js` holds role services; each mock method checks role *and* resource ownership; HTTP versions map to docs/API_DESIGN.md.
- **Verified:** syntax of all 111 source files; every import resolves to an existing export; every UI text key exists in Arabic and English (560 keys each); 26 end-to-end workflow checks run in Node passed (pharmacy reserve→ready→collected stock math, doctor queue call-next, schedule overlap rejection, prescription only for own patient, admin approve/reject/suspend/disable, lab request→result release, review eligibility, cross-organization access denied, password reset).
- **Not verified by the agent:** a real `vite build` / visual check in a browser (no package access). Run `npm run dev` and report any errors.

### Next
1. User runs the app and reports issues.
2. Backend (.NET 8 + SQL Server) per DATABASE_DESIGN / API_DESIGN — requires the .NET 8 SDK and SQL Server on the user's machine.

## Session 1b — Thu Dec 3, 2026 (00:00)
- Frontend converted from TypeScript to JavaScript (.jsx/.js) at the team's request.
  Types were stripped by the TypeScript compiler (no hand edits to logic), then formatted with Prettier.
  `tsconfig*.json` replaced by `jsconfig.json` (keeps the `@/` import alias working in VS Code).
- All relative and `@/` imports verified to resolve to existing files.
- Color palette #03045E · #0077B6 · #00B4D8 · #90E0EF · #CAF0F8 made dominant (~75%): tokens map directly to palette colors, navy navbar/dashboard bar, cyan-tinted sidebar & backgrounds, navy "How it works" band, palette map markers. Red/green/amber kept only for status meaning.
- Removed the demo banner and every user-facing "demo/تجريبي" label (incl. the demo-accounts panel on login) — the UI now presents as a production product. Accounts still work; see README.
- Language is now automatic: Arabic (RTL) when the device/browser prefers Arabic, otherwise English (LTR). Manual switcher removed. Navbar widened (max 1520px, 72px tall).
- Tried a bento-style visual refresh, reverted at the team's request (too heavy). Kept one small change: buttons are pill-shaped.
- Light touches from the references on the existing design: two-weight hero headline, glass "open now" chip on the hero map (map unchanged), big light-weight stat numbers, round arrow bubbles on service cards and provider CTA, cards 20px radius.
- Second light pass: pill search with round search button, "available today" doctor glass chip on the map, navy highlight on the first service card, "How it works" as a rounded block with 01/02/03, pill links in navbar and dashboard sidebar.
- Navbar: near full width (max 1840px), icon beside each link (desktop links from xl, menu below). Doctor illustration behind the map was tried and removed at the team's request; map back to its original size/position.
- Patient overview redesigned after the Youcare reference: time-based greeting, blue next-visit card, upcoming/attendance/reservation-hold progress cards, 6-month visits bar chart with average line, my information, my doctors. All values computed from real (mock) data.
- Same style applied to Appointments, Medicine reservations, Favorites, Notifications and Profile (shared features/patient/DashUI.jsx: header, pill tabs with counts, mini stat cards). New logo: map-pin + medical-cross mark; brand name shown in the interface language only (حكيم / Hakeem); new favicon.
- Dashboard theme applied site-wide via components/shared/PageKit.jsx (DashHeader, MiniStat, PillTabs, FeatureCard, IconBubble, CardTitle): doctor & facility discovery (stat cards, pill toggles), doctor & facility details (blue feature hero + stat cards), medicine search, booking, role overviews, About, Services. PageHeader now renders the same header everywhere.
- Navbar is now frosted/semi-transparent (white glass, stronger on scroll); the landing hero extends behind it. Visitors see website links (Home, Services, About, Contact); signed-in users see app links (Doctors, Hospitals, Clinics, Labs, Pharmacies, Medicines). New Contact page with validated form (mock stores locally; API: POST /contact).

## Session 1 — Wed Dec 2, 2026 (evening)

### Environment findings
- Project folder was empty → fresh start.
- Build environment available to the agent had **no package-registry access** (npm 403) and **no .NET SDK**.
  Consequently `npm install`, `vite build` and any `dotnet` command were **not run** by the agent.
- Verification that *was* done:
  - Type-check of all app code with TypeScript strict mode against loose stubs for third-party
    libraries → 0 errors in project code (catches syntax, i18n keys, own-module types; does **not**
    validate usage of React/Router/Query/Zod/Leaflet APIs).
  - Runtime test of the availability engine + seed under Node (TZ=Africa/Cairo): after-midnight
    pharmacy hours, outpatient clinic closed when not in schedule, past slots excluded, booked slot
    blocked for the doctor.

### Completed
| Area | Status |
|---|---|
| Docs: PROJECT_PLAN, REQUIREMENTS, DATABASE_DESIGN, API_DESIGN, FRONTEND_ROUTES | ✅ written |
| Vite/TS/Tailwind config, design tokens, Vercel rewrite, `.env.example` | ✅ |
| i18n: full AR (RTL) / EN (LTR), typed keys, persisted, `dir` switching, locale formatting | ✅ |
| Design system: Button, Card, Badge, Input/Select/Textarea/Toggle, Modal, Feedback, Rating, Logo | ✅ |
| Service layer: axios client + session, mock/HTTP services for auth, discovery, medicines, patient | ✅ |
| Demo dataset: 20 facilities (Tanta, Mahalla, Kafr El-Zayat, Zefta), 10 doctors / 15 workplaces, 12 medicines, 61 inventory rows, 10 lab tests | ✅ |
| Availability engine (schedule ∩ facility hours ∩ parent restriction − overrides − bookings) | ✅ tested |
| Public pages: Landing, About, Services, Doctor discovery/details, Hospital/Clinic/Lab/Pharmacy discovery + details, Medicine search, Emergency | ✅ |
| Map: Leaflet/OSM, typed markers, map↔list hover/select sync, real geolocation only on request | ✅ |
| Auth: login (demo buttons), patient register, provider register with document validation → Pending | ✅ |
| Route guards (role-based), 403/404 | ✅ |
| Booking flow: workplace → day → slot → confirm; server-side conflict check; reschedule; cancel | ✅ |
| Medicine reservation: quantity ≤ available, 24 h hold, auto-expiry, cancel releases stock | ✅ |
| Patient dashboard: overview, appointments, reservations, favorites, notifications, profile/settings | ✅ |
| Doctor / Facility / Pharmacist / Lab / Admin dashboards | ⏳ overview + notifications only (honest "next phase" notice) |

### Not yet done (next session, in order)
1. User runs `npm install && npm run dev` on Windows; fix any compile errors reported.
2. Doctor dashboard: workplaces, schedules, overrides, status, appointments, queue.
3. Pharmacist (inventory, alternatives, reservations) and Lab (tests/prices, orders, results).
4. Facility manager (branches, departments, hours, doctors) and Admin (verification approvals, users, audit log).
5. Prescriptions, lab results, home services pages for patient.
6. Backend: .NET 8 solution, EF Core model per DATABASE_DESIGN.md, Identity + JWT, endpoints per API_DESIGN.md.
   Requires the .NET 8 SDK and SQL Server (LocalDB or Docker) on the user's machine.
7. Integration (`VITE_USE_MOCKS=false`), tests, deployment.

### Blockers
- Package installs and .NET are unavailable to the agent; builds must run on the user's machine
  until network access for package installs is enabled for this account.

## Session 2c — Site-wide glass theme (Dec 4, 2026)
- Theme inspired by a soft frosted-glass login reference: blue-lavender gradient body, decorative glass orbs (`components/layout/AmbientBackground.jsx`) behind every layout.
- Tokens: canvas `#EAF1FA`, line `#D3E3F1`; shadows `card`/`pop` with inner highlight, new `glow` and `inset`; `animate-drift`.
- Utilities: `.glass`, `.glass-strong`, `.caps-caption` (letter-spacing only in English), frosted `.field-input`.
- Components: Card/Modal/PageKit/DataTable on glass; Button primary = glossy gradient + glow; Input gained `trailing` slot.
- Auth: centered layout with big glass logo tile; Login with show/hide password, remember + forgot row, arrow-bubble button. Social login / dark mode intentionally not added (not implemented).
- Verified: all 113 JS/JSX files parse; Tailwind CSS compiles. Backup of pre-theme files in `_backup/theme-before-glass/`.

## Session 2d — Map resize crash + motion system (Dec 4, 2026)
- Fixed `Invalid LatLng (NaN, NaN)` on window resize: MapView skips fly/fit while the container is zero-sized, refits on ResizeObserver, filters invalid coordinates.
- Added `RouteErrorPage` as errorElement on every top-level route (friendly glass error screen instead of React Router's dev screen).
- Motion system: one easing curve (`ease-soft`), route transitions (`animate-page` keyed by pathname), staggered stat tiles and result lists (`.stagger`, `.stat-tile`), scroll reveal on landing sections (`.reveal` + `useScrollReveal`), hover lift on cards (`.lift`), button press, drawer slide (RTL-aware), dropdown/mobile-menu scale-in, modal pop + backdrop fade, skeleton shimmer, full `prefers-reduced-motion` support.

## Session 2e — Premium motion layer (Dec 4, 2026)
- `src/components/motion/index.jsx` (no new deps): `Link`/`NavLink`/`useNavigate` wrappers that navigate through the View Transitions API (33 files switched); `useIndicator` + `Indicator` gliding active pill (navbar, dashboard sidebar, PillTabs, landing search scopes); `CountUp` (stats, MiniStat, open-now chip); `GlobalMotion` (cursor spotlight on `.lift` cards + background parallax).
- CSS: route view transitions (header/sidebar/background stay still), doctor avatar shared-element morph card → details, glossy sweep on gradient buttons, hero choreography (masked line rise, map blur-in, floating chips, live dot), map pins drop in, scroll progress bar (scroll-driven), spring easing token `ease-spring`, smooth scrolling. All disabled under prefers-reduced-motion. Firefox/older browsers fall back to the CSS page fade.

## Session 2f — Pharmacies page redesign (Dec 4, 2026)
- New `/pharmacies` landing (`features/pharmacies/PharmaciesPage.jsx`) inspired by a glassy pharma-research reference: hero with SVG glass capsule + molecules, live stats, services cards (art top / icon | title bottom), "search → compare → reserve → pick up" band, embedded live finder (`FacilityDiscoveryPage embedded`), partner CTA with helix art.
- Illustrations are original SVGs in `features/pharmacies/PharmacyArt.jsx` (no stock photos). New i18n namespace `pharmaPage` (en/ar parity 596 keys).

## Session 2g — Labs page redesign (Dec 4, 2026)
- New `/labs` landing (`features/labs/LabsPage.jsx`) from two references (lab-equipment hero + glassy clinic site): glass hero card with 4-line two-tone headline, outline + dark CTA pills, navy stats bar (labs / home collection / open now, count-up), lab-bench SVG panel with a glass "Verified labs" badge, trust row; numbered service cards (01–03) with glass hexagons; embedded live lab finder; CTA with glass cell-sphere art.
- Original SVG art in `features/labs/LabArt.jsx` (LabScene, HexCluster, CellSphere). i18n `labPage` (en/ar parity 628 keys).
- 2g follow-up (notched hero / Exo 2 font) was tried and reverted at the user's request.
- Labs hero art (LabScene) redrawn to look like a bright lab photo: blurred shelves (depth of field), white microscope with black optics, tube rack, flask, petri dish, glossy bench. Preview render in _preview/.
- Labs hero now uses the client-supplied photo (src/assets/lab-hero.jpg): white marker dots and the baked-in English badge removed, denoised + 3x upscaled (1146px); our own translated 'Verified labs' label sits in the notch.

## Session 2h — Doctors & Hospitals pages redesign (Dec 4, 2026)
- `/hospitals` → `features/hospitals/HospitalsPage.jsx`: hero with SVG hospital building fading into the page, overlapping stats card (hospitals / 24h emergency / departments / avg rating), specialty circles, "why" checklist + feature tiles, embedded live finder, emergency banner with 123 ambulance number.
- `/doctors` → `features/doctors/DoctorsPage.jsx`: hero with inline stats and floating top-rated doctor cards in a soft circle with capsule shapes, specialty circles that filter the list, top-rated doctors rail with arrows, embedded finder (`DoctorDiscoveryPage embedded`), perks + CTA block.
- Shared `components/shared/specialtyIcon.js`; i18n `hospPage`, `docPage`, `common.previous` (en/ar parity 682 keys). No photos of people used (fictional doctors use initials avatars).
- Hospitals hero now uses the client-supplied building photo (src/assets/hospital-hero.jpg): cropped from the reference, other brand's name removed from the sign, denoised + 3x upscaled.
  RTL uses a mirrored copy (hospital-hero-rtl.jpg, entrance lettering removed) so the building faces the text.
- Doctors page specialty section → picture cards: original per-specialty SVG scenes (components/shared/SpecialtyArt.jsx, 15 specialties) with overlapping icon badge, 12 shown + 'view all' toggle; click filters the list.
- Specialty cards auto-use real photos placed in frontend/src/assets/specialties/<slug>.jpg (import.meta.glob), SVG fallback; AI prompts in docs/SPECIALTY_IMAGE_PROMPTS.md.

## Session 2i — Home sections copied from client reference (Dec 4, 2026)
- Landing 'Services' and 'How it works' replaced by: 'Our services' (3 photo cards: checkups→doctors, diagnostics→labs, pharmacy→pharmacies + See More) and a feature-pills + heading + doctor photo section. Photos cropped from the client's reference (src/assets/home/*), baked-in arrow buttons removed, 3x upscaled; i18n 'home2'.
- Doctors hero: client photo (src/assets/doctors-hero.jpg, stray text removed, 3x upscaled, multiply-blended) replaces the 3 floating doctor cards.
- Pharmacies hero: client capsule photo (src/assets/pharmacy-hero.jpg, stray text removed, 3x upscaled) with radial edge fade replaces the SVG capsule.
  Doctors hero background removed → transparent WebP (doctors-hero.webp).
  Pharmacies hero: background re-lit to the site colour and made transparent (pharmacy-hero.webp).
- Home doctor photo: white background removed → transparent doctor-cta.webp; section background now the site background.

## Session 2j — Medicines page redesign (Dec 4, 2026)
- `/medicines` → `features/medicines/MedicinesPage.jsx` (references: pharmaceutical company sites): hero with vials photo fading into the page + working search box, overlapping 4-feature card, about section with the client's lab-desk photo and a navy stat card (medicines / pharmacy branches, count-up), category cards (7 categories with icons + counts) that filter the search, embedded live search (`MedicineSearchPage embedded`, new `cat` filter chip, no autofocus when embedded), navy "commitments" banner (no fake certification seals).
- Photos: `src/assets/medicines/medicines-hero.jpg` (cropped from the reference, 3x upscaled) and `medicines-about.jpg` (client photo). i18n `medPage` (en/ar parity 739 keys).
- Specialty photos: all 15 specialties now have client-supplied photos (cropped 5:3, 1000x600) in frontend/src/assets/specialties; spare/unused images kept in _image_pool/ (watermarked ones labelled, not used).
- Doctors page specialties → 3-up auto-rotating carousel (features/doctors/SpecialtyCarousel.jsx): centre card in focus, neighbours faded (35%), advances every 3.5s, pauses on hover/focus/reduced-motion, arrows + dots + keyboard, RTL-aware; centre click filters doctors.
- Footer redesigned: floating white CTA card (find a doctor / emergency 123) over a navy gradient footer with dot pattern; brand + location/contact/ambulance, Explore / Hakeem / For providers columns with animated bullets, bottom bar with year, disclaimer and back-to-top. i18n footer.* expanded.

## Session 2k — Brand polish (Dec 4, 2026)
- Logo redesigned: glossy blue gradient tile with white map-pin + gradient cross (LogoMark, favicon.svg); wordmark in Readex Pro with navy gradient; hover tilt.
- Typography: Readex Pro (Arabic + Latin) for h1–h3 and the wordmark; body unchanged (IBM Plex Sans Arabic / Manrope).
- One button system (.btn + .btn-primary/.btn-dark/.btn-outline/.btn-light/.btn-ghost/.btn-danger, .btn-sm/.btn-lg) in index.css; Button/ButtonLink mapped to it; 16 hand-styled page buttons converted.
- Medicines hero photo re-processed (4x edge-aware upscale) and shown at most 820px wide to limit stretching.
- Buttons restyled to match the navbar: pill shape, blue→navy gradient with glow (same as the active nav link) for primary/dark, frosted white with navy text for outline.
- Buttons wider: px-8 + min-width 9.5rem (lg px-10 / 12rem, sm unchanged width rules).

## Session 2l — Clinics page redesign (Dec 4, 2026)
- `/clinics` → `features/clinics/ClinicsPage.jsx` from the client's hospital-site reference (all its photos except the hospital building and the "IGD" sign photo): hero (doctor & child, sign text removed) fading into the page + overlapping stats card; "Our services" photo cards with icon badges (specialist clinics / inpatient / emergency / radiology / lab / pharmacy → real routes); doctors row pairing each photo with the top-rated clinic doctor of the same gender (real names, specialty, rating, link to profile); navy facilities band (ICU / VIP / OR / lab / ambulance); embedded live clinic finder; health tips cards linking to relevant specialists; help CTA with ambulance 123 + book link.
- 19 photos cropped from the reference into src/assets/clinics (4x edge-aware upscale — the source is small, so they stay soft). i18n `clinicPage` (en/ar parity 805 keys).
- vite.config: manualChunks (react / map / data / icons) to split the 1 MB bundle.

## Session 3 — Backend start: Node.js (Dec 4, 2026)
- Decision (user): backend in **Node.js** instead of ASP.NET Core (.NET not installed; same language as the frontend; deadline Dec 6). Stack: Express + Prisma (SQLite locally, PostgreSQL in production) + JWT + bcrypt + Zod.
- Step 1 — skeleton in `backend/`: env validation (zod), helmet, CORS allow-list, JSON limit, ProblemDetails errors (same shape the frontend expects), `GET /api/v1/health`, port 5080 (matches frontend .env.example). `.env` generated locally with a random JWT secret (git-ignored).
- Step 2 — Prisma schema (backend/prisma/schema.prisma): 34 models — identity (User, UserRole, reset tokens, verification requests, audit log), organizations/facilities (hours, departments), doctors (specialties, qualifications, assignments with weekly schedules + date overrides), appointments, reviews, favorites, notifications, contact messages, medicines (categories, alternatives, inventory, reservations), prescriptions, labs (tests, facility prices, orders + items). Bilingual text as En/Ar columns; status values as validated strings (portable SQLite ↔ PostgreSQL). Could not validate here (Prisma engines blocked in the agent sandbox) — validated by the user's `prisma db push`.
- Step 3 — seed: prisma/seed-data.js (catalog copied from the frontend mock) + prisma/seed.js (organizations, facilities with hours/departments, doctors with specialties/qualifications/assignments/schedules, medicines/inventory/alternatives, lab tests/prices, reviews, 11 demo users with bcrypt hashes, appointments incl. today's queue, reservation, favorites, notifications, prescription, lab orders, verification requests, audit log).
- Step 4 — Auth (backend/src/modules/auth): login (bcrypt, constant-time miss, rate-limited), register (Patient only), register-provider (multipart, PDF/JPG/PNG ≤5MB ×5, random file names, Pending + VerificationRequest), logout, forgot/reset password (32-byte token, only SHA-256 stored, 1h, single use, link printed in dev console), GET/PUT /me (no role/e-mail changes). JWT (HS256, 2h, issuer) + requireAuth (re-reads user, blocks disabled) / requireRole / requireApproved middleware. Smoke-tested without DB: 401/400/404 ProblemDetails correct.
- Steps 5–7 — full API ported from the frontend mock (same rules, same JSON shapes): `modules/public` (facilities + filters/open-now/distance, facility details/children, lab tests, doctors + summary/availableToday/sort, doctor details, slots, specialties, reviews, medicines search/categories/details/availability/alternatives, pharmacy stock, contact), `modules/patient` (appointments book/cancel/reschedule with server-side slot check, reservations with race-safe stock hold + 24h expiry, favorites, notifications, prescriptions, lab orders, reviews once per completed visit + rating update, report), `modules/provider/doctor.routes` (profile, status, appointments, status flow, queue call-next, schedules with overlap check, overrides, prescriptions, reviews), `modules/provider/manage.routes` (pharmacist inventory/reservations/alternatives, lab tests/orders/results, facility info/hours/departments/doctors/appointments, own verification — all with organization ownership checks), `modules/admin` (stats, approve/reject → creates doctor profile or organization, users enable/disable, facility suspend, specialties, review moderation, audit log). Shared converters in `lib/shapes.js`; availability/time/geo copied from the frontend; server TZ = Africa/Cairo.
- Step 8 — frontend `.env`: VITE_USE_MOCKS=false (calls the Node API at :5080). Set back to true to use the in-browser demo.
- Fix: old demo-mode sessions (mock.* token) are dropped when using the real API; any 401 now signs the user out in the UI (event 'hakeem:signed-out'). Dev builds show the server's error message next to the generic one.
- Demo region move to Beni Suef was tried and reverted at the user's request (data back in Tanta/Gharbia).
