# Requirements — HAKEEM

Condensed, traceable requirements. IDs are referenced from PROGRESS.md.

## Roles

| Role | Code | Registration |
|---|---|---|
| Patient | `Patient` | Public self-registration |
| Doctor | `Doctor` | Provider registration → verification required |
| Facility Manager | `FacilityManager` | Provider registration → verification required |
| Pharmacist | `Pharmacist` | Provider registration → verification required |
| Laboratory Manager | `LabManager` | Provider registration → verification required |
| System Administrator | `Admin` | Seeded only. **Never** via public registration |

A user may hold multiple roles. Unverified providers can edit drafts but cannot publish.

## Functional requirements

| ID | Module | Requirement | Tier |
|---|---|---|---|
| A1 | Auth | Register, login, logout, JWT with refresh | P0 |
| A2 | Auth | Password recovery (token by email; demo logs token) | P1 |
| A3 | Auth | Role-based dashboard redirect & route guards | P0 |
| A4 | Auth | Provider registration with role + document upload | P0 |
| B1 | Doctors | Profile, specialties, qualifications, experience, photo | P0 |
| B2 | Doctors | Multiple workplaces; per-assignment schedule & price | P0 |
| B3 | Doctors | Availability overrides (leave, extra hours) | P1 |
| B4 | Doctors | Status: Available / InConsultation / Busy / Offline | P0 |
| C1 | Facilities | Hospitals with branches, departments, emergency flag, hours | P0 |
| C2 | Facilities | Private clinics (independent, single/multi-doctor) | P0 |
| C3 | Facilities | Hospital outpatient clinics via ParentFacilityId | P0 |
| C4 | Facilities | Parent closure restricts children when `FollowsParentHours` | P1 |
| D1 | Labs | Test catalog + categories; per-branch price & turnaround | P0 |
| D2 | Labs | Home sample collection; orders; status; results | P1 |
| E1 | Pharmacy | Medicine catalog, categories, per-branch stock & price | P0 |
| E2 | Pharmacy | Medicine search → branches with stock, distance, price, last update | P0 |
| E3 | Pharmacy | Reviewed alternatives (verified flag + reviewer) | P1 |
| F1 | Geo | Leaflet/OSM map, markers, user location (with permission) | P0 |
| F2 | Geo | Radius search, distance, open-now, type filters, map/list sync | P0 |
| G1 | Appointments | Doctor → workplace → date → slot → confirm | P0 |
| G2 | Appointments | Cancel, reschedule, history; no double booking (server) | P0 |
| H1 | Queue | Check-in, waiting list, call next, complete, no-show, ETA | P1 |
| I1 | Reviews | Rate doctor/facility only after completed visit; moderation; report | P1 |
| I2 | Favorites | Save doctors/facilities | P1 |
| J1 | Prescriptions | Doctor-created with items; patient view; upload; status | P1 |
| K1 | Lab results | Upload by lab, secure download by patient/authorized doctor | P1 |
| L1 | Home services | Request, schedule, address, status, provider handling | P2 |
| M1 | Reservations | Reserve qty ≤ available; expiry; cancel; status | P0 |
| N1 | Notifications | In-app, categories, read/unread, history | P1 |
| O1 | Emergency | Nearby ER facilities, contact, hours, distance — no live capacity | P1 |
| P1 | Recommendations | Rule-based: nearest available doctor, nearest open lab, in-stock pharmacies | P2 |
| Q1 | Verification | Request + documents → Pending/Approved/Rejected + reason + history | P0 |
| R1 | Admin | Stats, users, roles, providers, facilities, specialties, reviews, audit logs | P0/P1 |

## Non-functional

- Bilingual AR (RTL) / EN (LTR) — full interface, persisted choice.
- Responsive: mobile → desktop.
- Security: hashed passwords (Identity), JWT, resource-level authorization, upload
  type/size limits, rate limiting on auth endpoints, audit log of admin actions, no
  secrets in frontend env.
- Demo data: fictional, Egyptian context (Tanta / Gharbia), EGP, `+20 1x xxxx xxxx`, labelled as demo.
