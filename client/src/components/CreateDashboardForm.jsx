import { useState } from 'react';
import { isBlank } from '../utils/validation.js';

export default function CreateDashboardForm({ onCreate }) {
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    // "required" on the input accepts spaces.
    if (isBlank(name)) return setError('Name is required');

    setError(null);
    setCreating(true);
    try {
      await onCreate(name);
      setName('');
    } catch (err) {
      // A field error says more than the general "Invalid request".
      setError(err.details?.[0]?.message || err.message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit}>
      <input
        aria-label="New dashboard name"
        placeholder="New dashboard name, e.g. Sales Q4"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={100}
        required
      />
      <button type="submit" className="button" disabled={creating}>
        {creating ? 'Creating…' : 'Create'}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
