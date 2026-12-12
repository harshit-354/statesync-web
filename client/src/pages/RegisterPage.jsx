import { Link, Navigate, useLocation } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAuthForm } from '../hooks/useAuthForm.js';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const location = useLocation();
  const { error, submitting, handleSubmit, fieldError } = useAuthForm(register);

  // Registering also logs the user in, so move on to the app.
  if (user) return <Navigate to={location.state?.from || '/dashboards'} replace />;

  return (
    <section className="auth-card">
      <h1>Register</h1>
      <form onSubmit={handleSubmit}>
        <FormField
          label="Name"
          name="name"
          autoComplete="name"
          maxLength={80}
          required
          error={fieldError('name')}
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={fieldError('email')}
        />
        <FormField
          label="Password (at least 8 characters)"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          error={fieldError('password')}
        />
        {error && <p className="error" role="alert">{error.message}</p>}
        <button type="submit" className="button" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login" state={location.state}>Log in</Link>
      </p>
    </section>
  );
}
