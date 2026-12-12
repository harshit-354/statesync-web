import request from 'supertest';
import app from '../src/app.js';
import { seedDatasets } from '../src/utils/seedDatasets.js';
import { loginAs } from './helpers/auth.js';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/db.js';

const widget = { id: 'w1', type: 'bar', title: 'Revenue by month', field: 'revenue' };

let ada;

async function createDashboard(user, name = 'Sales Q4') {
  const res = await user('post', '/dashboards', { name });
  return res.body.dashboard;
}

beforeAll(startTestDB, 180_000);
beforeEach(async () => {
  await seedDatasets();
  ada = await loginAs('ada');
});
afterEach(clearTestDB);
afterAll(stopTestDB);

describe('dashboard CRUD', () => {
  it('creates an empty draft', async () => {
    const res = await ada('post', '/dashboards', { name: '  Sales Q4  ' });

    expect(res.status).toBe(201);
    expect(res.body.dashboard).toEqual({
      id: expect.any(String),
      name: 'Sales Q4',
      datasetKey: null,
      widgets: [],
      status: 'draft',
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('lists the most recently updated first', async () => {
    const first = await createDashboard(ada, 'First');
    await createDashboard(ada, 'Second');
    await ada('patch', `/dashboards/${first.id}`, { name: 'First, renamed' });

    const res = await ada('get', '/dashboards');

    expect(res.body.dashboards.map((dashboard) => dashboard.name)).toEqual([
      'First, renamed',
      'Second',
    ]);
  });

  it('saves the dataset and widgets, then publishes', async () => {
    const { id } = await createDashboard(ada);

    const saved = await ada('patch', `/dashboards/${id}`, {
      datasetKey: 'sales',
      widgets: [widget],
    });
    expect(saved.status).toBe(200);
    expect(saved.body.dashboard.status).toBe('draft');

    await ada('patch', `/dashboards/${id}`, { status: 'published' });

    // Read it back, to prove it was stored and not just echoed.
    const { body } = await ada('get', `/dashboards/${id}`);
    expect(body.dashboard).toMatchObject({
      datasetKey: 'sales',
      widgets: [widget],
      status: 'published',
    });
  });

  it('keeps the widgets when only the name changes', async () => {
    const { id } = await createDashboard(ada);
    await ada('patch', `/dashboards/${id}`, { widgets: [widget] });

    const res = await ada('patch', `/dashboards/${id}`, { name: 'Renamed' });

    expect(res.body.dashboard).toMatchObject({ name: 'Renamed', widgets: [widget] });
  });

  it('deletes', async () => {
    const { id } = await createDashboard(ada);

    expect((await ada('delete', `/dashboards/${id}`)).status).toBe(204);
    expect((await ada('get', `/dashboards/${id}`)).status).toBe(404);
    expect((await ada('delete', `/dashboards/${id}`)).status).toBe(404);
  });
});

describe('dashboard ownership', () => {
  it("hides another user's dashboard and leaves it unchanged", async () => {
    const dashboard = await createDashboard(ada);
    const bob = await loginAs('bob');
    const path = `/dashboards/${dashboard.id}`;

    expect((await bob('get', '/dashboards')).body.dashboards).toEqual([]);
    expect((await bob('get', path)).status).toBe(404);
    expect((await bob('patch', path, { name: 'Stolen' })).status).toBe(404);
    expect((await bob('delete', path)).status).toBe(404);

    expect((await ada('get', path)).body.dashboard).toEqual(dashboard);
  });

  it('ignores an owner sent in the body', async () => {
    const bob = await loginAs('bob');
    const bobId = (await bob('get', '/auth/me')).body.user.id;

    const { body } = await ada('post', '/dashboards', { name: 'Mine', owner: bobId });
    await ada('patch', `/dashboards/${body.dashboard.id}`, { name: 'Still mine', owner: bobId });

    expect((await bob('get', '/dashboards')).body.dashboards).toEqual([]);
    expect((await ada('get', '/dashboards')).body.dashboards).toHaveLength(1);
  });

  it('returns 401 without a token', async () => {
    const { id } = await createDashboard(ada);

    expect((await request(app).get('/api/dashboards')).status).toBe(401);
    expect((await request(app).delete(`/api/dashboards/${id}`)).status).toBe(401);
  });
});

describe('dashboard validation', () => {
  it('returns 400 for a malformed id', async () => {
    for (const method of ['get', 'patch', 'delete']) {
      const res = await ada(method, '/dashboards/not-an-id', { name: 'Valid name' });
      expect(res.status).toBe(400);
      expect(res.body.error.details[0].path).toBe('params.id');
    }
  });

  it('returns 400 for an id that is not valid URL encoding', async () => {
    const res = await ada('get', '/dashboards/%E0%A4%A');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_URL');
  });

  it('returns 400 for an empty name', async () => {
    const res = await ada('post', '/dashboards', { name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('body.name');
  });

  it.each([
    ['nothing to update', {}],
    ['an unknown widget type', { widgets: [{ ...widget, type: 'pie' }] }],
    ['two widgets with the same id', { widgets: [widget, widget] }],
    ['an unknown status', { status: 'archived' }],
  ])('returns 400 for %s', async (_case, body) => {
    const { id } = await createDashboard(ada);
    const res = await ada('patch', `/dashboards/${id}`, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 for a dataset that does not exist', async () => {
    const { id } = await createDashboard(ada);
    const res = await ada('patch', `/dashboards/${id}`, { datasetKey: 'weather' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('UNKNOWN_DATASET');
  });
});
