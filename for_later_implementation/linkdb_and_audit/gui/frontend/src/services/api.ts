import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import type { ApiError } from '@types/api';

/**
 * Base API URL from environment variables
 * Defaults to localhost:8000/api/v1 for development
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/**
 * ApiClient class
 * Handles all HTTP requests to backend with interceptors
 */
class ApiClient {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000, // 30 seconds
    });

    this.setupInterceptors();
  }

  /**
   * Setup request and response interceptors
   */
  private setupInterceptors() {
    // Request interceptor
    this.instance.interceptors.request.use(
      (config) => {
        // Add auth token here when implemented
        // const token = localStorage.getItem('auth_token');
        // if (token) {
        //   config.headers.Authorization = `Bearer ${token}`;
        // }

        // Log request in development
        if (import.meta.env.DEV) {
          console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, config.params);
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.instance.interceptors.response.use(
      (response) => {
        // Log response in development
        if (import.meta.env.DEV) {
          console.log(`[API] Response from ${response.config.url}`, response.data);
        }
        return response;
      },
      (error: AxiosError<ApiError>) => {
        // Handle common errors
        if (error.response?.status === 404) {
          console.error('[API] Resource not found:', error.config?.url);
        } else if (error.response?.status === 500) {
          console.error('[API] Server error:', error.response.data?.message);
        } else if (error.response?.status === 400) {
          console.error('[API] Bad request:', error.response.data?.errors);
        } else if (!error.response) {
          console.error('[API] Network error - backend may be down');
        }

        return Promise.reject(this.normalizeError(error));
      }
    );
  }

  /**
   * Normalize error to consistent format
   */
  private normalizeError(error: AxiosError<ApiError>): ApiError {
    if (error.response) {
      return {
        message: error.response.data?.message || error.message,
        status: error.response.status,
        errors: error.response.data?.errors,
      };
    }

    return {
      message: error.message || 'Network error',
      status: 0,
    };
  }

  /**
   * GET request
   */
  public get<T>(url: string, config?: AxiosRequestConfig) {
    return this.instance.get<T>(url, config);
  }

  /**
   * POST request
   */
  public post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.instance.post<T>(url, data, config);
  }

  /**
   * PUT request
   */
  public put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.instance.put<T>(url, data, config);
  }

  /**
   * PATCH request
   */
  public patch<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return this.instance.patch<T>(url, data, config);
  }

  /**
   * DELETE request
   */
  public delete<T>(url: string, config?: AxiosRequestConfig) {
    return this.instance.delete<T>(url, config);
  }
}

// Export singleton instance
export const api = new ApiClient();

// Also export as default
export default api;
