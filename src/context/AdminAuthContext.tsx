import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminAuthService } from '../services/adminAuthService';
import type { AdminAuthStatus } from '../types/domain';

interface AdminAuthContextValue {
  status: AdminAuthStatus | null;
  adminEmail: string | null;
  isAuthenticated: boolean;
  isCheckingStatus: boolean;
  refreshStatus: () => Promise<void>;
  setupAdmin: (email: string, password: string) => Promise<void>;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);

  const refreshStatus = useCallback(async () => {
    setIsCheckingStatus(true);
    try {
      const result = await adminAuthService.getStatus();
      setStatus(result);
    } catch {
      setStatus({ configured: true, mode: 'env' });
    } finally {
      setIsCheckingStatus(false);
    }
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  const setupAdmin = useCallback(async (email: string, password: string) => {
    const session = await adminAuthService.setup(email, password);
    setAdminEmail(session.email);
    setStatus({ configured: true, mode: 'claimed' });
  }, []);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const session = await adminAuthService.login(email, password);
    setAdminEmail(session.email);
  }, []);

  const logoutAdmin = useCallback(async () => {
    await adminAuthService.logout();
    setAdminEmail(null);
  }, []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      status,
      adminEmail,
      isAuthenticated: adminEmail !== null,
      isCheckingStatus,
      refreshStatus,
      setupAdmin,
      loginAdmin,
      logoutAdmin,
    }),
    [status, adminEmail, isCheckingStatus, refreshStatus, setupAdmin, loginAdmin, logoutAdmin]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
