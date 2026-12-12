// Runs before each test file, so it is set before src/config/env.js reads it.
// Also keeps tests independent of whatever is in a developer's .env.
process.env.JWT_SECRET = 'test-only-secret-not-used-anywhere-else';
