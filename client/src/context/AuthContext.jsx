import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentOrganization,
  loginOrganization,
  logoutOrganization,
  registerOrganization,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('org_token');
    if (!token) {
      setOrganization(null);
      setLoading(false);
      return;
    }

    try {
      const org = await fetchCurrentOrganization();
      setOrganization(org);
    } catch {
      localStorage.removeItem('org_token');
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const register = async (formData, onUploadProgress) => {
    const { organization: org, token } = await registerOrganization(formData, onUploadProgress);
    localStorage.setItem('org_token', token);
    setOrganization(org);
    return org;
  };

  const login = async (credentials) => {
    const { organization: org, token } = await loginOrganization(credentials);
    localStorage.setItem('org_token', token);
    setOrganization(org);
    return org;
  };

  const logout = async () => {
    try {
      await logoutOrganization();
    } catch {
      // ignore network errors during logout
    } finally {
      localStorage.removeItem('org_token');
      setOrganization(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        organization,
        setOrganization,
        loading,
        isAuthenticated: Boolean(organization),
        register,
        login,
        logout,
        refreshProfile: loadSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
