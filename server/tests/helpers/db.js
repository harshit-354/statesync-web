import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongo;

// A real MongoDB that lives in memory, so tests exercise real queries and
// indexes without touching anyone's actual database.
export async function startTestDB() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // Wait for the indexes. Otherwise a test could insert a duplicate email
  // before the unique index exists.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}

// Delete documents rather than dropping collections, which would drop the indexes too.
export async function clearTestDB() {
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
}

export async function stopTestDB() {
  await mongoose.disconnect();
  // Undefined if create() failed; don't hide that error behind another one.
  await mongo?.stop();
}
