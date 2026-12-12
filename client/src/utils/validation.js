// Checks a form before it is sent, so mistakes show up at once and next to the
// right field. Each function returns { fieldName: message }, empty if all is well.
// The server checks everything again: these rules are for convenience only.

// Deliberately loose: something@something.something. The server is stricter.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_BYTES = 72; // bcrypt's limit, the same as on the server.

export const isBlank = (value) => value.trim() === '';

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password === '') errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ name, email, password }) {
  const errors = {};
  if (isBlank(name)) errors.name = 'Name is required';
  if (!EMAIL.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    errors.password = 'Password is too long (72 bytes at most)';
  }
  return errors;
}
