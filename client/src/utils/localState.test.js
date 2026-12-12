import { afterEach, describe, expect, it, vi } from 'vitest';
import { chooseStartState, isNewerElsewhere, listPendingStates } from './localState.js';

const local = { state: { workflowStep: 2 }, baseVersion: 3, pending: false };
const unsent = { ...local, pending: true };
const remote = (version) => ({ workflowStep: 3, version });
const fromRemote = (version) => ({ state: remote(version), baseVersion: version, pending: false });

describe('chooseStartState', () => {
  it.each([
    [
      'nothing anywhere: a fresh start',
      null,
      null,
      { state: null, baseVersion: 0, pending: false },
    ],
    ['only a server copy: use it', null, remote(5), fromRemote(5)],
    [
      'only a local copy: use it, and create on the server',
      unsent,
      null,
      { ...unsent, baseVersion: 0 },
    ],
    ['sent, server newer: use the server', local, remote(4), fromRemote(4)],
    ['sent, same version: use local', local, remote(3), local],
    ['unsent, same version: use local', unsent, remote(3), unsent],
    ['unsent, server newer: keep local, so the next write conflicts', unsent, remote(4), unsent],
  ])('%s', (_case, localRecord, remoteState, expected) => {
    expect(chooseStartState(localRecord, remoteState)).toEqual(expected);
  });
});

describe('listPendingStates', () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists only this user's readable records with unsent changes", () => {
    const items = [
      ['state:u1:a', JSON.stringify(unsent)],
      ['state:u1:b', JSON.stringify(local)],
      ['state:u1:c', '{damaged'],
      ['state:u2:d', JSON.stringify(unsent)],
      ['token', 'abc'],
    ];
    vi.stubGlobal('localStorage', {
      length: items.length,
      key: (index) => items[index][0],
      getItem: (key) => new Map(items).get(key) ?? null,
    });

    expect(listPendingStates('u1')).toEqual([{ dashboardId: 'a', record: unsent }]);
  });
});

describe('isNewerElsewhere', () => {
  it.each([
    ['another device, newer', 'other', 4, local, true],
    ['another device, never opened here', 'other', 1, null, true],
    ['another device, already seen', 'other', 3, local, false],
    ['this device', 'mine', 4, local, false],
  ])('%s', (_case, deviceId, version, localRecord, expected) => {
    expect(isNewerElsewhere({ deviceId, version }, localRecord, 'mine')).toBe(expected);
  });
});
