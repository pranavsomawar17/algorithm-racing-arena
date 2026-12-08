import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';
import { disconnectSocket, getSocket } from '../socket/socketClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('arena_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('arena_token')));

  const loadCurrentUser = useCallback(async () => {
    const stored = localStorage.getItem('arena_token');
    if (!stored) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await authApi.me();
      setUser(data.user);
      setToken(stored);
      getSocket(stored);
    } catch {
      localStorage.removeItem('arena_token');
      setToken(null);
      setUser(null);
      disconnectSocket();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = async (payload) => {
    const data = await authApi.login(payload);
    localStorage.setItem('arena_token', data.token);
    setToken(data.token);
    setUser(data.user);
    getSocket(data.token);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    localStorage.setItem('arena_token', data.token);
    setToken(data.token);
    setUser(data.user);
    getSocket(data.token);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('arena_token');
    setToken(null);
    setUser(null);
    disconnectSocket();
  };

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser: loadCurrentUser,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
