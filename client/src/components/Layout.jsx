import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useFlushPending } from '../hooks/useFlushPending.js';
import OfflineToggle from './OfflineToggle.jsx';
import ResumeBanner from './ResumeBanner.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  useFlushPending(user?.id);

  return (
    <div className="app">
      <header className="app-header">
        <NavLink to="/dashboards" className="brand">
          StateSync
        </NavLink>
        <nav className="app-nav">
          {/* Also shown when logged out, or it couldn't be switched off there. */}
          <OfflineToggle />
          {user ? (
            <>
              <NavLink to="/dashboards">Dashboards</NavLink>
              <span className="muted user-name">{user.name}</span>
              <button type="button" className="link-button" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      {/* The key forgets the previous user's banner. */}
      {user && <ResumeBanner key={user.id} userId={user.id} />}
    </div>
  );
}
