import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Loads the user's dashboards and keeps the list in step with each change.
// create, rename and remove throw on failure, so the component that called
// them can show the error next to the right form or row.
export function useDashboards() {
  const [dashboards, setDashboards] = useState(null); // null = still loading
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // Runs on load, and again each time reload() changes "attempt".
  useEffect(() => {
    let ignore = false;

    api('/dashboards')
      .then((data) => !ignore && setDashboards(data.dashboards))
      .catch((err) => !ignore && setError(err));

    // A slow reply to an old request must not replace a newer one.
    return () => {
      ignore = true;
    };
  }, [attempt]);

  async function create(name) {
    const { dashboard } = await api('/dashboards', { method: 'POST', body: { name } });
    setDashboards((list) => [dashboard, ...list]);
  }

  async function rename(id, name) {
    const { dashboard } = await api(`/dashboards/${id}`, { method: 'PATCH', body: { name } });
    // It is now the most recently updated, so it goes first, as on the server.
    setDashboards((list) => [dashboard, ...list.filter((item) => item.id !== id)]);
  }

  async function remove(id) {
    try {
      await api(`/dashboards/${id}`, { method: 'DELETE' });
    } catch (err) {
      // Already deleted on another device: the result is what the user wanted.
      if (err.code !== 'DASHBOARD_NOT_FOUND') throw err;
    }
    setDashboards((list) => list.filter((item) => item.id !== id));
  }

  function reload() {
    setDashboards(null);
    setError(null);
    setAttempt((count) => count + 1);
  }

  return { dashboards, error, create, rename, remove, reload };
}
