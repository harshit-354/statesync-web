import { AppError } from '../utils/AppError.js';

// Reached only when no route matched.
export function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}
