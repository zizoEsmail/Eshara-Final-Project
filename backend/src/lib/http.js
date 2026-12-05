/** Lets async route handlers throw — errors go to the central error handler (Express 4). */
export const handler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** { en, ar } helper for bilingual columns. */
export const loc = (row, field) => ({ en: row[`${field}En`], ar: row[`${field}Ar`] });
