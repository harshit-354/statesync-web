import { api } from '../api.js';
import { isOnline } from './connection.js';
import { getDeviceId, getDeviceLabel } from './device.js';
import { listPendingStates, readLocalState, writeLocalState } from './localState.js';

export const SYNC_DELAY_MS = 1000;

const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Keeps one dashboard's working state in step with localStorage and the server.
// Plain JavaScript on purpose: useStateSync connects it to React.
// "state" is the working state as the page opened, so only real changes are written.
export function createStateSync({
  userId,
  dashboardId,
  state,
  baseVersion,
  pending,
  updatedAt,
  onStatus,
  onConflict,
}) {
  let timer = null;
  let sending = false;
  let sendAgain = false; // Asked to send while a request was already running.
  let conflict = null; // { local, remote } until the user picks one.
  let resolved = false;
  let stopped = false;

  const saveLocally = () =>
    writeLocalState(userId, dashboardId, { state, baseVersion, pending, updatedAt });

  // Every change starts the wait again, so a burst of typing becomes one request.
  function schedule() {
    if (conflict) return;
    clearTimeout(timer);
    // Nothing to wait for: checkConnection sends it once we are back online.
    if (!isOnline()) return onStatus('offline');
    onStatus('saving');
    timer = setTimeout(send, SYNC_DELAY_MS);
  }

  // Call with whatever changed: capture({ scrollY: 120 }).
  function capture(changes) {
    if (resolved) return; // The page is about to reload with the chosen version.
    const next = { ...state, ...changes };
    if (isSame(next, state)) return;

    state = next;
    pending = true;
    updatedAt = new Date().toISOString();
    saveLocally(); // Right away, so a crash or closed tab loses nothing.
    schedule(); // The server can wait until the user pauses.
  }

  async function send() {
    clearTimeout(timer);
    // One request at a time. Two at once would both name the same baseVersion,
    // and the second would conflict with our own first one.
    if (!pending || conflict) return;
    if (sending) {
      sendAgain = true;
      return;
    }

    sending = true;
    sendAgain = false;
    const sent = state; // The user can keep editing while the request runs.
    let resend = false;

    try {
      const data = await api(`/state/${dashboardId}`, {
        method: 'PUT',
        body: { ...sent, deviceId: getDeviceId(), deviceLabel: getDeviceLabel(), baseVersion },
      });
      baseVersion = data.state.version;
      pending = state !== sent; // Edited meanwhile? Then there is more to send.
      resend = pending;

      // If the user left this page and came back, the new page may have saved
      // newer changes. This late reply must not put the old ones back.
      const replaced = stopped && !isSame(readLocalState(userId, dashboardId)?.state, state);
      if (!replaced) saveLocally();
      onStatus(isOnline() ? 'synced' : 'offline');
    } catch (err) {
      if (err.code !== 'STATE_CONFLICT') {
        // Still pending and still in localStorage. The next change, reconnect or
        // focus tries again. If that happened during this request, do it now.
        onStatus(err.status === 0 ? 'offline' : 'error');
        resend = state !== sent || sendAgain;
      } else if (err.details.state.deviceId === getDeviceId()) {
        // We wrote that version ourselves, but the connection dropped before the
        // reply arrived. Continue from it instead of asking the user.
        baseVersion = err.details.state.version;
        resend = true;
      } else {
        // Another device wrote first. Stop sending, so nothing is overwritten.
        conflict = {
          local: { ...state, deviceLabel: getDeviceLabel(), updatedAt },
          remote: err.details.state,
        };
        onStatus('conflict');
        onConflict(conflict);
      }
    } finally {
      sending = false;
    }

    if (resend) schedule();
  }

  // Call when the connection may have changed: sends what is waiting, if it can.
  function checkConnection() {
    if (conflict) return;
    if (!isOnline()) {
      clearTimeout(timer);
      onStatus('offline');
    } else if (pending) {
      onStatus('saving');
      send();
    } else {
      onStatus('synced');
    }
  }

  // Stores the version the user picked, 'local' or 'remote'. The page must
  // reload afterwards, and continues from it like from any other local copy.
  function resolveConflict(choice) {
    // Both choices build on the server's version. That is what lets our next
    // write replace it. If it changed again meanwhile, we get a new conflict.
    baseVersion = conflict.remote.version;
    pending = choice === 'local';
    if (choice === 'remote') state = conflict.remote;
    saveLocally();
    resolved = true;
  }

  return {
    capture,
    checkConnection,
    resolveConflict,
    // The page opened: send what an earlier visit couldn't.
    start() {
      stopped = false;
      // Remember which server version this browser has now seen, so the resume
      // banner doesn't offer it again.
      if (baseVersion > 0) saveLocally();
      if (pending) schedule();
      else if (!isOnline()) onStatus('offline');
    },
    // The page is closing: send now instead of waiting for the timer.
    stop() {
      stopped = true;
      send();
    },
  };
}

// Sends the unsent changes of every dashboard that isn't open. Without this,
// work done offline would stay on this device until its dashboard is opened.
export function flushPending(userId) {
  const ignore = () => {};

  for (const { dashboardId, record } of listPendingStates(userId)) {
    // The open dashboard sends its own changes.
    if (record.state.route === window.location.pathname) continue;

    // The same as leaving that page: send once, and never replace anything newer
    // in localStorage. After a conflict the record stays pending, so the user is
    // asked when they open the dashboard.
    createStateSync({
      userId,
      dashboardId,
      ...record,
      onStatus: ignore,
      onConflict: ignore,
    }).stop();
  }
}
