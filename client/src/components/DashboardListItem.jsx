import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isBlank } from '../utils/validation.js';

export default function DashboardListItem({ dashboard, onRename, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Shared by rename and delete: block a second click and show any failure here.
  async function run(action) {
    setError(null);
    setBusy(true);
    try {
      await action();
      setEditing(false);
    } catch (err) {
      setError(err.details?.[0]?.message || err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleRename(event) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name');
    // "required" on the input accepts spaces.
    if (isBlank(name)) return setError('Name is required');
    run(() => onRename(dashboard.id, name));
  }

  function handleDelete() {
    if (window.confirm(`Delete "${dashboard.name}"? This can't be undone.`)) {
      run(() => onRemove(dashboard.id));
    }
  }

  function cancelEditing() {
    setEditing(false);
    setError(null);
  }

  return (
    <li className="dashboard-item">
      {editing ? (
        <form className="inline-form" onSubmit={handleRename}>
          <input
            name="name"
            aria-label="Dashboard name"
            defaultValue={dashboard.name}
            maxLength={100}
            required
            autoFocus
          />
          <button type="submit" className="button" disabled={busy}>
            Save
          </button>
          <button type="button" className="link-button" onClick={cancelEditing} disabled={busy}>
            Cancel
          </button>
        </form>
      ) : (
        <>
          <div className="dashboard-info">
            <Link to={`/dashboards/${dashboard.id}`} className="dashboard-name">
              {dashboard.name}
            </Link>
            <p className="muted">
              {dashboard.status === 'published' ? 'Published' : 'Draft'}
              {' · Updated '}
              {new Date(dashboard.updatedAt).toLocaleString()}
            </p>
          </div>
          <div className="dashboard-actions">
            {/* The labels tell screen reader users which row a button belongs to. */}
            <button
              type="button"
              className="link-button"
              aria-label={`Rename ${dashboard.name}`}
              onClick={() => setEditing(true)}
              disabled={busy}
            >
              Rename
            </button>
            <button
              type="button"
              className="link-button danger"
              aria-label={`Delete ${dashboard.name}`}
              onClick={handleDelete}
              disabled={busy}
            >
              Delete
            </button>
          </div>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}
