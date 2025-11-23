import apiClient from '../api-client';

export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  tenantName: string;
}

export interface LoginDto {
  email: string;
  password: string;
  twoFactorCode?: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string;
  status: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export const authApi = {
  register: async (data: RegisterDto) => {
    const response = await apiClient.post<{ user: User; accessToken: string }>('/auth/register', data);
    if (response.success) {
      apiClient.setAccessToken(response.data.accessToken);
    }
    return response;
  },

  login: async (data: LoginDto) => {
    const response = await apiClient.post<AuthResponse>('/auth/login', data);
    if (response.success) {
      apiClient.setAccessToken(response.data.accessToken);
      if (typeof window !== 'undefined') {
        localStorage.setItem('refreshToken', response.data.refreshToken);
      }
    }
    return response;
  },

  logout: async () => {
    await apiClient.post('/auth/logout');
    apiClient.clearAuth();
  },

  getCurrentUser: async () => {
    return await apiClient.get<User>('/auth/me');
  },

  requestPasswordReset: async (email: string) => {
    return await apiClient.post('/auth/request-password-reset', { email });
  },

  resetPassword: async (token: string, newPassword: string) => {
    return await apiClient.post('/auth/reset-password', { token, newPassword });
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    return await apiClient.post('/auth/change-password', { currentPassword, newPassword });
  },

  enable2FA: async () => {
    return await apiClient.post<{ secret: string; qrCode: string }>('/auth/enable-2fa');
  },

  verify2FA: async (code: string) => {
    return await apiClient.post('/auth/verify-2fa', { code });
  },

  disable2FA: async (password: string) => {
    return await apiClient.post('/auth/disable-2fa', { password });
  },
};
