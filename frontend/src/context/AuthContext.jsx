import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  setStoredSession,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setLoading(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        setStoredSession(activeToken, res.user);
      })
      .catch(() => {
        clearStoredSession();
        setUser(null);
        setToken('');
      })
      .finally(() => setLoading(false));
  }, []);

  const loginWithResponse = (data) => {
    setStoredSession(data.access_token, data.user);
    setToken(data.access_token);
    setUser(data.user);
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // Ignore logout network error when clearing client session
    } finally {
      clearStoredSession();
      setToken('');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, loginWithResponse, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
