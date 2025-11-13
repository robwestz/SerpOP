/**
 * Webhook API Service
 * Handles all webhook-related API operations including CRUD, delivery tracking, testing
 */

import axios, { AxiosInstance } from 'axios';
import type {
  Webhook,
  WebhookConfig,
  WebhookDelivery,
  DeliveryLog,
  WebhookTest,
  WebhookTestResult,
  WebhookEvent,
  WebhookApiRequest,
  WebhookApiResponse,
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

class WebhookApiService {
  private client: AxiosInstance;
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/integrations/webhooks`;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' },
    });
    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.request.use(
      (config) => {
        const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401 && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('auth:unauthorized'));
        }
        return Promise.reject(this.formatError(error));
      }
    );
  }

  private formatError(error: any): Error {
    return new Error(error.response?.data?.message || error.message || 'An unexpected error occurred');
  }

  // ============================================================================
  // Webhook CRUD Operations
  // ============================================================================

  async getWebhooks(params?: WebhookApiRequest): Promise<WebhookApiResponse> {
    try {
      const response = await this.client.get<WebhookApiResponse>('/webhooks', { params });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getWebhook(webhookId: string): Promise<Webhook> {
    try {
      const response = await this.client.get<Webhook>(`/webhooks/${webhookId}`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async createWebhook(config: WebhookConfig): Promise<Webhook> {
    try {
      const response = await this.client.post<Webhook>('/webhooks', config);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async updateWebhook(webhookId: string, updates: Partial<WebhookConfig>): Promise<Webhook> {
    try {
      const response = await this.client.patch<Webhook>(`/webhooks/${webhookId}`, updates);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async deleteWebhook(webhookId: string): Promise<void> {
    try {
      await this.client.delete(`/webhooks/${webhookId}`);
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async toggleWebhook(webhookId: string, isActive: boolean): Promise<Webhook> {
    try {
      const response = await this.client.patch<Webhook>(`/webhooks/${webhookId}/toggle`, { isActive });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Webhook Testing
  // ============================================================================

  async testWebhook(test: WebhookTest): Promise<WebhookTestResult> {
    try {
      const response = await this.client.post<WebhookTestResult>(`/webhooks/${test.webhookId}/test`, {
        event: test.event,
        testPayload: test.testPayload,
        useRealData: test.useRealData,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async generateSecret(): Promise<string> {
    try {
      const response = await this.client.post<{ secret: string }>('/webhooks/generate-secret');
      return response.data.secret;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Delivery Tracking
  // ============================================================================

  async getDeliveries(webhookId: string, limit: number = 50): Promise<WebhookDelivery[]> {
    try {
      const response = await this.client.get<WebhookDelivery[]>(`/webhooks/${webhookId}/deliveries`, {
        params: { limit },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getDelivery(deliveryId: string): Promise<WebhookDelivery> {
    try {
      const response = await this.client.get<WebhookDelivery>(`/deliveries/${deliveryId}`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async retryDelivery(deliveryId: string): Promise<WebhookDelivery> {
    try {
      const response = await this.client.post<WebhookDelivery>(`/deliveries/${deliveryId}/retry`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getDeliveryLogs(webhookId: string, limit: number = 100): Promise<DeliveryLog[]> {
    try {
      const response = await this.client.get<DeliveryLog[]>(`/webhooks/${webhookId}/logs`, {
        params: { limit },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async clearDeliveryLogs(webhookId: string): Promise<void> {
    try {
      await this.client.delete(`/webhooks/${webhookId}/logs`);
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Statistics and Analytics
  // ============================================================================

  async getStatistics(webhookId: string, days: number = 30): Promise<any> {
    try {
      const response = await this.client.get(`/webhooks/${webhookId}/statistics`, {
        params: { days },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Utility Methods
  // ============================================================================

  generateSignature(payload: string, secret: string): string {
    // This is a placeholder - actual implementation would use crypto
    // In production, this should be done server-side
    return `sha256=${Buffer.from(payload + secret).toString('base64')}`;
  }

  verifySignature(payload: string, signature: string, secret: string): boolean {
    const expected = this.generateSignature(payload, secret);
    return signature === expected;
  }

  formatEvent(event: WebhookEvent): string {
    return event.split('.').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }
}

export const webhookApiService = new WebhookApiService();
export default webhookApiService;
