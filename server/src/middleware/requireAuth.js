import { AppError } from '../utils/AppError.js';
import { verifyToken } from '../utils/token.js';

// Put this before any route that needs a logged-in user.
// Handlers then read the user's id from req.userId, never from the request body.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Please log in'));
  }

  try {
    req.userId = verifyToken(token);
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Your session is invalid or has expired'));
  }

  next();
}
