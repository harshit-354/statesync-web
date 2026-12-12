import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

// bcrypt ignores everything past 72 bytes, so reject longer passwords instead
// of silently using part of them. Bytes, not characters: an emoji is 4 bytes.
const newPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long (72 bytes at most)');

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, 'Name is required').max(80),
    email,
    password: newPassword,
  }),
});

// Login only checks that a password was sent. Whether it is right is the
// controller's job, and the rules for new passwords may change over time.
export const loginSchema = z.object({
  body: z.object({
    email,
    password: z.string().min(1, 'Password is required'),
  }),
});
