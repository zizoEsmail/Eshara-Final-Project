import { ZodError } from 'zod';
import { ApiError } from '../lib/errors.js';
import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ type: 'about:blank', title: 'Route not found', status: 404, code: 'NOT_FOUND' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const errors = {};
    for (const i of err.issues) (errors[i.path.join('.') || '_'] ??= []).push(i.message);
    return res.status(400).json({ type: 'about:blank', title: 'Invalid request', status: 400, code: 'VALIDATION_ERROR', errors });
  }
  if (err instanceof ApiError) {
    return res.status(err.status).json({ type: 'about:blank', title: err.message, status: err.status, code: err.code, errors: err.errors });
  }
  if (err?.name === 'MulterError') {
    const title = err.code === 'LIMIT_FILE_SIZE' ? 'Each file must be 5 MB or less' : 'Invalid upload';
    return res.status(400).json({ type: 'about:blank', title, status: 400, code: 'INVALID_UPLOAD' });
  }
  // database write conflicts under heavy concurrency (e.g. two reservations of the last unit)
  if (err?.code === 'P2034' || err?.code === 'P2028') {
    return res.status(409).json({ type: 'about:blank', title: 'Busy — please try again', status: 409, code: 'TRY_AGAIN' });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ type: 'about:blank', title: 'Malformed JSON', status: 400, code: 'BAD_JSON' });
  }
  console.error(err);
  // never leak stack traces or internals in production
  return res.status(500).json({
    type: 'about:blank',
    title: env.isProd ? 'Something went wrong' : String(err?.message ?? err),
    status: 500,
    code: 'SERVER_ERROR',
  });
}
