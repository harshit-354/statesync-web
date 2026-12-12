import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

const { MongoNetworkError, MongoServerSelectionError } = mongoose.mongo;

// The one place errors become HTTP responses, so every error has the same
// shape: { error: { code, message, details? } }.
// Express knows this is an error handler because it takes 4 arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // express.json() throws these before any route runs.
  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON' } });
  }
  if (err.type === 'entity.too.large') {
    return res
      .status(413)
      .json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' } });
  }

  // Other requests express.json() refuses, such as an unknown charset. It marks
  // errors that are safe to show to the client with "expose".
  if (err.expose && err.status < 500) {
    return res.status(err.status).json({ error: { code: 'BAD_REQUEST', message: err.message } });
  }

  // The router throws this for a badly encoded id in the URL, such as "%E0%A4%A".
  if (err instanceof URIError) {
    return res
      .status(400)
      .json({ error: { code: 'INVALID_URL', message: 'The URL is not valid' } });
  }

  // Everything below is our problem: log the details, but never leak them to the client.
  console.error(err);

  // The database can't be reached. 503 means "try again later", unlike a bug.
  if (err instanceof MongoNetworkError || err instanceof MongoServerSelectionError) {
    return res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'The database is not available right now. Please try again in a moment.',
      },
    });
  }

  return res
    .status(500)
    .json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server' } });
}
