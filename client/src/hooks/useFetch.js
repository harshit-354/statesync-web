import { useEffect, useState } from 'react';
import { api } from '../api.js';

// Loads one API path. While loading, data and error are both null.
export function useFetch(path) {
  const [result, setResult] = useState({ path: null, data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;

    api(path)
      .then((data) => !ignore && setResult({ path, data, error: null }))
      .catch((error) => !ignore && setResult({ path, data: null, error }));

    // A slow reply to an old request must not replace a newer one.
    return () => {
      ignore = true;
    };
  }, [path, attempt]);

  function reload() {
    setResult({ path: null, data: null, error: null });
    setAttempt((count) => count + 1);
  }

  // Right after the path changes, result still belongs to the old path.
  const isCurrent = result.path === path;
  return {
    data: isCurrent ? result.data : null,
    error: isCurrent ? result.error : null,
    reload,
  };
}
