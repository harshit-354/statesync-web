import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/User.js';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/db.js';

const ada = { name: 'Ada', email: 'ada@example.com', password: 'correct-horse' };

const register = (body = ada) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);
const getMe = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

// The first run downloads a MongoDB binary, so allow far more than Jest's 5s.
beforeAll(startTestDB, 180_000);
afterEach(clearTestDB);
afterAll(stopTestDB);

describe('POST /api/auth/register', () => {
  it('creates the user and returns a token', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    // toEqual also proves no extra field, such as passwordHash, is returned.
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Ada',
      email: 'ada@example.com',
    });
  });

  it('stores a bcrypt hash, not the password', async () => {
    await register();

    const user = await User.findOne({ email: ada.email });
    expect(user.passwordHash).toMatch(/^\$2[aby]\$10\$/);
  });

  it('rejects an email that is already taken, whatever its letter case', async () => {
    await register();
    const res = await register({ ...ada, email: 'ADA@Example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
    expect(await User.countDocuments()).toBe(1);
  });

  it('creates only one account when two requests arrive together', async () => {
    const responses = await Promise.all([register(), register()]);

    expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await User.countDocuments()).toBe(1);
  });

  it('returns 400 with one detail per bad field', async () => {
    const res = await register({ name: '', email: 'nope', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((detail) => detail.path)).toEqual([
      'body.name',
      'body.email',
      'body.password',
    ]);
  });

  it('rejects a password over 72 bytes, even if it has fewer characters', async () => {
    const res = await register({ ...ada, password: '😀'.repeat(19) }); // 76 bytes

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('body.password');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => register());

  it('returns a token that works', async () => {
    const res = await login({ email: ada.email, password: ada.password });

    expect(res.status).toBe(200);
    expect((await getMe(res.body.token)).status).toBe(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: ada.email, password: 'wrong-password' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: ada.password });

    expect(wrongPassword.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('rejects an object sent in place of the password or email', async () => {
    const res = await login({ email: { $ne: null }, password: { $ne: null } });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { body } = await register();
    const res = await getMe(body.token);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: body.user });
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a token signed with another secret', async () => {
    const { body } = await register();
    const forged = jwt.sign({}, 'not-our-secret', { subject: body.user.id });

    expect((await getMe(forged)).status).toBe(401);
  });

  it('returns 401 for an expired token', async () => {
    const { body } = await register();
    const expired = jwt.sign({}, process.env.JWT_SECRET, { subject: body.user.id, expiresIn: -10 });

    expect((await getMe(expired)).status).toBe(401);
  });

  it('returns 401 when the account has been deleted', async () => {
    const { body } = await register();
    await User.deleteMany({});

    expect((await getMe(body.token)).status).toBe(401);
  });
});
