import { describe, expect, it } from 'vitest';
import { isBlank, validateLogin, validateRegister } from './validation.js';

const valid = { name: 'Ada', email: 'ada@example.com', password: 'correct horse' };

describe('isBlank', () => {
  it('treats only spaces as blank', () => {
    expect(isBlank('   ')).toBe(true);
    expect(isBlank(' a ')).toBe(false);
  });
});

describe('validateLogin', () => {
  it('accepts a filled-in form', () => {
    expect(validateLogin(valid)).toEqual({});
  });

  it('reports every wrong field at once', () => {
    expect(Object.keys(validateLogin({ email: 'ada@', password: '' }))).toEqual([
      'email',
      'password',
    ]);
  });

  it('leaves the length of an existing password to the server', () => {
    expect(validateLogin({ ...valid, password: 'short' })).toEqual({});
  });
});

describe('validateRegister', () => {
  it('accepts a valid form, also with spaces around the email', () => {
    expect(validateRegister({ ...valid, email: ' ada@example.com ' })).toEqual({});
  });

  it('rejects a name of only spaces', () => {
    expect(validateRegister({ ...valid, name: '  ' })).toEqual({ name: 'Name is required' });
  });

  it('accepts passwords from 8 characters up to 72 bytes', () => {
    const passwordError = (password) => validateRegister({ ...valid, password }).password;
    expect(passwordError('a'.repeat(7))).toMatch('at least 8');
    expect(passwordError('a'.repeat(8))).toBeUndefined();
    expect(passwordError('a'.repeat(72))).toBeUndefined();
    expect(passwordError('a'.repeat(73))).toMatch('too long');
    // 19 characters, but 76 bytes.
    expect(passwordError('😀'.repeat(19))).toMatch('too long');
  });
});
