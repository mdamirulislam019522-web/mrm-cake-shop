import { apiRequest, setMemoryCsrfToken } from './client';

export interface AdminIdentity {
  id: string;
  email: string;
  role: 'SHOP_ADMIN';
  lastLoginAt: string | null;
}

interface AuthSessionPayload {
  admin: AdminIdentity;
  csrfToken: string;
}

export async function loginAdmin(email: string, password: string): Promise<AdminIdentity> {
  const data = await apiRequest<AuthSessionPayload>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setMemoryCsrfToken(data.csrfToken);
  return data.admin;
}

export async function fetchCurrentAdmin(): Promise<AdminIdentity> {
  const data = await apiRequest<AuthSessionPayload>('/api/auth/me', {
    method: 'GET',
  });
  setMemoryCsrfToken(data.csrfToken);
  return data.admin;
}

export async function logoutAdmin(): Promise<void> {
  try {
    await apiRequest<{ loggedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
  } finally {
    setMemoryCsrfToken(null);
  }
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<AdminIdentity> {
  const data = await apiRequest<AuthSessionPayload & { passwordUpdated: boolean }>(
    '/api/auth/change-password',
    {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }
  );
  setMemoryCsrfToken(data.csrfToken);
  return data.admin;
}
