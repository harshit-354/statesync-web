import { jest } from '@jest/globals';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

// A tiny app with one route that fails with the given error.
function requestThatThrows(err) {
  const failing = express();
  failing.get('/', () => {
    throw err;
  });
  failing.use(errorHandler);
  return request(failing).get('/');
}

describe('errorHandler', () => {
  // It logs server errors. That is right, but here it would only be noise.
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it('hides the details of an unexpected error', async () => {
    const res = await requestThatThrows(new Error('secret detail'));
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.text).not.toContain('secret detail');
  });

  it('returns 503 when the database cannot be reached', async () => {
    const res = await requestThatThrows(
      new mongoose.mongo.MongoNetworkError('connect ECONNREFUSED 10.0.0.1'),
    );
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('DATABASE_UNAVAILABLE');
    expect(res.text).not.toContain('10.0.0.1');
  });

  it('returns 415, not 500, for a body in an unknown charset', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json; charset=foo')
      .send('{}');
    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});
