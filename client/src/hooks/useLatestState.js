import { useEffect, useReducer, useState } from 'react';
import { api } from '../api.js';

// The user's most recent working state on any device, or null. Asks the server
// again whenever the user comes back to this tab or the connection returns.
export function useLatestState() {
  const [latest, setLatest] = useState(null);
  const [, rerender] = useReducer((count) => count + 1, 0);

  useEffect(() => {
    let ignore = false;
    let loading = false;

    async function pull() {
      // Returning to a tab fires both "focus" and "visibilitychange".
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      try {
        const data = await api('/state/latest');
        if (!ignore) setLatest(data.state);
      } catch {
        // Only a hint for the user, so don't bother them. The next focus retries.
      } finally {
        loading = false;
      }
    }

    pull();
    window.addEventListener('focus', pull);
    window.addEventListener('online', pull);
    document.addEventListener('visibilitychange', pull);
    // A dashboard was opened, so this browser may know the latest version now.
    window.addEventListener('state:seen', rerender);

    return () => {
      ignore = true;
      window.removeEventListener('focus', pull);
      window.removeEventListener('online', pull);
      document.removeEventListener('visibilitychange', pull);
      window.removeEventListener('state:seen', rerender);
    };
  }, []);

  return latest;
}
