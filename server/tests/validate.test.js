import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { validate } from '../src/middleware/validate.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

// A tiny app with one validated route, so we test the middleware on its own
// and don't depend on any real route existing yet.
function buildTestApp() {
  const app = express();
  app.use(express.json());
  app.post(
    '/things',
    validate(z.object({ body: z.object({ name: z.string().trim().min(1) }) })),
    (req, res) => res.status(201).json({ name: req.body.name }),
  );
  app.use(errorHandler);
  return app;
}

describe('validate middleware', () => {
  const app = buildTestApp();

  it('passes the parsed body to the handler', async () => {
    const res = await request(app).post('/things').send({ name: '  Sales  ' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Sales'); // trimmed by the schema
  });

  it('returns 400 VALIDATION_ERROR with details for a bad body', async () => {
    const res = await request(app).post('/things').send({ name: 123 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      expect.objectContaining({ path: 'body.name' }),
    ]);
  });

  it('returns 400 INVALID_JSON for malformed JSON', async () => {
    const res = await request(app)
      .post('/things')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});
