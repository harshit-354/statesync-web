import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';

const replyWith = (body, status) => fetch.mockResolvedValue(new Response(body, { status }));

beforeEach(() => {
  // These tests run in Node, which has no browser storage.
  vi.stubGlobal('localStorage', { getItem: () => null });
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('api', () => {
  it('returns the data of a successful reply', async () => {
    replyWith('{"dashboards":[]}', 200);
    await expect(api('/dashboards')).resolves.toEqual({ dashboards: [] });
  });

  it('calls the API at VITE_API_URL', async () => {
    // Read once when the file loads, so load it again with the variable set.
    vi.stubEnv('VITE_API_URL', 'https://api.example.com');
    vi.resetModules();
    const { api: productionApi } = await import('./api.js');
    replyWith('{}', 200);

    await productionApi('/dashboards');
    expect(fetch).toHaveBeenCalledWith('https://api.example.com/api/dashboards', expect.anything());
  });

  it('returns null for 204 No Content', async () => {
    replyWith(null, 204);
    await expect(api('/dashboards/1', { method: 'DELETE' })).resolves.toBeNull();
  });

  it("shows the server's own message, also for a 500", async () => {
    const error = { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server' };
    replyWith(JSON.stringify({ error }), 500);
    await expect(api('/dashboards')).rejects.toMatchObject({ status: 500, ...error });
  });

  it('explains an empty 500, which the Vite proxy sends when the API is down', async () => {
    replyWith('', 500);
    await expect(api('/dashboards')).rejects.toMatchObject({
      status: 500,
      message: 'The server is not responding. Please try again in a moment.',
    });
  });

  it('rejects a success that is not JSON', async () => {
    replyWith('<!doctype html>', 200);
    await expect(api('/dashboards')).rejects.toMatchObject({ code: 'BAD_RESPONSE' });
  });

  it('reports a request that got no reply', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(api('/dashboards')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});
