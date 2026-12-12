import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';

// Fail fast at startup instead of failing later on the first DB call.
// Tests connect to their own in-memory DB, so they don't need MONGO_URI.
if (nodeEnv !== 'test' && !process.env.MONGO_URI) {
  throw new Error('MONGO_URI is not set. Copy server/.env.example to server/.env and fill it in.');
}

export const config = Object.freeze({
  nodeEnv,
  // Not 5000: macOS AirPlay Receiver already listens there.
  port: Number(process.env.PORT) || 5050,
  mongoUri: process.env.MONGO_URI,
  // Required from Phase 2 (auth), when JWTs are signed.
  jwtSecret: process.env.JWT_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
});
