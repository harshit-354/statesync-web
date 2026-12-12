import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  // Stored lowercase so A@x.com and a@x.com can't become two accounts.
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: { type: String, required: true, trim: true },
});

export const User = mongoose.model('User', userSchema);
