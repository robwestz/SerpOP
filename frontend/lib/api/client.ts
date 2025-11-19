import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios'
import { AuthTokens } from '@/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api/v1'
const DEFAULT_TIMEOUT = 30000 // 30 seconds

/**
 * Request Manager for handling request cancellation
 */
export class RequestManager {
  private controllers = new Map<string, AbortController>()

  /**
   * Create a new AbortController for a request
   */
  createController(key: string): AbortController {
    // Cancel existing request with same key
    this.cancelRequest(key)

    const controller = new AbortController()
    this.controllers.set(key, controller)
    return controller
  }

  /**
   * Get existing controller or create new one
   */
  getController(key: string): AbortController {
    if (!this.controllers.has(key)) {
      return this.createController(key)
    }
    return this.controllers.get(key)!
  }

  /**
   * Cancel a specific request by key
   */
  cancelRequest(key: string): void {
    const controller = this.controllers.get(key)
    if (controller) {
      controller.abort()
      this.controllers.delete(key)
    }
  }

  /**
   * Cancel all pending requests
   */
  cancelAll(): void {
    this.controllers.forEach(controller => controller.abort())
    this.controllers.clear()
  }

  /**
   * Remove a controller without cancelling
   */
  removeController(key: string): void {
    this.controllers.delete(key)
  }

  /**
   * Get number of active requests
   */
  getActiveCount(): number {
    return this.controllers.size
  }

  /**
   * Check if a request is active
   */
  isActive(key: string): boolean {
    return this.controllers.has(key)
  }
}

class ApiClient {
  private client: AxiosInstance
  private refreshPromise: Promise<AuthTokens> | null = null
  public requestManager: RequestManager

  constructor() {
    this.requestManager = new RequestManager()

    this.client = axios.create({
      baseURL: API_URL,
      timeout: DEFAULT_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    // Request interceptor to add auth token and handle abort signals
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAccessToken()
        const tenantId = this.getTenantId()

        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }

        if (tenantId) {
          config.headers['X-Tenant-Id'] = tenantId
        }

        // Support for abort signals (pass through if already provided)
        // Consumers can pass their own signal via config.signal

        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as typeof error.config & { _retry?: boolean }

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true

          try {
            const tokens = await this.refreshAccessToken()
            this.setTokens(tokens)

            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`
            }

            return this.client(originalRequest)
          } catch (refreshError) {
            this.clearTokens()
            if (typeof window !== 'undefined') {
              window.location.href = '/login'
            }
            return Promise.reject(refreshError)
          }
        }

        return Promise.reject(error)
      }
    )
  }

  private async refreshAccessToken(): Promise<AuthTokens> {
    if (this.refreshPromise) {
      return this.refreshPromise
    }

    this.refreshPromise = (async () => {
      const refreshToken = this.getRefreshToken()
      if (!refreshToken) {
        throw new Error('No refresh token available')
      }

      const response = await axios.post(`${API_URL}/auth/refresh`, {
        refreshToken,
      })

      return response.data
    })()

    try {
      const tokens = await this.refreshPromise
      return tokens
    } finally {
      this.refreshPromise = null
    }
  }

  private getAccessToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('accessToken')
  }

  private getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('refreshToken')
  }

  private getTenantId(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem('tenantId')
  }

  public setTokens(tokens: AuthTokens) {
    if (typeof window === 'undefined') return
    localStorage.setItem('accessToken', tokens.accessToken)
    localStorage.setItem('refreshToken', tokens.refreshToken)
  }

  public setTenantId(tenantId: string) {
    if (typeof window === 'undefined') return
    localStorage.setItem('tenantId', tenantId)
  }

  public clearTokens() {
    if (typeof window === 'undefined') return
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('tenantId')
  }

  // Generic methods with support for cancellation and timeout
  async get<T>(url: string, config: AxiosRequestConfig = {}): Promise<T> {
    const response = await this.client.get<T>(url, config)
    return response.data
  }

  async post<T, D = unknown>(url: string, data?: D, config: AxiosRequestConfig = {}): Promise<T> {
    const response = await this.client.post<T>(url, data, config)
    return response.data
  }

  async put<T, D = unknown>(url: string, data?: D, config: AxiosRequestConfig = {}): Promise<T> {
    const response = await this.client.put<T>(url, data, config)
    return response.data
  }

  async patch<T, D = unknown>(url: string, data?: D, config: AxiosRequestConfig = {}): Promise<T> {
    const response = await this.client.patch<T>(url, data, config)
    return response.data
  }

  async delete<T>(url: string, config: AxiosRequestConfig = {}): Promise<T> {
    const response = await this.client.delete<T>(url, config)
    return response.data
  }

  /**
   * Set timeout for specific request
   * @param timeoutMs - Timeout in milliseconds
   */
  withTimeout(timeoutMs: number): ApiClientWithConfig {
    return new ApiClientWithConfig(this, { timeout: timeoutMs })
  }

  /**
   * Get the underlying axios instance for advanced usage
   */
  getAxiosInstance(): AxiosInstance {
    return this.client
  }
}

/**
 * Helper class for making requests with specific config (e.g., custom timeout)
 */
class ApiClientWithConfig {
  constructor(
    private client: ApiClient,
    private config: AxiosRequestConfig
  ) {}

  async get<T>(url: string, additionalConfig: AxiosRequestConfig = {}): Promise<T> {
    return this.client.get<T>(url, { ...this.config, ...additionalConfig })
  }

  async post<T>(url: string, data?: any, additionalConfig: AxiosRequestConfig = {}): Promise<T> {
    return this.client.post<T>(url, data, { ...this.config, ...additionalConfig })
  }

  async put<T>(url: string, data?: any, additionalConfig: AxiosRequestConfig = {}): Promise<T> {
    return this.client.put<T>(url, data, { ...this.config, ...additionalConfig })
  }

  async patch<T>(url: string, data?: any, additionalConfig: AxiosRequestConfig = {}): Promise<T> {
    return this.client.patch<T>(url, data, { ...this.config, ...additionalConfig })
  }

  async delete<T>(url: string, additionalConfig: AxiosRequestConfig = {}): Promise<T> {
    return this.client.delete<T>(url, { ...this.config, ...additionalConfig })
  }
}

export const apiClient = new ApiClient()
export default apiClient
