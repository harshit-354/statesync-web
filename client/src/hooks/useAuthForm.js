import { useState } from 'react';

// Shared by the login and register pages: checks and submits the form, and tracks
// the submitting state and any errors.
//   validate(values) returns { fieldName: message }, empty if all is well.
export function useAuthForm(submit, validate) {
  const [error, setError] = useState(null); // About the whole form.
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));

    const invalid = validate(values);
    setError(null);
    setFieldErrors(invalid);

    const [firstInvalid] = Object.keys(invalid);
    if (firstInvalid) {
      form.elements[firstInvalid].focus();
      return;
    }

    setSubmitting(true);
    try {
      await submit(values);
    } catch (err) {
      setError(err);
      // The server reports field errors as { path: 'body.email', message }.
      const details = err.details ?? [];
      setFieldErrors(
        Object.fromEntries(
          details.map(({ path, message }) => [path.replace('body.', ''), message]),
        ),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return { error, fieldErrors, submitting, handleSubmit };
}
