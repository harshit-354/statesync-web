import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { createStateSync } from '../utils/stateSync.js';
import { useRestoreScroll } from './useRestoreScroll.js';

// Connects the builder to createStateSync and returns the status to show.
//   start:   what chooseStartState picked when the page opened
//   working: { workflowStep, selectedWidgetId, draft, unsavedChangeCount }
export function useStateSync(dashboardId, start, working) {
  const { user } = useAuth();
  const { pathname: route } = useLocation();
  const { workflowStep, selectedWidgetId, draft, unsavedChangeCount } = working;

  const [status, setStatus] = useState('synced');
  const [startScrollY] = useState(start.state?.scrollY ?? 0);
  const scrollRestored = useRestoreScroll(startScrollY);

  // useState with a function creates this once and keeps it between renders.
  const [sync] = useState(() =>
    createStateSync({
      userId: user.id,
      dashboardId,
      state: { route, workflowStep, selectedWidgetId, draft, unsavedChangeCount, scrollY: startScrollY },
      baseVersion: start.baseVersion,
      pending: start.pending,
      onStatus: setStatus,
    }),
  );

  useEffect(() => {
    sync.start();
    return () => sync.stop();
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

  return status;
}
