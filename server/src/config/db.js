import mongoose from 'mongoose';

export async function connectDB(uri) {
  await mongoose.connect(uri);
  // Mongoose builds indexes in the background and hides failures. Registration
  // relies on the unique email index, so wait for it and fail loudly.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}
