import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearSession, getSavedUser, getToken, saveSession } from '../api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Start from the saved user, so a refresh doesn't flash the login page
  // and works without a connection.
  const [user, setUser] = useState(getSavedUser);

  useEffect(() => {
    const handleExpired = () => setUser(null);
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  // Check the saved session with the server once, when the app loads.
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    api('/auth/me')
      .then((data) => {
        // Ignore the reply if the user logged out or switched account meanwhile.
        if (token !== getToken()) return;
        saveSession(token, data.user);
        setUser(data.user);
      })
      .catch(() => {
        // Nothing to do: api.js already handles a 401, and any other error
        // (offline, server down) is no reason to log the user out.
      });
  }, []);

  async function authenticate(path, body) {
    const data = await api(path, { method: 'POST', body });
    saveSession(data.token, data.user);
    setUser(data.user);
  }

  const login = (credentials) => authenticate('/auth/login', credentials);
  const register = (details) => authenticate('/auth/register', details);

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
