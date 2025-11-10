import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, type RegisterDto, type LoginDto } from '@/lib/api/auth.api';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

export const useCurrentUser = () => {
  return useQuery({
    queryKey: ['auth', 'currentUser'],
    queryFn: () => authApi.getCurrentUser(),
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (data: RegisterDto) => authApi.register(data),
    onSuccess: (response) => {
      // Store tokens
      apiClient.setAccessToken(response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);

      // Invalidate and refetch user
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });

      toast.success('Account created successfully');
      router.push('/dashboard');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Registration failed');
    },
  });
};

export const useLogin = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (data: LoginDto) => authApi.login(data),
    onSuccess: (response) => {
      // Store tokens
      apiClient.setAccessToken(response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);

      // Invalidate and refetch user
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });

      toast.success('Logged in successfully');
      router.push('/dashboard');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Login failed');
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      // Clear tokens
      apiClient.clearToken();
      localStorage.removeItem('refreshToken');

      // Clear all queries
      queryClient.clear();

      toast.success('Logged out successfully');
      router.push('/login');
    },
    onError: (error: any) => {
      // Even if logout fails on server, clear local state
      apiClient.clearToken();
      localStorage.removeItem('refreshToken');
      queryClient.clear();
      router.push('/login');

      toast.error(error.response?.data?.message || 'Logout failed');
    },
  });
};

export const useRequestPasswordReset = () => {
  return useMutation({
    mutationFn: (email: string) => authApi.requestPasswordReset(email),
    onSuccess: () => {
      toast.success('Password reset email sent. Please check your inbox.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send reset email');
    },
  });
};

export const useResetPassword = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: (params: { token: string; newPassword: string }) =>
      authApi.resetPassword(params.token, params.newPassword),
    onSuccess: () => {
      toast.success('Password reset successfully. Please login with your new password.');
      router.push('/login');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Password reset failed');
    },
  });
};

export const useChangePassword = () => {
  return useMutation({
    mutationFn: (params: { currentPassword: string; newPassword: string }) =>
      authApi.changePassword(params.currentPassword, params.newPassword),
    onSuccess: () => {
      toast.success('Password changed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to change password');
    },
  });
};

export const useEnable2FA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.enable2FA(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });
      toast.success('2FA enabled. Please scan the QR code with your authenticator app.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to enable 2FA');
    },
  });
};

export const useVerify2FA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (code: string) => authApi.verify2FA(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });
      toast.success('2FA verified successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Invalid 2FA code');
    },
  });
};

export const useDisable2FA = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (password: string) => authApi.disable2FA(password),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });
      toast.success('2FA disabled successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to disable 2FA');
    },
  });
};
