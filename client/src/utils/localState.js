// The copy of the working state in this browser, one record per user and dashboard:
// {
//   state,        the working state itself
//   baseVersion,  the server version it builds on (0 = never synced)
//   pending,      true while it holds changes the server hasn't confirmed
//   updatedAt,    when the user last changed something in this browser
// }
// The user is part of the key because two people may share a browser.
const keyFor = (userId, dashboardId) => `state:${userId}:${dashboardId}`;

export function readLocalState(userId, dashboardId) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(userId, dashboardId)));
  } catch {
    return null; // Damaged JSON: carry on as if there were no local copy.
  }
}

export function writeLocalState(userId, dashboardId, record) {
  try {
    localStorage.setItem(keyFor(userId, dashboardId), JSON.stringify(record));
  } catch (err) {
    // Storage is full or blocked. Syncing to the server still works.
    console.warn('Could not save the working state in this browser', err);
  }
}

// Every dashboard with unsent changes, as [{ dashboardId, record }]. This is the
// offline queue: one record per dashboard is enough, because each is a complete
// snapshot, so the latest one already contains every change before it.
export function listPendingStates(userId) {
  const prefix = keyFor(userId, '');
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));

  return keys
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length))
    .map((dashboardId) => ({ dashboardId, record: readLocalState(userId, dashboardId) }))
    .filter(({ record }) => record?.pending);
}

// True if another device wrote a version that this browser hasn't seen yet.
export function isNewerElsewhere(remote, local, deviceId) {
  return remote.deviceId !== deviceId && remote.version > (local?.baseVersion ?? 0);
}

// Decides what to continue from when a dashboard opens: this browser's copy or
// the server's. Both can be null.
export function chooseStartState(local, remote) {
  if (!local && !remote) return { state: null, baseVersion: 0, pending: false };

  // The server has nothing, so our next write has to create it: version 0.
  if (!remote) return { ...local, baseVersion: 0 };

  // Unsent changes exist only here, so never replace them. If the server has
  // moved on as well, our next write gets a 409 and the user can decide.
  if (local?.pending) return local;

  // Everything here was sent, so a newer server version is safe to take.
  if (!local || remote.version > local.baseVersion) {
    return { state: remote, baseVersion: remote.version, pending: false };
  }
  return local;
}
