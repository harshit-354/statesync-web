import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/token.js';

// Each extra round doubles the work. 10 keeps login fast but makes guessing
// passwords from a stolen database slow.
const BCRYPT_ROUNDS = 10;
const MONGO_DUPLICATE_KEY = 11000;

// List the fields to send, so passwordHash can never slip into a response.
function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    // Let the unique index decide. Checking for the email first would leave a
    // gap in which two simultaneous requests could both find it free.
    if (err.code === MONGO_DUPLICATE_KEY) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
    }
    throw err;
  }

  res.status(201).json({ token: signToken(user.id), user: toPublicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  // Same answer for both cases, so the message doesn't reveal which was wrong.
  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  }

  res.json({ token: signToken(user.id), user: toPublicUser(user) });
}

export async function getMe(req, res) {
  const user = await User.findById(req.userId);

  // The token can outlive the account it was issued for.
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'This account no longer exists');
  }

  res.json({ user: toPublicUser(user) });
}
