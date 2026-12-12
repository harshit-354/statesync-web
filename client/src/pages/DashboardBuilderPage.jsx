import { Link, useParams } from 'react-router-dom';
import Builder from '../components/builder/Builder.jsx';
import { useFetch } from '../hooks/useFetch.js';

export default function DashboardBuilderPage() {
  const { id } = useParams();
  const dashboard = useFetch(`/dashboards/${encodeURIComponent(id)}`);
  const datasets = useFetch('/datasets');
  // Where the user was in this dashboard, possibly on another device.
  const session = useFetch(`/state/${encodeURIComponent(id)}`);
  const error = dashboard.error || datasets.error || session.error;

  // 400 means the id in the URL is malformed, so there is no such dashboard either.
  if ([400, 404].includes(dashboard.error?.status)) {
    return (
      <section>
        <h1>Dashboard not found</h1>
        <p><Link to="/dashboards">Back to dashboards</Link></p>
      </section>
    );
  }

  if (error) {
    const retry = () => {
      if (dashboard.error) dashboard.reload();
      if (datasets.error) datasets.reload();
      if (session.error) session.reload();
    };
    return (
      <section>
        <h1>Dashboard</h1>
        <p className="error" role="alert">Couldn't load this dashboard: {error.message}</p>
        <button type="button" className="button" onClick={retry}>Try again</button>
      </section>
    );
  }

  if (!dashboard.data || !datasets.data || !session.data) return <p className="muted">Loading…</p>;

  // The key gives each dashboard its own fresh state if the URL changes to another one.
  return (
    <Builder
      key={id}
      dashboard={dashboard.data.dashboard}
      datasets={datasets.data.datasets}
      remoteState={session.data.state}
    />
  );
}
