import { describe, expect, it } from 'vitest';
import { chooseStartState } from './localState.js';

const local = { state: { workflowStep: 2 }, baseVersion: 3, pending: false };
const unsent = { ...local, pending: true };
const remote = (version) => ({ workflowStep: 3, version });
const fromRemote = (version) => ({ state: remote(version), baseVersion: version, pending: false });

describe('chooseStartState', () => {
  it.each([
    ['nothing anywhere: a fresh start', null, null, { state: null, baseVersion: 0, pending: false }],
    ['only a server copy: use it', null, remote(5), fromRemote(5)],
    ['only a local copy: use it, and create on the server', unsent, null, { ...unsent, baseVersion: 0 }],
    ['sent, server newer: use the server', local, remote(4), fromRemote(4)],
    ['sent, same version: use local', local, remote(3), local],
    ['unsent, same version: use local', unsent, remote(3), unsent],
    ['unsent, server newer: keep local, so the next write conflicts', unsent, remote(4), unsent],
  ])('%s', (_case, localRecord, remoteState, expected) => {
    expect(chooseStartState(localRecord, remoteState)).toEqual(expected);
  });
});
