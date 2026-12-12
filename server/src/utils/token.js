import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

const ALGORITHM = 'HS256';

// A JWT is signed, not encrypted: anyone holding it can read it.
// So it carries only the user id ("sub" is the standard claim for that).
export function signToken(userId) {
  return jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    algorithm: ALGORITHM,
    expiresIn: '7d',
  });
}

// Returns the user id, or throws if the token is invalid or expired.
// Naming the algorithm stops the token's own header from choosing it.
export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: [ALGORITHM] }).sub;
}
