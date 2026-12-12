import { useEffect } from 'react';
import { flushPending } from '../utils/stateSync.js';

// Sends unsent work of dashboards that aren't open: when the app loads, after
// login and on reconnect. An open dashboard sends its own (see useStateSync).
export function useFlushPending(userId) {
  useEffect(() => {
    if (!userId) return;

    const flush = () => flushPending(userId);
    flush();
    window.addEventListener('online', flush);
    return () => window.removeEventListener('online', flush);
  }, [userId]);
}
