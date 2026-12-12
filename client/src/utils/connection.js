// The one place that knows whether the app is online. Everything else listens
// to the browser's "online" and "offline" events and then asks isOnline().

// Only in memory: it affects this tab alone, and a reload turns it off.
let simulatedOffline = false;

export const isOnline = () => navigator.onLine && !simulatedOffline;

// Fires the same events as a real connection change, so the rest of the app
// can't tell the difference and the demo tests the real code.
export function setSimulatedOffline(value) {
  simulatedOffline = value;
  window.dispatchEvent(new Event(isOnline() ? 'online' : 'offline'));
}
