/**
 * Shared error type for the service layer.
 * Data shapes (Facility, Doctor, Appointment, …) are documented in docs/API_DESIGN.md
 * and docs/DATABASE_DESIGN.md; mock data in services/mock/seed.js follows them exactly.
 */
/** Thrown by services; mirrors backend ProblemDetails. */
export class ApiError extends Error {
  status;
  code;
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
