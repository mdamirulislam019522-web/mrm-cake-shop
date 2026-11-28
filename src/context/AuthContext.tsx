import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  AdminIdentity,
  changeAdminPassword,
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from '../lib/api/auth';
import { ApiClientError } from '../lib/api/client';

interface AuthContextValue {
  admin: AdminIdentity | null;
  isChecking: boolean;
  hasChecked: boolean;
  apiOffline: boolean;
  verifySession: () => Promise<AdminIdentity | null>;
  login: (email: string, password: string) => Promise<AdminIdentity>;
  logout: () => Promise<void>;
  updatePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);

  const verifySession = useCallback(async () => {
    setIsChecking(true);
    setApiOffline(false);
    try {
      const current = await fetchCurrentAdmin();
      setAdmin(current);
      setHasChecked(true);
      return current;
    } catch (err) {
      if (
        err instanceof ApiClientError &&
        (err.status === 0 || err.status === 404 || err.status === 503)
      ) {
        setApiOffline(true);
      }
      setAdmin(null);
      setHasChecked(true);
      return null;
    } finally {
      setIsChecking(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const authenticated = await loginAdmin(email, password);
    setAdmin(authenticated);
    setHasChecked(true);
    setApiOffline(false);
    return authenticated;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdmin();
    } catch {
      // Clear local memory state regardless of network status
    } finally {
      setAdmin(null);
      setHasChecked(true);
    }
  }, []);

  const updatePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const updatedAdmin = await changeAdminPassword(currentPassword, newPassword);
      setAdmin(updatedAdmin);
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        admin,
        isChecking,
        hasChecked,
        apiOffline,
        verifySession,
        login,
        logout,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
