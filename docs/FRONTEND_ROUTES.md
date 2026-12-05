# Frontend Routes — HAKEEM

Guard legend: **P** public · **G** guest-only · **R(x)** requires role x.

## Public (`PublicLayout`)
| Path | Page | Guard |
|---|---|---|
| `/` | Landing | P |
| `/about` | About Hakeem | P |
| `/services` | Healthcare Services | P |
| `/contact` | Contact us (form) | P |
| `/doctors` | Doctor Discovery (list + map) | P |
| `/doctors/:id` | Doctor Details + booking widget | P |
| `/hospitals` | Hospital Discovery | P |
| `/hospitals/:id` | Hospital Details (departments, internal facilities) | P |
| `/clinics` | Clinic Discovery | P |
| `/clinics/:id` | Clinic Details (shared FacilityDetails) | P |
| `/labs` | Laboratory Discovery | P |
| `/labs/:id` | Laboratory Details (tests & prices) | P |
| `/pharmacies` | Pharmacy Discovery | P |
| `/pharmacies/:id` | Pharmacy Details | P |
| `/medicines` | Medicine Search → availability by branch | P |
| `/emergency` | Emergency Discovery | P |
| `/login` | Login | G |
| `/register` | Patient Register | G |
| `/register/provider` | Provider Registration | G |
| `/book/:doctorId` | Booking flow | R(Patient) |

## Dashboards (`DashboardLayout`, sidebar per role)
| Prefix | Role | Pages |
|---|---|---|
| `/patient` | Patient | overview, appointments (rate completed visits), reservations, prescriptions, lab-results, home-services, favorites, notifications, profile |
| `/doctor` | Doctor | overview (live status), appointments (check-in → start → complete / no-show), queue (call next, ETA), schedule (weekly hours per workplace, fee, slot length, day-off/extra-hours exceptions), prescriptions, profile + reviews |
| `/facility` | FacilityManager | overview (verification, facilities), info (details + departments), hours, doctors (assign/remove), appointments |
| `/pharmacy` | Pharmacist | overview (to prepare, low stock), inventory (per branch qty/price), reservations (ready → collected / cancel), alternatives (reviewed, same ingredient+strength) |
| `/lab` | LabManager | overview, orders (collect → process → upload result), home-requests, tests (offered/price/turnaround/home per branch) |
| `/admin` | Admin | overview, verifications (approve / reject with reason), users (enable/disable), facilities (suspend), specialties, reviews (hide/publish, reported), audit-logs |

Auth extras: `/forgot-password`, `/reset-password?token=…` (guest only). Patients can request lab tests (and home collection) from any lab's details page.

Shared in every dashboard: `/{prefix}/notifications`.

Unauthenticated access → redirect `/login?next=…`. Wrong role → `/403`. Unknown → `/404`.
After login, users land on the dashboard of their primary role; multi-role users get a role switcher.
