import { useState } from 'react';

// Shared by the login and register pages: submits the form and tracks
// the submitting state and any error from the server.
export function useAuthForm(submit) {
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));

    setError(null);
    setSubmitting(true);
    try {
      await submit(values);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  // The server reports field errors as { path: 'body.email', message }.
  const fieldError = (name) =>
    error?.details?.find((detail) => detail.path === `body.${name}`)?.message;

  return { error, submitting, handleSubmit, fieldError };
}
