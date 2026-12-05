/**
 * Errors are returned as RFC 7807 ProblemDetails — the shape the frontend already expects:
 * { type, title, status, code, errors? }
 */
export class ApiError extends Error {
  constructor(status, code, title, errors) {
    super(title);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
  static badRequest(title = 'Invalid request', errors) {
    return new ApiError(400, 'VALIDATION_ERROR', title, errors);
  }
  static unauthorized(title = 'Authentication required') {
    return new ApiError(401, 'UNAUTHORIZED', title);
  }
  static forbidden(title = 'You do not have access to this resource') {
    return new ApiError(403, 'FORBIDDEN', title);
  }
  static notFound(title = 'Not found') {
    return new ApiError(404, 'NOT_FOUND', title);
  }
  static conflict(code, title) {
    return new ApiError(409, code, title);
  }
}
