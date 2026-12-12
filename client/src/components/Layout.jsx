import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="app-header">
        <NavLink to="/dashboards" className="brand">StateSync</NavLink>
        <nav className="app-nav">
          {user ? (
            <>
              <NavLink to="/dashboards">Dashboards</NavLink>
              <span className="muted user-name">{user.name}</span>
              <button type="button" className="link-button" onClick={logout}>Log out</button>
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
    </div>
  );
}
