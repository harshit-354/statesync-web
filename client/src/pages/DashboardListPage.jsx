import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function DashboardListPage() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);

  // Temporary check that client → Vite proxy → Express works end to end.
  // The real dashboard list replaces this in Phase 3.
  useEffect(() => {
    api('/health')
      .then(setHealth)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <section>
      <h1>Dashboards</h1>
      <p className="muted">The dashboard list comes in Phase 3.</p>
      <p>
        {error && <span className="error">Server unreachable: {error}</span>}
        {!error && !health && 'Checking server…'}
        {health && `Server: ${health.status} / DB: ${health.db}`}
      </p>
    </section>
  );
}
