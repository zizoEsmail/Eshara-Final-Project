import { ApiError } from '@/types';

const CODES = {
  SCHEDULE_OVERLAP: 'errors.overlap',
  DUPLICATE: 'errors.duplicate',
  NOT_EQUIVALENT: 'errors.notEquivalent',
  HAS_BOOKINGS: 'errors.hasBookings',
  INVALID: 'errors.invalid',
  VALIDATION: 'errors.invalid',
  FORBIDDEN: 'errors.forbiddenAction',
  NOT_ELIGIBLE: 'errors.notEligible',
  ALREADY_REVIEWED: 'errors.alreadyReviewed',
  NOT_OFFERED: 'errors.invalid',
  NO_HOME_COLLECTION: 'errors.noHomeCollection',
  INVALID_TOKEN: 'errors.invalidToken',
  ACCOUNT_DISABLED: 'auth.disabled',
  WRONG_PASSWORD: 'account.wrongCurrent',
  STALE_STATE: 'errors.stale',
};

/** Translate a service error into a user-facing message. */
export function apiErrorText(t, e) {
  if (e instanceof ApiError && CODES[e.code]) return t(CODES[e.code]);
  // while developing, show the server's message so problems are easy to spot
  if (import.meta.env.DEV && e?.message) return `${t('errors.generic')} (${e.code ?? ''} ${e.message})`;
  return t('errors.generic');
}
