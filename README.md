# HAKEEM | حكيم

Geospatial healthcare platform for Egypt — DEPI graduation project.
Patients find doctors, hospitals, clinics, labs and pharmacies on a map, book appointments, reserve medicines and order lab tests.
Providers manage their own data after an administrator verifies them. Arabic (RTL) and English (LTR), chosen automatically from the device.

> **Demo data:** every provider, person, phone number, price and stock level is fictional (Tanta / Gharbia).

## Stack
| Part | Technology |
|---|---|
| `frontend/` | React 18 · JavaScript (JSX) · Vite 5 · Tailwind 3 · React Router 6 · TanStack Query 5 · react-hook-form + zod · Leaflet / OpenStreetMap |
| `backend/` | Node.js 22 · Express 4 · Prisma 6 · JWT · zod · helmet · multer |
| Database | SQLite for development → PostgreSQL in production |
| Hosting | Vercel (frontend) · Render (API) · Neon or Render PostgreSQL |

## Run locally
Requirements: **Node.js 20+**.

```bash
# 1) API  → http://localhost:5080/api/v1/health
cd backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env — then set JWT_SECRET
npm run db:reset            # create SQLite DB + fictional demo data
npm run dev

# 2) Frontend → http://localhost:5173   (second terminal)
cd frontend
npm install
npm run dev
```
`frontend/.env`: `VITE_API_BASE_URL=/api/v1`, `VITE_USE_MOCKS=false` — the Vite dev server forwards `/api` to `http://localhost:5080`, so the browser talks to one origin (no CORS in development).
Set `VITE_USE_MOCKS=true` to run the frontend alone with in-browser demo data (no API).

## Demo accounts — password `Demo@1234`
| Role | Email |
|---|---|
| Patient | patient@hakeem.demo |
| Doctor | doctor@hakeem.demo |
| Facility manager | facility@hakeem.demo |
| Pharmacist | pharmacist@hakeem.demo |
| Laboratory manager | lab@hakeem.demo |
| Administrator | admin@hakeem.demo |
| Doctor — pending verification | nabil@hakeem.demo |
| Pharmacist — pending verification | reda@hakeem.demo |
| Extra patients (doctor's queue) | amira@ · hassan@ · mariam@hakeem.demo |

Public sign-up only ever creates a **Patient**. Providers register at `/register/provider` with documents and wait for admin approval.

## Tests
```bash
cd backend
npm test           # unit tests: slots, opening hours, double-booking lock
npm run test:api   # integration tests on a separate throw-away DB (prisma/test.db)
```
They cover authentication and roles, ownership of medical records, concurrent double booking, stock overselling, reservation expiry, private file access, file-type validation, suspended facilities, verification and bilingual data.

## Deploy
Step by step: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** (Neon → Render → Vercel, ~20 minutes).

## Documentation
| File | What |
|---|---|
| `docs/API_DESIGN.md` | Every endpoint with its access rule, error codes, business rules |
| `docs/DATABASE_DESIGN.md` | Prisma models and integrity constraints |
| `docs/FRONTEND_ROUTES.md` | Pages and dashboards per role |
| `docs/GAP_ANALYSIS.md` | Feature status per role, security checklist, what was tested |
| `docs/HAKEEM_TECHNICAL_HANDOFF.md` | Full technical handoff (decisions, conventions, JSON shapes) |
| `docs/REQUIREMENTS.md` | Original requirements |
| `PROGRESS.md` | Session-by-session log |

## Known limitations (honest list)
- **Password-reset e-mail** is not sent (no e-mail provider). In development the link is printed in the API console.
- **Uploaded files on Render's free plan** are stored on the instance disk and are lost when the service restarts or redeploys. For lasting storage add a Render persistent disk and set `UPLOAD_DIR`, or move uploads to object storage.
- **Free hosting sleeps:** the first request after ~15 min idle takes ~30–50 s on Render's free plan.
- No payments, SMS or real-time (WebSocket) updates; doctor status and stock refresh when pages reload.
- Admins can't change a user's role from the UI (roles come from sign-up / verification).
