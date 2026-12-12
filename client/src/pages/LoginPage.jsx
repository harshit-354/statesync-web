import { Link, Navigate, useLocation } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';
import { validateLogin } from '../utils/validation.js';

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const { error, fieldErrors, submitting, handleSubmit } = useAuthForm(login, validateLogin);

  // Covers both a successful login and opening /login while already logged in.
  if (user) return <Navigate to={location.state?.from || '/dashboards'} replace />;

  return (
    <section className="auth-card">
      <h1>Log in</h1>
      {/* noValidate: show our own messages instead of the browser's popups. */}
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={fieldErrors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={fieldErrors.password}
        />
        {error && (
          <p className="error" role="alert">
            {error.message}
          </p>
        )}
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="muted">
        No account yet?{' '}
        <Link to="/register" state={location.state}>
          Register
        </Link>
      </p>
    </section>
  );
}
