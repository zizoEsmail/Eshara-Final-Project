import { prisma } from '../lib/prisma.js';
import { ApiError } from '../lib/errors.js';
import { verifyAccessToken } from '../lib/jwt.js';

/**
 * Requires a valid Bearer token. The user is re-read from the database on every request,
 * so a disabled account or a changed role takes effect immediately.
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw ApiError.unauthorized();
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw ApiError.unauthorized('Session expired, please sign in again');
    }
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { roles: true, organizations: true },
    });
    if (!user) throw ApiError.unauthorized();
    if (!user.isActive) throw new ApiError(403, 'ACCOUNT_DISABLED', 'Account disabled');
    req.user = {
      ...user,
      roles: user.roles.map((r) => r.role),
      organizationIds: user.organizations.map((o) => o.organizationId),
    };
    next();
  } catch (e) {
    next(e);
  }
}

/** Allows the request only if the signed-in user has one of the given roles. */
export const requireRole =
  (...roles) =>
  (req, res, next) =>
    req.user?.roles.some((r) => roles.includes(r)) ? next() : next(ApiError.forbidden());

/** Providers must be approved by an admin before using their dashboard actions. */
export function requireApproved(req, res, next) {
  if (req.user.roles.includes('Admin') || req.user.roles.includes('Patient')) return next();
  if (req.user.verificationStatus !== 'Approved') return next(new ApiError(403, 'NOT_VERIFIED', 'Your account is awaiting verification'));
  next();
}
