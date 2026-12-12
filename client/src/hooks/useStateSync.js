import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { createStateSync } from '../utils/stateSync.js';
import { useRestoreScroll } from './useRestoreScroll.js';

// Tells the resume banner that this browser has caught up with the server.
const announceSeen = () => window.dispatchEvent(new Event('state:seen'));

// Connects the builder to createStateSync. Returns the status to show, and the
// conflict to ask the user about, if there is one.
//   start:   what chooseStartState picked when the page opened
//   working: { workflowStep, selectedWidgetId, draft, unsavedChangeCount }
export function useStateSync(dashboardId, start, working) {
  const { user } = useAuth();
  const { pathname: route } = useLocation();
  const navigate = useNavigate();
  const { workflowStep, selectedWidgetId, draft, unsavedChangeCount } = working;

  const [status, setStatus] = useState('synced');
  const [conflict, setConflict] = useState(null);
  const [startScrollY] = useState(start.state?.scrollY ?? 0);
  const scrollRestored = useRestoreScroll(startScrollY);

  // useState with a function creates this once and keeps it between renders.
  const [sync] = useState(() =>
    createStateSync({
      userId: user.id,
      dashboardId,
      state: {
        route,
        workflowStep,
        selectedWidgetId,
        draft,
        unsavedChangeCount,
        scrollY: startScrollY,
      },
      baseVersion: start.baseVersion,
      pending: start.pending,
      updatedAt: start.updatedAt,
      onStatus: setStatus,
      onConflict: setConflict,
    }),
  );

  useEffect(() => {
    sync.start();
    announceSeen();
    return () => sync.stop();
  }, [sync]);

  // "focus" is for a connection that fails without the browser noticing, such as
  // Wi-Fi without internet: then there is no "online" event when it recovers.
  useEffect(() => {
    const events = ['online', 'offline', 'focus'];
    events.forEach((type) => window.addEventListener(type, sync.checkConnection));
    return () => {
      events.forEach((type) => window.removeEventListener(type, sync.checkConnection));
    };
  }, [sync]);

  // Runs after every render in which one of these changed.
  useEffect(() => {
    sync.capture({ route, workflowStep, selectedWidgetId, draft, unsavedChangeCount });
  }, [sync, route, workflowStep, selectedWidgetId, draft, unsavedChangeCount]);

  // Scrolling doesn't render anything, so it goes to sync directly. Wait until
  // the old position is restored, or the jump to the top would replace it.
  useEffect(() => {
    if (!scrollRestored) return;

    // Safari reports a negative position while the page bounces at the top.
    const captureScroll = () => sync.capture({ scrollY: Math.max(0, Math.round(window.scrollY)) });
    window.addEventListener('scroll', captureScroll, { passive: true });
    return () => window.removeEventListener('scroll', captureScroll);
  }, [sync, scrollRestored]);

  // Going to the same route reloads the page. That also fetches the saved
  // dashboard again, in case the other device pressed Save: otherwise the number
  // of unsaved changes would be wrong.
  function resolveConflict(choice) {
    sync.resolveConflict(choice);
    announceSeen();
    navigate(route, { replace: true });
  }

  return { status, conflict, resolveConflict };
}
