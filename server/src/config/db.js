import mongoose from 'mongoose';

export async function connectDB(uri) {
  // If the database goes down, look for it for 5 seconds before giving up. The
  // default is 30, which leaves the user looking at "Loading…".
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  // Mongoose builds indexes in the background and hides failures. Registration
  // relies on the unique email index, so wait for it and fail loudly.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}
