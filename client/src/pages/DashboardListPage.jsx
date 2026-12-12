import CreateDashboardForm from '../components/CreateDashboardForm.jsx';
import DashboardListItem from '../components/DashboardListItem.jsx';
import { useDashboards } from '../hooks/useDashboards.js';

export default function DashboardListPage() {
  const { dashboards, error, create, rename, remove, reload } = useDashboards();

  if (error) {
    return (
      <section>
        <h1>Dashboards</h1>
        <p className="error" role="alert">
          Couldn't load your dashboards: {error.message}
        </p>
        <button type="button" className="button" onClick={reload}>
          Try again
        </button>
      </section>
    );
  }

  if (!dashboards) {
    return (
      <section>
        <h1>Dashboards</h1>
        <p className="muted">Loading…</p>
      </section>
    );
  }

  return (
    <section>
      <h1>Dashboards</h1>
      <CreateDashboardForm onCreate={create} />
      {dashboards.length === 0 ? (
        <p className="muted">No dashboards yet. Name your first one above.</p>
      ) : (
        <ul className="dashboard-list">
          {dashboards.map((dashboard) => (
            <DashboardListItem
              key={dashboard.id}
              dashboard={dashboard}
              onRename={rename}
              onRemove={remove}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
