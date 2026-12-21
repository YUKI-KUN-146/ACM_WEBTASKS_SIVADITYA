export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Lets async route handlers throw without try/catch in every route.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }
  // PostgreSQL errors
  if (err.code === '23505') return res.status(409).json({ error: 'That record already exists.' });
  if (err.code === '23503') {
    return res.status(409).json({ error: 'This record is still referenced by other data.' });
  }
  if (err.code === '22P02' || err.code === '22007' || err.code === '22003') {
    return res.status(400).json({ error: 'One of the values has an invalid format.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
}
