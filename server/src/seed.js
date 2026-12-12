import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import { seedDatasets } from './utils/seedDatasets.js';

// Run once with "npm run seed". It only writes to the datasets collection.
try {
  await connectDB(config.mongoUri);
  const count = await seedDatasets();
  console.log(`Seeded ${count} datasets`);
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  // An open connection would keep the script running forever.
  await mongoose.disconnect();
}
