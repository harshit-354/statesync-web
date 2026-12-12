import { Link, Navigate, useLocation } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';
import { validateRegister } from '../utils/validation.js';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const location = useLocation();
  const { error, fieldErrors, submitting, handleSubmit } = useAuthForm(register, validateRegister);

  // Registering also logs the user in, so move on to the app.
  if (user) return <Navigate to={location.state?.from || '/dashboards'} replace />;

  return (
    <section className="auth-card">
      <h1>Register</h1>
      {/* noValidate: show our own messages instead of the browser's popups. */}
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="Name"
          name="name"
          autoComplete="name"
          maxLength={80}
          required
          error={fieldErrors.name}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={fieldErrors.email}
        />
        <FormField
          label="Password (at least 8 characters)"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          error={fieldErrors.password}
        />
        {error && (
          <p className="error" role="alert">
            {error.message}
          </p>
        )}
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="muted">
        Already registered?{' '}
        <Link to="/login" state={location.state}>
          Log in
        </Link>
      </p>
    </section>
  );
}
