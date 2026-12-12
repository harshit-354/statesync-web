import app from './app.js';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';

// Connect first, then listen, so the server never accepts requests it
// can't serve. If the DB is unreachable, exit so the problem is obvious.
try {
  await connectDB(config.mongoUri);
  app.listen(config.port, (err) => {
    // Express 5 also calls this when listening fails, such as on a port in use.
    if (err) {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    }
    console.log(`API listening on http://localhost:${config.port}`);
  });
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
