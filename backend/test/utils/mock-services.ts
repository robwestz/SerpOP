/**
 * Mock Services
 * Provides mock implementations for external services
 */

import { jest } from '@jest/globals';

/**
 * Mock Google OAuth Service
 */
export class MockGoogleOAuth {
  async getAuthUrl(): Promise<string> {
    return 'https://accounts.google.com/o/oauth2/v2/auth?mock=true';
  }

  async exchangeCode(code: string): Promise<any> {
    if (code === 'invalid_code') {
      throw new Error('Invalid authorization code');
    }

    return {
      accessToken: 'mock_access_token',
      refreshToken: 'mock_refresh_token',
      expiresIn: 3600,
      tokenType: 'Bearer',
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<any> {
    if (refreshToken === 'invalid_refresh_token') {
      throw new Error('Invalid refresh token');
    }

    return {
      accessToken: 'new_mock_access_token',
      expiresIn: 3600,
      tokenType: 'Bearer',
    };
  }
}

/**
 * Mock Stripe Service
 */
export class MockStripeService {
  customers = {
    create: jest.fn().mockResolvedValue({
      id: 'cus_mock_123',
      email: 'test@example.com',
    }),
    retrieve: jest.fn().mockResolvedValue({
      id: 'cus_mock_123',
      email: 'test@example.com',
    }),
    update: jest.fn().mockResolvedValue({
      id: 'cus_mock_123',
      email: 'updated@example.com',
    }),
    del: jest.fn().mockResolvedValue({ deleted: true }),
  };

  paymentIntents = {
    create: jest.fn().mockImplementation(async ({ payment_method }) => {
      if (payment_method === 'pm_card_declined') {
        throw new Error('Your card was declined');
      }
      return {
        id: 'pi_mock_123',
        status: 'succeeded',
        amount: 10890,
        currency: 'usd',
      };
    }),
    retrieve: jest.fn().mockResolvedValue({
      id: 'pi_mock_123',
      status: 'succeeded',
      amount: 10890,
    }),
    confirm: jest.fn().mockResolvedValue({
      id: 'pi_mock_123',
      status: 'succeeded',
    }),
  };

  paymentMethods = {
    create: jest.fn().mockResolvedValue({
      id: 'pm_mock_123',
      type: 'card',
      card: {
        last4: '4242',
        brand: 'visa',
        exp_month: 12,
        exp_year: 2025,
      },
    }),
    attach: jest.fn().mockResolvedValue({
      id: 'pm_mock_123',
      customer: 'cus_mock_123',
    }),
    detach: jest.fn().mockResolvedValue({
      id: 'pm_mock_123',
      customer: null,
    }),
  };

  subscriptions = {
    create: jest.fn().mockResolvedValue({
      id: 'sub_mock_123',
      status: 'active',
      current_period_start: Math.floor(Date.now() / 1000),
      current_period_end: Math.floor(Date.now() / 1000) + 2592000, // +30 days
    }),
    update: jest.fn().mockResolvedValue({
      id: 'sub_mock_123',
      status: 'active',
    }),
    cancel: jest.fn().mockResolvedValue({
      id: 'sub_mock_123',
      status: 'canceled',
    }),
  };

  refunds = {
    create: jest.fn().mockResolvedValue({
      id: 're_mock_123',
      status: 'succeeded',
      amount: 10890,
    }),
  };

  invoices = {
    create: jest.fn().mockResolvedValue({
      id: 'in_mock_123',
      number: 'INV-MOCK-001',
      status: 'open',
      total: 10890,
    }),
    retrieve: jest.fn().mockResolvedValue({
      id: 'in_mock_123',
      number: 'INV-MOCK-001',
    }),
    pay: jest.fn().mockResolvedValue({
      id: 'in_mock_123',
      status: 'paid',
    }),
  };
}

/**
 * Mock Email Service
 */
export class MockEmailService {
  async sendEmail(to: string, subject: string, content: string): Promise<void> {
    console.log(`[Mock Email] To: ${to}, Subject: ${subject}`);
    return Promise.resolve();
  }

  async sendTemplateEmail(to: string, templateId: string, variables: any): Promise<void> {
    console.log(`[Mock Email] Template: ${templateId}, To: ${to}`);
    return Promise.resolve();
  }

  async sendBulkEmail(recipients: string[], subject: string, content: string): Promise<void> {
    console.log(`[Mock Email] Bulk email to ${recipients.length} recipients`);
    return Promise.resolve();
  }
}

/**
 * Mock Google Search Console API
 */
export class MockGoogleSearchConsole {
  async getSites(accessToken: string): Promise<any[]> {
    return [
      {
        siteUrl: 'https://example.com/',
        permissionLevel: 'siteOwner',
      },
      {
        siteUrl: 'https://blog.example.com/',
        permissionLevel: 'siteOwner',
      },
    ];
  }

  async getSearchAnalytics(params: any): Promise<any> {
    return {
      rows: [
        {
          keys: ['seo tools', 'https://example.com/tools'],
          clicks: 150,
          impressions: 5000,
          ctr: 0.03,
          position: 5.2,
        },
        {
          keys: ['seo platform', 'https://example.com/platform'],
          clicks: 200,
          impressions: 8000,
          ctr: 0.025,
          position: 3.8,
        },
      ],
    };
  }

  async getUrlInspection(siteUrl: string, inspectionUrl: string): Promise<any> {
    return {
      inspectionResult: {
        indexStatusResult: {
          verdict: 'PASS',
          coverageState: 'Submitted and indexed',
        },
      },
    };
  }
}

/**
 * Mock Google Analytics 4 API
 */
export class MockGoogleAnalytics {
  async getProperties(accessToken: string): Promise<any[]> {
    return [
      {
        name: 'properties/123456789',
        displayName: 'Example Website',
      },
      {
        name: 'properties/987654321',
        displayName: 'Example Blog',
      },
    ];
  }

  async runReport(params: any): Promise<any> {
    return {
      dimensionHeaders: [
        { name: 'date' },
        { name: 'country' },
      ],
      metricHeaders: [
        { name: 'sessions', type: 'TYPE_INTEGER' },
        { name: 'pageviews', type: 'TYPE_INTEGER' },
      ],
      rows: [
        {
          dimensionValues: [
            { value: '20240115' },
            { value: 'United States' },
          ],
          metricValues: [
            { value: '1500' },
            { value: '3200' },
          ],
        },
      ],
    };
  }

  async getRealtimeReport(params: any): Promise<any> {
    return {
      dimensionHeaders: [{ name: 'city' }],
      metricHeaders: [{ name: 'activeUsers', type: 'TYPE_INTEGER' }],
      rows: [
        {
          dimensionValues: [{ value: 'New York' }],
          metricValues: [{ value: '45' }],
        },
      ],
    };
  }
}

/**
 * Mock DNS Verification Service
 */
export class MockDnsVerificationService {
  async verifyDomain(domain: string, verificationToken: string): Promise<boolean> {
    // Simulate DNS lookup
    if (domain.includes('invalid')) {
      return false;
    }
    return true;
  }

  async getDnsRecords(domain: string): Promise<any[]> {
    return [
      {
        type: 'TXT',
        name: domain,
        value: 'verification-token-123',
      },
      {
        type: 'CNAME',
        name: `www.${domain}`,
        value: 'platform.example.com',
      },
    ];
  }
}

/**
 * Mock File Storage Service
 */
export class MockFileStorageService {
  async upload(file: Buffer, path: string): Promise<string> {
    return `https://cdn.example.com/${path}`;
  }

  async delete(path: string): Promise<void> {
    return Promise.resolve();
  }

  async getSignedUrl(path: string, expiresIn: number): Promise<string> {
    return `https://cdn.example.com/${path}?expires=${Date.now() + expiresIn}`;
  }
}

/**
 * Mock WebSocket Client
 */
export class MockWebSocketClient {
  connected = false;
  callbacks: Map<string, Function[]> = new Map();

  connect(): void {
    this.connected = true;
    this.emit('connect');
  }

  disconnect(): void {
    this.connected = false;
    this.emit('disconnect');
  }

  on(event: string, callback: Function): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event)?.push(callback);
  }

  emit(event: string, data?: any): void {
    const callbacks = this.callbacks.get(event) || [];
    callbacks.forEach(cb => cb(data));
  }

  send(event: string, data: any): void {
    // Simulate sending data
    console.log(`[Mock WebSocket] Sending: ${event}`, data);
  }
}

/**
 * Create all mock services
 */
export function createMockServices() {
  return {
    googleOAuth: new MockGoogleOAuth(),
    stripe: new MockStripeService(),
    email: new MockEmailService(),
    gsc: new MockGoogleSearchConsole(),
    ga4: new MockGoogleAnalytics(),
    dns: new MockDnsVerificationService(),
    storage: new MockFileStorageService(),
  };
}
