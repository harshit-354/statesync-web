import { api } from '../api.js';
import { getDeviceId, getDeviceLabel } from './device.js';
import { readLocalState, writeLocalState } from './localState.js';

export const SYNC_DELAY_MS = 1000;

const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Keeps one dashboard's working state in step with localStorage and the server.
// Plain JavaScript on purpose: useStateSync connects it to React.
// "state" is the working state as the page opened, so only real changes are written.
export function createStateSync({ userId, dashboardId, state, baseVersion, pending, onStatus }) {
  let timer = null;
  let sending = false;
  let conflict = false;
  let stopped = false;

  const saveLocally = () => writeLocalState(userId, dashboardId, { state, baseVersion, pending });

  // Every change starts the wait again, so a burst of typing becomes one request.
  function schedule() {
    if (conflict) return;
    onStatus('saving');
    clearTimeout(timer);
    timer = setTimeout(send, SYNC_DELAY_MS);
  }

  // Call with whatever changed: capture({ scrollY: 120 }).
  function capture(changes) {
    const next = { ...state, ...changes };
    if (isSame(next, state)) return;

    state = next;
    pending = true;
    saveLocally(); // Right away, so a crash or closed tab loses nothing.
    schedule(); // The server can wait until the user pauses.
  }

  async function send() {
    clearTimeout(timer);
    // One request at a time. Two at once would both name the same baseVersion,
    // and the second would conflict with our own first one.
    if (!pending || sending || conflict) return;

    sending = true;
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
      onStatus('synced');
    } catch (err) {
      if (err.code !== 'STATE_CONFLICT') {
        // Still pending and still in localStorage. The next change tries again.
        onStatus(err.status === 0 ? 'offline' : 'error');
        resend = state !== sent;
      } else if (err.details.state.deviceId === getDeviceId()) {
        // We wrote that version ourselves, but the connection dropped before the
        // reply arrived. Continue from it instead of asking the user.
        baseVersion = err.details.state.version;
        resend = true;
      } else {
        // Another device wrote first. Stop sending, so nothing is overwritten.
        conflict = true;
        onStatus('conflict');
      }
    } finally {
      sending = false;
    }

    if (resend) schedule();
  }

  return {
    capture,
    // The page opened: send what an earlier visit couldn't.
    start() {
      stopped = false;
      if (pending) schedule();
    },
    // The page is closing: send now instead of waiting for the timer.
    stop() {
      stopped = true;
      send();
    },
  };
}
