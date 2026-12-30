import type { AdminAuthStatus, AdminSession } from '../types/domain';
import { apiRequest, setAdminToken } from './apiClient';

export const adminAuthService = {
  async getStatus(): Promise<AdminAuthStatus> {
    return apiRequest<AdminAuthStatus>('/api/admin/status');
  },

  async setup(email: string, password: string): Promise<AdminSession> {
    const session = await apiRequest<AdminSession>('/api/admin/setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAdminToken(session.token);
    return session;
  },

  async login(email: string, password: string): Promise<AdminSession> {
    const session = await apiRequest<AdminSession>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAdminToken(session.token);
    return session;
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/api/admin/logout', { method: 'POST', auth: true });
    } finally {
      setAdminToken(null);
    }
  },
};
