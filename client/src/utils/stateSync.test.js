import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import { getDeviceId } from './device.js';
import { readLocalState, writeLocalState } from './localState.js';
import { createStateSync, SYNC_DELAY_MS } from './stateSync.js';

vi.mock('../api.js', () => ({ api: vi.fn() }));

const opened = { workflowStep: 1, scrollY: 0 };

let onStatus;

const openPage = (options) =>
  createStateSync({
    userId: 'u1',
    dashboardId: 'd1',
    state: opened,
    baseVersion: 0,
    pending: false,
    onStatus,
    ...options,
  });

const local = () => readLocalState('u1', 'd1');
const wait = (ms = SYNC_DELAY_MS) => vi.advanceTimersByTimeAsync(ms);
const sentBody = (call) => api.mock.calls[call][1].body;
const stored = (version) => ({ state: { version } });
const conflictWith = (deviceId, version) =>
  Object.assign(new Error('Conflict'), {
    status: 409,
    code: 'STATE_CONFLICT',
    details: { state: { deviceId, version } },
  });

// A reply that arrives when the test says so.
function holdReply() {
  let reply;
  api.mockReturnValueOnce(new Promise((resolve) => { reply = resolve; }));
  return (version) => reply(stored(version));
}

beforeEach(() => {
  vi.useFakeTimers();
  // These tests run in Node, which has no browser storage.
  const items = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
  });
  vi.stubGlobal('navigator', { userAgent: 'Chrome Windows', maxTouchPoints: 0 });
  api.mockReset();
  onStatus = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createStateSync', () => {
  it('writes nothing when the page opens and nothing changes', async () => {
    const sync = openPage();
    sync.start();
    sync.capture({ ...opened });
    await wait();

    expect(local()).toBeNull();
    expect(api).not.toHaveBeenCalled();
  });

  it('saves locally at once and to the server after the delay', async () => {
    api.mockResolvedValueOnce(stored(1));
    openPage().capture({ workflowStep: 2 });

    expect(local()).toEqual({ state: { workflowStep: 2, scrollY: 0 }, baseVersion: 0, pending: true });
    await wait(SYNC_DELAY_MS - 1);
    expect(api).not.toHaveBeenCalled();

    await wait(1);
    expect(api).toHaveBeenCalledWith('/state/d1', {
      method: 'PUT',
      body: {
        workflowStep: 2,
        scrollY: 0,
        baseVersion: 0,
        deviceId: getDeviceId(),
        deviceLabel: 'Chrome on Windows',
      },
    });
    expect(local()).toMatchObject({ baseVersion: 1, pending: false });
    expect(onStatus.mock.calls).toEqual([['saving'], ['synced']]);
  });

  it('turns a burst of changes into one request with the latest state', async () => {
    api.mockResolvedValueOnce(stored(1));
    const sync = openPage();
    for (const scrollY of [10, 20, 30]) {
      sync.capture({ scrollY });
      await wait(SYNC_DELAY_MS / 2);
    }
    await wait();

    expect(api).toHaveBeenCalledTimes(1);
    expect(sentBody(0).scrollY).toBe(30);
  });

  it('sends an edit made during a request afterwards, on the new version', async () => {
    const reply = holdReply();
    api.mockResolvedValueOnce(stored(2));
    const sync = openPage();
    sync.capture({ workflowStep: 2 });
    await wait();

    sync.capture({ workflowStep: 3 });
    await wait(SYNC_DELAY_MS * 3);
    expect(api).toHaveBeenCalledTimes(1); // Never two at once.

    reply(1);
    await wait();
    expect(sentBody(1)).toMatchObject({ workflowStep: 3, baseVersion: 1 });
    expect(local()).toMatchObject({ baseVersion: 2, pending: false });
  });

  it('stops sending after a conflict with another device, but keeps saving locally', async () => {
    api.mockRejectedValueOnce(conflictWith('other-device', 7));
    const sync = openPage({ baseVersion: 3 });
    sync.capture({ workflowStep: 2 });
    await wait();
    sync.capture({ workflowStep: 3 });
    await wait();

    expect(api).toHaveBeenCalledTimes(1);
    expect(onStatus).toHaveBeenLastCalledWith('conflict');
    // Still based on 3, so the conflict is found again after a refresh.
    expect(local()).toMatchObject({ state: { workflowStep: 3 }, baseVersion: 3, pending: true });
  });

  it('resends on top of its own earlier write when the reply to it was lost', async () => {
    api.mockRejectedValueOnce(conflictWith(getDeviceId(), 4)).mockResolvedValueOnce(stored(5));
    openPage({ baseVersion: 3 }).capture({ workflowStep: 2 });
    await wait();
    await wait();

    expect(sentBody(1)).toMatchObject({ workflowStep: 2, baseVersion: 4 });
    expect(onStatus).toHaveBeenLastCalledWith('synced');
  });

  it.each([
    ['offline', 0],
    ['error', 500],
  ])('reports "%s", keeps the change and retries on the next edit', async (status, httpStatus) => {
    api
      .mockRejectedValueOnce(Object.assign(new Error('Failed'), { status: httpStatus }))
      .mockResolvedValueOnce(stored(1));
    const sync = openPage();
    sync.capture({ workflowStep: 2 });
    await wait();

    expect(onStatus).toHaveBeenLastCalledWith(status);
    expect(local()).toMatchObject({ state: { workflowStep: 2 }, pending: true });

    sync.capture({ scrollY: 50 });
    await wait();
    expect(sentBody(1)).toMatchObject({ workflowStep: 2, scrollY: 50, baseVersion: 0 });
  });

  it('sends what an earlier visit could not', async () => {
    api.mockResolvedValueOnce(stored(4));
    openPage({ baseVersion: 3, pending: true }).start();
    await wait();

    expect(sentBody(0)).toMatchObject({ ...opened, baseVersion: 3 });
  });

  it('sends at once when the page closes', () => {
    api.mockResolvedValueOnce(stored(1));
    const sync = openPage();
    sync.capture({ workflowStep: 2 });
    sync.stop();

    expect(api).toHaveBeenCalledTimes(1);
  });

  it('does not let a late reply replace what a newer page saved', async () => {
    const reply = holdReply();
    const sync = openPage();
    sync.capture({ workflowStep: 2 });
    sync.stop();

    const newer = { state: { workflowStep: 3, scrollY: 0 }, baseVersion: 0, pending: true };
    writeLocalState('u1', 'd1', newer);
    reply(1);
    await wait();

    expect(local()).toEqual(newer);
  });
});
