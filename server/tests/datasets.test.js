import request from 'supertest';
import app from '../src/app.js';
import { Dataset } from '../src/models/Dataset.js';
import { seedDatasets } from '../src/utils/seedDatasets.js';
import { loginAs } from './helpers/auth.js';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/db.js';

let ada;

beforeAll(startTestDB, 180_000);
beforeEach(async () => {
  await seedDatasets();
  ada = await loginAs('ada');
});
afterEach(clearTestDB);
afterAll(stopTestDB);

describe('seedDatasets', () => {
  it('can run again: it updates the datasets without duplicating them', async () => {
    await Dataset.updateOne({ key: 'sales' }, { name: 'Out of date' });

    await seedDatasets();

    expect(await Dataset.countDocuments()).toBe(3);
    expect((await Dataset.findOne({ key: 'sales' })).name).toBe('Sales');
  });

  it('gives every row a number for each field and a label', async () => {
    for (const dataset of await Dataset.find().lean()) {
      for (const row of dataset.rows) {
        expect(row[dataset.labelField]).toEqual(expect.any(String));
        for (const field of dataset.fields) {
          expect(row[field.key]).toEqual(expect.any(Number));
        }
      }
    }
  });
});

describe('GET /api/datasets', () => {
  it('lists the datasets without their rows', async () => {
    const res = await ada('get', '/datasets');

    expect(res.status).toBe(200);
    expect(res.body.datasets.map((dataset) => dataset.key)).toEqual([
      'sales',
      'signups',
      'support_tickets',
    ]);
    expect(res.body.datasets[0]).not.toHaveProperty('rows');
  });

  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/datasets')).status).toBe(401);
  });
});

describe('GET /api/datasets/:key', () => {
  it('returns one dataset with its rows', async () => {
    const res = await ada('get', '/datasets/sales');

    expect(res.status).toBe(200);
    expect(res.body.dataset.labelField).toBe('month');
    expect(res.body.dataset.rows).toHaveLength(12);
  });

  it('returns 404 for an unknown key and 400 for a malformed one', async () => {
    expect((await ada('get', '/datasets/weather')).status).toBe(404);
    expect((await ada('get', '/datasets/NOT-A-KEY')).status).toBe(400);
  });
});
