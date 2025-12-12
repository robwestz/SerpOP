/**
 * API Client
 * 
 * Centralized HTTP client with authentication, error handling, and interceptors.
 * Uses axios for HTTP requests with automatic token management.
 * 
 * @module
 * @example
 * ```typescript
 * import { apiClient } from '@/lib/api/client';
 * 
 * const response = await apiClient.get('/customers');
 * const data = await apiClient.post('/links', { ... });
 * ```
 */

import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';

/**
 * API Client Configuration
 */
const API_CONFIG = {
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
};

/**
 * Create axios instance
 */
export const apiClient = axios.create(API_CONFIG);

/**
 * Request Interceptor
 * Adds authentication token to all requests
 */
apiClient.interceptors.request.use(
  (config) => {
    // Get auth token from localStorage
    const token = localStorage.getItem('auth_token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Log request in development
    if (import.meta.env.DEV) {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, config.data);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response Interceptor
 * Handles common errors and token refresh
 */
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Log response in development
    if (import.meta.env.DEV) {
      console.log(`[API] Response:`, response.data);
    }
    
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // Handle 401 Unauthorized - Token expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        // Attempt to refresh token
        const refreshToken = localStorage.getItem('refresh_token');
        
        if (refreshToken) {
          const response = await axios.post(`${API_CONFIG.baseURL}/auth/refresh`, {
            refreshToken,
          });

          const { token } = response.data;
          localStorage.setItem('auth_token', token);

          // Retry original request with new token
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed - logout user
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('auth_user');
        
        // Redirect to login
        if (typeof window !== 'undefined') {
          window.location.href = '#/login';
        }
        
        return Promise.reject(refreshError);
      }
    }

    // Handle network errors
    if (!error.response) {
      error.message = 'Network error. Please check your internet connection.';
    }

    // Handle timeout
    if (error.code === 'ECONNABORTED') {
      error.message = 'Request timeout. Please try again.';
    }

    // Log error in development
    if (import.meta.env.DEV) {
      console.error('[API] Error:', error.response?.data || error.message);
    }

    return Promise.reject(error);
  }
);

/**
 * API Error Helper
 * Extracts user-friendly error message from API response
 */
export function getApiErrorMessage(error: any): string {
  if (error.response) {
    // Server responded with error
    const data = error.response.data;
    
    if (data.message) return data.message;
    if (data.error) return data.error;
    if (typeof data === 'string') return data;
    
    // Default messages based on status code
    switch (error.response.status) {
      case 400: return 'Invalid request. Please check your input.';
      case 401: return 'Unauthorized. Please log in again.';
      case 403: return 'You do not have permission to perform this action.';
      case 404: return 'Resource not found.';
      case 409: return 'Conflict. This resource already exists.';
      case 422: return 'Validation error. Please check your input.';
      case 429: return 'Too many requests. Please try again later.';
      case 500: return 'Server error. Please try again later.';
      case 503: return 'Service unavailable. Please try again later.';
      default: return 'An unexpected error occurred.';
    }
  }
  
  if (error.request) {
    // Request was made but no response
    return 'No response from server. Please check your connection.';
  }
  
  // Something else happened
  return error.message || 'An unexpected error occurred.';
}

/**
 * Typed API response wrapper
 */
export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  success: boolean;
}

/**
 * Paginated API response
 */
export interface PaginatedResponse<T = any> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Helper function to create API request with typed response
 */
export async function apiRequest<T = any>(
  config: AxiosRequestConfig
): Promise<T> {
  const response = await apiClient.request<ApiResponse<T>>(config);
  return response.data.data;
}

/**
 * Export default instance
 */
export default apiClient;
