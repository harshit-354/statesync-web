import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useLatestState } from '../hooks/useLatestState.js';
import { getDeviceId } from '../utils/device.js';
import { formatUnsavedChanges, timeAgo } from '../utils/format.js';
import { isNewerElsewhere, readLocalState } from '../utils/localState.js';
import { STEPS } from './builder/Stepper.jsx';

// Offers to continue what the user was doing on another device.
export default function ResumeBanner({ userId }) {
  const latest = useLatestState();
  const [dismissed, setDismissed] = useState(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (!latest) return null;

  const local = readLocalState(userId, latest.dashboardId);
  // Dismissing hides only this version. Newer work there may be worth resuming.
  const isDismissed =
    dismissed?.dashboardId === latest.dashboardId && dismissed.version === latest.version;
  if (isDismissed || !isNewerElsewhere(latest, local, getDeviceId())) return null;

  // The page loads the newest state itself, so going there is enough. If it is
  // already open, navigating to the same route reloads it.
  function handleResume() {
    setDismissed(latest);
    navigate(latest.route, { replace: latest.route === pathname });
  }

  return (
    <aside className="resume-banner" role="status">
      <p>
        You were editing <strong>{latest.dashboardName}</strong> on {latest.deviceLabel},{' '}
        {timeAgo(latest.updatedAt)}, at Step {latest.workflowStep}: {STEPS[latest.workflowStep - 1]}
        , with {formatUnsavedChanges(latest.unsavedChangeCount)}.
      </p>
      <button type="button" className="button" onClick={handleResume}>
        Resume
      </button>
      <button type="button" className="link-button" onClick={() => setDismissed(latest)}>
        Dismiss
      </button>
    </aside>
  );
}
