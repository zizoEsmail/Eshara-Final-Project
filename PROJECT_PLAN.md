# HAKEEM (حكيم) — Project Plan

Geospatial healthcare management platform connecting patients with doctors, hospitals, clinics, laboratories and pharmacies.

**Deadline:** Sunday, December 6, 2026 (evening) — demo-ready.
**Started:** Wednesday, December 2, 2026.

## Repository layout

```
depi Graduation project/
├── PROJECT_PLAN.md          ← this file
├── PROGRESS.md              ← running status log
├── docs/
│   ├── REQUIREMENTS.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DESIGN.md
│   └── FRONTEND_ROUTES.md
├── frontend/                ← React + JavaScript (JSX) + Vite + Tailwind (Vercel)
└── backend/                 ← Node.js + Express + Prisma (Render)
    ├── src/{config,lib,middleware,modules,routes}
    ├── prisma/{schema.prisma,seed.js}
    └── test/{unit,api}
```

## Stack (non-negotiable)

| Layer | Technology |
|---|---|
| Frontend | React 18, JavaScript (JSX — changed from TypeScript at the team's request on Dec 3), Vite, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod, Leaflet + OpenStreetMap |
| Backend | Node.js 22, Express 4, Prisma 6, JWT (HS256), bcrypt, zod, helmet, multer — **changed from ASP.NET Core on Dec 4** at the team's request |
| Database | SQLite (development) → PostgreSQL (production, Neon/Render). Distances by Haversine in the API |
| Hosting | Vercel (frontend), Render (API), Neon PostgreSQL |

## Phases and schedule

The time budget is tight (≈4.5 days). Scope is prioritised so that a working
core exists at every checkpoint; lower-priority modules get their data model and
integration-ready structure first, then UI depth if time remains.

| Day | Phase | Goal |
|---|---|---|
| Wed Dec 2 (night) | 1 | Docs, frontend scaffold, design system, i18n, layouts, landing, auth, discovery + map |
| Thu Dec 3 | 2 | Patient dashboard, booking flow, medicine search + reservations, doctor dashboard (schedules, queue) |
| Fri Dec 4 | 2→3 | Provider/admin dashboards; Node.js backend: Prisma schema, auth, all 90 endpoints ported from the mock services |
| Sat Dec 5 | 3→4 | Gap analysis, security fixes (double booking, overselling, private files), missing features, automated tests, deployment config |
| Sun Dec 6 | 4→5 | Manual test of all roles, deploy (Vercel + Render + Neon), defence prep |

## Priority tiers

**P0 — must work end-to-end for the demo**
Auth + roles, doctor/facility/lab/pharmacy discovery with map & distance, doctor
details + booking with conflict prevention, medicine search across branch
inventories + reservation, patient/doctor dashboards, provider verification + admin
approval, AR/EN RTL/LTR, responsive.

**P1 — implemented, possibly thinner UI**
Queue management, facility manager dashboard (branches, departments, hours),
pharmacist inventory, lab tests/prices/orders/results, notifications, reviews +
favorites, emergency discovery, audit log.

**P2 — data model + structure, UI as time permits**
Admin role changes, e-mail delivery, rule-based recommendations beyond
"nearest / open / in-stock". (Prescription upload and real lab-result files were completed on Dec 5.)

## Key architecture decisions

1. **Facility is the central geo entity.** Hospitals, clinics, labs, pharmacies and
   their branches are all `Facility` rows with a `FacilityType`, an `OrganizationId`,
   and an optional `ParentFacilityId` (internal clinics/labs/pharmacies of a hospital).
   One spatial index, one search pipeline, one map.
2. **Doctor ↔ Facility via `DoctorFacilityAssignment`**, each with its own schedules,
   price and overrides (business rules 1–2).
3. **Availability is computed, not stored**: schedule ∩ facility hours ∩ parent
   restriction − overrides − booked slots, adjusted by doctor status.
4. **Inventory belongs to a branch facility** (`InventoryItem`), unique on
   (facilityId, medicineId). A reservation holds stock with one atomic SQL
   `UPDATE … WHERE quantity - reservedQuantity >= n` (no overselling under concurrency).
5. **Appointments conflict-safe**: per-doctor lock around "check slot → insert" plus a
   UNIQUE `slotKey` (doctor + start) that is cleared when an appointment is cancelled.
6. **Frontend service layer** (`src/services/endpoints/*`) exposes the same function
   signatures for mock and HTTP implementations; switched by `VITE_USE_MOCKS`.
7. **Demo data is fictional** and documented as such; stock and doctor status show `lastUpdated` timestamps.
8. **Private files**: uploads are validated by content, stored with random names outside any static folder and streamed only after a role + ownership check.

## Risks

- Scope vs. deadline → priority tiers above, honest PROGRESS.md.
- Hosting accounts (Vercel, Render, Neon) require the user's sign-in — steps are in `docs/DEPLOYMENT.md`.
- Free hosting sleeps and has a temporary disk (uploads lost on redeploy) — documented in README.
- Spatial search is Haversine in the API (fine for one governorate; PostGIS would be the next step for all of Egypt).
