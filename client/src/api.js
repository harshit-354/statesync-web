import { isOnline } from './utils/connection.js';

// Small fetch wrapper. Every API call goes through here, so token handling
// and error parsing live in one place and components only deal with data
// or an ApiError.

const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

// The user is stored next to the token so a refresh while offline still knows
// who is logged in. It is for display only: the server trusts just the token.
export function getSavedUser() {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null; // Damaged JSON: treat as logged out instead of crashing.
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  // Also stops requests that would work, such as to localhost without Wi-Fi, so
  // real and simulated offline behave the same.
  if (!isOnline()) throw new ApiError(0, 'NETWORK_ERROR', 'You are offline');

  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only rejects when the request never got a response (offline, server down).
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server');
  }

  // 204 No Content (e.g. DELETE) has no body to parse.
  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    // The server rejected our token, so log out. Check the code, because a wrong
    // password is also a 401. Compare with the current token, because a slow
    // reply to an old request must not end a newer session.
    if (data?.error?.code === 'UNAUTHORIZED' && token && token === getToken()) {
      clearSession();
      // This file is not a React component, so tell AuthContext with an event.
      window.dispatchEvent(new Event('auth:expired'));
    }

    // The server always sends { error: { code, message, details? } }.
    // Fall back to the HTTP status in case something else (a proxy) answered.
    const err = data?.error;
    throw new ApiError(
      res.status,
      err?.code || 'HTTP_ERROR',
      err?.message || `Request failed with status ${res.status}`,
      err?.details,
    );
  }

  return data;
}
