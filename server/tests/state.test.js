import request from 'supertest';
import app from '../src/app.js';
import { loginAs } from './helpers/auth.js';
import { clearTestDB, startTestDB, stopTestDB } from './helpers/db.js';

const widget = { id: 'w1', type: 'bar', title: 'Revenue by month', field: 'revenue' };

const laptop = { deviceId: 'laptop-1', deviceLabel: 'Chrome on Windows' };
const tablet = { deviceId: 'tablet-1', deviceLabel: 'Safari on iPad' };

const state = {
  ...laptop,
  route: '/dashboards/some-id',
  workflowStep: 2,
  selectedWidgetId: 'w1',
  draft: { datasetKey: 'sales', widgets: [widget] },
  unsavedChangeCount: 2,
  scrollY: 120,
};

let ada;
let path;

async function createStatePath(user, name = 'Sales Q4') {
  const { body } = await user('post', '/dashboards', { name });
  return `/state/${body.dashboard.id}`;
}

beforeAll(startTestDB, 180_000);
beforeEach(async () => {
  ada = await loginAs('ada');
  path = await createStatePath(ada);
});
afterEach(clearTestDB);
afterAll(stopTestDB);

describe('PUT /api/state/:dashboardId', () => {
  it('creates version 1 on the first write', async () => {
    const res = await ada('put', path, { ...state, baseVersion: 0 });

    expect(res.status).toBe(201);
    expect(res.body.state).toEqual({
      ...state,
      dashboardId: path.split('/').pop(),
      version: 1,
      updatedAt: expect.any(String),
    });
    // Read it back, to prove it was stored and not just echoed.
    expect((await ada('get', path)).body).toEqual(res.body);
  });

  it('increments the version when baseVersion is current', async () => {
    await ada('put', path, { ...state, baseVersion: 0 });
    const res = await ada('put', path, { ...state, ...tablet, workflowStep: 3, baseVersion: 1 });

    expect(res.status).toBe(200);
    expect(res.body.state).toMatchObject({ ...tablet, workflowStep: 3, version: 2 });
  });

  it('rejects a stale baseVersion with 409 and the server state, changing nothing', async () => {
    await ada('put', path, { ...state, baseVersion: 0 });
    const winner = await ada('put', path, { ...state, ...tablet, workflowStep: 3, baseVersion: 1 });

    const res = await ada('put', path, { ...state, workflowStep: 1, baseVersion: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('STATE_CONFLICT');
    expect(res.body.error.details.state).toEqual(winner.body.state);
    expect((await ada('get', path)).body.state).toEqual(winner.body.state);
  });

  it('rejects baseVersion 0 when a state already exists', async () => {
    await ada('put', path, { ...state, baseVersion: 0 });
    const res = await ada('put', path, { ...state, ...tablet, baseVersion: 0 });

    expect(res.status).toBe(409);
    expect(res.body.error.details.state).toMatchObject({ ...laptop, version: 1 });
  });

  it('returns 404 when there is no state to update', async () => {
    const res = await ada('put', path, { ...state, baseVersion: 5 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('STATE_NOT_FOUND');
  });

  // Both rounds send every write from the same version at the same time.
  it('lets exactly one of several simultaneous writes win', async () => {
    const writeAtOnce = async (baseVersion) => {
      const writes = [1, 2, 3, 1, 2].map((workflowStep) =>
        ada('put', path, { ...state, workflowStep, baseVersion }),
      );
      return (await Promise.all(writes)).map((res) => res.status).sort();
    };

    expect(await writeAtOnce(0)).toEqual([201, 409, 409, 409, 409]);
    expect(await writeAtOnce(1)).toEqual([200, 409, 409, 409, 409]);
    expect((await ada('get', path)).body.state.version).toBe(2);
  });

  it('accepts a widget whose title is still blank', async () => {
    const draft = { datasetKey: 'sales', widgets: [{ ...widget, title: '' }] };
    const res = await ada('put', path, { ...state, draft, baseVersion: 0 });

    expect(res.status).toBe(201);
    expect(res.body.state.draft).toEqual(draft);
  });
});

describe('GET /api/state', () => {
  it('returns null when nothing is stored yet', async () => {
    for (const url of [path, '/state/latest']) {
      const res = await ada('get', url);
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ state: null });
    }
  });

  it('returns the most recently updated state across dashboards', async () => {
    const otherPath = await createStatePath(ada, 'Signups');
    await ada('put', path, { ...state, baseVersion: 0 });
    await ada('put', otherPath, { ...state, baseVersion: 0 });

    const latestId = async () => (await ada('get', '/state/latest')).body.state.dashboardId;
    expect(`/state/${await latestId()}`).toBe(otherPath);

    // Created first, but now updated last.
    await ada('put', path, { ...state, baseVersion: 1 });
    expect(`/state/${await latestId()}`).toBe(path);
  });

  it('includes the dashboard name in the latest state', async () => {
    const { body } = await ada('put', path, { ...state, baseVersion: 0 });

    expect((await ada('get', '/state/latest')).body.state).toEqual({
      ...body.state,
      dashboardName: 'Sales Q4',
    });
  });

  it('forgets the state of a deleted dashboard', async () => {
    await ada('put', path, { ...state, baseVersion: 0 });
    await ada('delete', path.replace('/state', '/dashboards'));

    expect((await ada('get', '/state/latest')).body.state).toBeNull();
    expect((await ada('put', path, { ...state, baseVersion: 1 })).status).toBe(404);
  });
});

describe('state access and validation', () => {
  it("hides another user's state and rejects writes to it", async () => {
    const { body } = await ada('put', path, { ...state, baseVersion: 0 });
    const bob = await loginAs('bob');

    expect((await bob('get', path)).body.state).toBeNull();
    expect((await bob('get', '/state/latest')).body.state).toBeNull();
    expect((await bob('put', path, { ...state, baseVersion: 1 })).status).toBe(404);
    expect((await bob('put', path, { ...state, baseVersion: 0 })).status).toBe(404);

    expect((await ada('get', path)).body).toEqual(body);
  });

  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/state/latest')).status).toBe(401);
    expect((await request(app).put(`/api${path}`).send(state)).status).toBe(401);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await ada('get', '/state/not-an-id');

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe('params.dashboardId');
  });

  it.each([
    ['a missing baseVersion', 'baseVersion', { baseVersion: undefined }],
    ['a negative baseVersion', 'baseVersion', { baseVersion: -1 }],
    ['a step that does not exist', 'workflowStep', { workflowStep: 4 }],
    ['a route to another site', 'route', { route: 'https://example.com' }],
    [
      'two widgets with the same id',
      'draft.widgets',
      { draft: { datasetKey: null, widgets: [widget, widget] } },
    ],
  ])('returns 400 for %s', async (_case, field, changes) => {
    const res = await ada('put', path, { ...state, baseVersion: 0, ...changes });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].path).toBe(`body.${field}`);
  });
});
