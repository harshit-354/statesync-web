import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import { isOnline, setSimulatedOffline } from './connection.js';

let events;

beforeEach(() => {
  events = [];
  vi.stubGlobal('window', { dispatchEvent: (event) => events.push(event.type) });
  vi.stubGlobal('navigator', { onLine: true });
  vi.stubGlobal('localStorage', { getItem: () => null });
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  setSimulatedOffline(false);
  vi.unstubAllGlobals();
});

it('fires the same events as a real connection change', () => {
  setSimulatedOffline(true);
  expect(isOnline()).toBe(false);
  setSimulatedOffline(false);
  expect(isOnline()).toBe(true);

  expect(events).toEqual(['offline', 'online']);
});

it('stays offline when only the simulation ends', () => {
  setSimulatedOffline(true);
  navigator.onLine = false;
  setSimulatedOffline(false);

  expect(isOnline()).toBe(false);
  expect(events).toEqual(['offline', 'offline']);
});

it.each([
  ['simulated', () => setSimulatedOffline(true)],
  [
    'real',
    () => {
      navigator.onLine = false;
    },
  ],
])('fails every request the same way when %s offline', async (_case, goOffline) => {
  goOffline();

  await expect(api('/dashboards')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  expect(fetch).not.toHaveBeenCalled();
});
