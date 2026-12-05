# Database Design — HAKEEM

**Prisma 6** schema: `backend/prisma/schema.prisma` (single source of truth).
- **Development:** SQLite file (`backend/prisma/dev.db`) — no install needed.
- **Production:** PostgreSQL (Neon / Render). `npm run pg:schema` generates `prisma/postgres/schema.prisma` from the same file with `provider = "postgresql"`, so the two never drift.
- Ids: `Int` autoincrement, except `User.id` (string, e.g. `u-patient` / cuid). Times stored UTC; schedule strings `HH:mm` are Cairo local time.
- Bilingual text is stored as `xxxEn` / `xxxAr` columns and returned as `{ en, ar }`.
- Uploaded files are **not** in the database — only their random stored name (`resultFileKey`, `PatientDocument.fileKey`, `VerificationRequest.documents`).

## Central ideas
1. **Facility is the one geo entity.** Hospitals, clinics, outpatient clinics, labs and pharmacies (and their branches) are `Facility` rows with `type`, `organizationId`, optional `parentFacilityId` (a hospital's internal lab/pharmacy), `lat`/`lng`. One search pipeline, one map; distance = Haversine.
2. **Doctor ↔ Facility = `Assignment`** with its own fee, slot length, weekly `Schedule`s and dated `ScheduleOverride`s. Availability is **computed**, never stored.
3. **Inventory belongs to a branch** (`InventoryItem`, unique `facilityId+medicineId`), with `quantity` and `reservedQuantity`.
4. **Providers belong to an `Organization`** (via `OrganizationMember`); every manage action checks the facility's organisation.

## Integrity rules in the schema
| Rule | Constraint |
|---|---|
| One active booking per doctor & time | `Appointment.slotKey` UNIQUE (null when cancelled / no-show) |
| One stock row per medicine per branch | `InventoryItem @@unique([facilityId, medicineId])` |
| One doctor per facility assignment | `Assignment @@unique([doctorId, facilityId])` |
| One review / prescription per visit | `Review.appointmentId` UNIQUE, `Prescription.appointmentId` UNIQUE |
| One override per workplace per day | `ScheduleOverride @@unique([assignmentId, date])` |
| Password reset tokens stored hashed | `PasswordResetToken.tokenHash` UNIQUE (SHA-256) |

## Models (35)
| Model | Fields | Constraints / indexes |
|---|---|---|
| **User** | `id` (PK), `email` (unique), `passwordHash`, `fullNameEn`, `fullNameAr`, `phone` (optional), `preferredLanguage`, `isActive`, `verificationStatus` (optional), `doctorId` (unique, optional), `createdAt`, `updatedAt` | — |
| **UserRole** | `userId`, `role` | @@id([userId, role]) |
| **PasswordResetToken** | `id` (PK), `userId`, `tokenHash` (unique), `expiresAt`, `usedAt` (optional), `createdAt` | — |
| **VerificationRequest** | `id` (PK), `userId`, `role`, `organizationNameEn`, `organizationNameAr`, `licenseNumber`, `documents`, `status`, `rejectionReason` (optional), `reviewedById` (optional), `reviewedAt` (optional), `createdAt` | — |
| **AuditLog** | `id` (PK), `userId` (optional), `action`, `entity`, `createdAt` | — |
| **Organization** | `id` (PK), `nameEn`, `nameAr`, `createdAt` | — |
| **OrganizationMember** | `userId`, `organizationId` | @@id([userId, organizationId]) |
| **Specialty** | `id` (PK), `nameEn`, `nameAr`, `icon` | — |
| **Facility** | `id` (PK), `organizationId` (optional), `parentFacilityId` (optional), `type`, `nameEn`, `nameAr`, `addressEn`, `addressAr`, `cityEn`, `cityAr`, `phone` (optional), `lat`, `lng`, `is24Hours`, `followsParentHours`, `hasEmergency`, `emergencyPhone` (optional), `homeCollection`, `descriptionEn` (optional), `descriptionAr` (optional), `rating`, `reviewCount`, `verified`, `status`, `createdAt`, `updatedAt` | @@index([type]); @@index([lat, lng]) |
| **FacilityHour** | `id` (PK), `facilityId`, `dayOfWeek`, `open`, `close`, `isClosed` | @@unique([facilityId, dayOfWeek]) |
| **Department** | `id` (PK), `facilityId`, `nameEn`, `nameAr`, `specialtyId` (optional) | — |
| **Doctor** | `id` (PK), `nameEn`, `nameAr`, `titleEn`, `titleAr`, `gender`, `bioEn` (optional), `bioAr` (optional), `yearsOfExperience`, `status`, `statusUpdatedAt`, `rating`, `reviewCount`, `verified`, `createdAt` | — |
| **DoctorSpecialty** | `doctorId`, `specialtyId` | @@id([doctorId, specialtyId]) |
| **Qualification** | `id` (PK), `doctorId`, `titleEn`, `titleAr`, `institutionEn`, `institutionAr`, `year` | — |
| **Assignment** | `id` (PK), `doctorId`, `facilityId`, `departmentId` (optional), `consultationFee`, `slotMinutes`, `isActive` | @@unique([doctorId, facilityId]) |
| **Schedule** | `id` (PK), `assignmentId`, `dayOfWeek`, `start`, `end` | — |
| **ScheduleOverride** | `id` (PK), `assignmentId`, `date`, `isUnavailable`, `start` (optional), `end` (optional), `note` (optional) | @@unique([assignmentId, date]) |
| **Appointment** | `id` (PK), `assignmentId`, `doctorId`, `facilityId`, `patientId`, `start`, `end`, `status`, `fee`, `cancelReason` (optional), `slotKey` (unique, optional), `createdAt`, `updatedAt` | @@index([doctorId, start]); @@index([patientId]) |
| **Review** | `id` (PK), `doctorId` (optional), `facilityId` (optional), `patientId` (optional), `appointmentId` (unique, optional), `patientNameEn`, `patientNameAr`, `rating`, `comment`, `status`, `reported`, `createdAt` | — |
| **Favorite** | `id` (PK), `userId`, `doctorId` (optional), `facilityId` (optional), `createdAt` | @@unique([userId, doctorId, facilityId]) |
| **Notification** | `id` (PK), `userId`, `category`, `titleEn`, `titleAr`, `bodyEn`, `bodyAr`, `link` (optional), `isRead`, `createdAt` | @@index([userId, isRead]) |
| **ContactMessage** | `id` (PK), `name`, `email`, `topic`, `message`, `createdAt` | — |
| **MedicineCategory** | `id` (PK), `nameEn`, `nameAr` | — |
| **Medicine** | `id` (PK), `categoryId` (optional), `nameEn`, `nameAr`, `genericName`, `strength`, `dosageFormEn`, `dosageFormAr`, `manufacturer`, `requiresPrescription` | — |
| **MedicineAlternative** | `medicineId`, `alternativeId`, `verified` | @@id([medicineId, alternativeId]) |
| **InventoryItem** | `id` (PK), `facilityId`, `medicineId`, `quantity`, `reservedQuantity`, `price`, `updatedAt` | @@unique([facilityId, medicineId]) |
| **Reservation** | `id` (PK), `inventoryId`, `medicineId`, `facilityId`, `patientId`, `quantity`, `unitPrice`, `status`, `expiresAt`, `createdAt`, `updatedAt` | — |
| **Prescription** | `id` (PK), `appointmentId` (unique, optional), `doctorId`, `patientId`, `status`, `notesEn` (optional), `notesAr` (optional), `issuedAt` | — |
| **PrescriptionItem** | `id` (PK), `prescriptionId`, `medicineId`, `dosage`, `frequencyEn`, `frequencyAr`, `durationDays` | — |
| **LabTestCategory** | `id` (PK), `nameEn`, `nameAr` | — |
| **LabTest** | `id` (PK), `categoryId` (optional), `code` (unique), `nameEn`, `nameAr`, `preparationEn` (optional), `preparationAr` (optional) | — |
| **FacilityLabTest** | `facilityId`, `testId`, `price`, `turnaroundHours`, `homeCollection` | @@id([facilityId, testId]) |
| **LabOrder** | `id` (PK), `facilityId`, `patientId`, `status`, `isHomeCollection`, `address` (optional), `scheduledAt` (optional), `resultFileName` (optional), `resultFileKey` (optional), `resultSummaryEn` (optional), `resultSummaryAr` (optional), `resultReleasedAt` (optional), `createdAt`, `updatedAt` | — |
| **LabOrderItem** | `id` (PK), `orderId`, `testId`, `price` | — |
| **PatientDocument** | `id` (PK), `patientId`, `kind`, `fileKey`, `fileName`, `note` (optional), `createdAt` | @@index([patientId]) |

## Demo data
`npm run db:seed` loads fictional Gharbia data: 43 facilities, 26 doctors, 15 specialties, 20 medicines, 219 stock rows, lab tests, reviews, 11 users (password `Demo@1234`). On PostgreSQL the seed also moves the id sequences past the fixed demo ids.
