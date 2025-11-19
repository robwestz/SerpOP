/**
 * Google Analytics 4 API Service
 *
 * Comprehensive API service for interacting with GA4 backend endpoints.
 * Handles authentication, data fetching, real-time analytics, and error handling.
 *
 * Features:
 * - Connection management & OAuth
 * - Analytics data fetching
 * - User journey tracking
 * - Conversion funnel analysis
 * - Event tracking & management
 * - Real-time data streaming
 * - Report generation & export
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { withRetry, RetryStrategies } from '@/lib/api/retry';
import type {
  GA4Connection,
  GA4ConnectionConfig,
  GA4Property,
  GA4DataStream,
  GA4Metrics,
  GA4Report,
  GA4ApiRequest,
  GA4ApiResponse,
  GA4UserJourney,
  GA4PathAnalysis,
  GA4SankeyData,
  GA4Funnel,
  GA4FunnelData,
  GA4FunnelComparison,
  GA4Event,
  GA4EventTracking,
  GA4ConversionEvent,
  GA4RealtimeData,
  GA4TrafficSource,
  GA4ChannelGrouping,
  GA4EcommerceMetrics,
  GA4Product,
  GA4Transaction,
  GA4Audience,
  GA4DateRange,
  GA4Filter,
} from '../types';

// ============================================================================
// API Client Configuration
// ============================================================================

class GA4ApiService {
  private client: AxiosInstance;
  private baseUrl: string;
  private realtimeConnection: WebSocket | null = null;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
    this.client = axios.create({
      baseURL: `${this.baseUrl}/integrations/ga4`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for auth tokens
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        return Promise.reject(this.handleError(error));
      }
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  private handleError(error: AxiosError): Error {
    if (error.response) {
      const message = (error.response.data as any)?.message || error.message;
      const statusCode = error.response.status;

      // Handle specific error codes
      if (statusCode === 401) {
        return new Error('GA4 API: Authentication failed. Please reconnect your account.');
      } else if (statusCode === 403) {
        return new Error('GA4 API: Insufficient permissions. Please check your access level.');
      } else if (statusCode === 429) {
        return new Error('GA4 API: Rate limit exceeded. Please try again later.');
      }

      return new Error(`GA4 API Error: ${message}`);
    } else if (error.request) {
      return new Error('GA4 API: No response from server. Please check your connection.');
    } else {
      return new Error(`GA4 API: ${error.message}`);
    }
  }

  // ==========================================================================
  // Connection Management
  // ==========================================================================

  /**
   * Get all GA4 connections for the current tenant
   * With retry logic for transient failures
   */
  async getConnections(): Promise<GA4Connection[]> {
    return withRetry(
      async () => {
        const response = await this.client.get<GA4Connection[]>('/connections');
        return response.data;
      },
      RetryStrategies.standard
    );
  }

  /**
   * Get a specific GA4 connection by ID
   */
  async getConnection(connectionId: string): Promise<GA4Connection> {
    const response = await this.client.get<GA4Connection>(`/connections/${connectionId}`);
    return response.data;
  }

  /**
   * Get available GA4 properties for the authenticated user
   */
  async getProperties(): Promise<GA4Property[]> {
    const response = await this.client.get<GA4Property[]>('/properties');
    return response.data;
  }

  /**
   * Get data streams for a specific property
   */
  async getDataStreams(propertyId: string): Promise<GA4DataStream[]> {
    const response = await this.client.get<GA4DataStream[]>(`/properties/${propertyId}/data-streams`);
    return response.data;
  }

  /**
   * Initiate OAuth flow for GA4 connection
   * Returns the OAuth authorization URL
   */
  async initiateOAuthFlow(redirectUri?: string): Promise<{ authUrl: string; state: string }> {
    const response = await this.client.post<{ authUrl: string; state: string }>('/oauth/authorize', {
      redirectUri,
    });
    return response.data;
  }

  /**
   * Complete OAuth flow with authorization code
   */
  async completeOAuthFlow(code: string, state: string): Promise<{ success: boolean; message: string }> {
    const response = await this.client.post<{ success: boolean; message: string }>('/oauth/callback', {
      code,
      state,
    });
    return response.data;
  }

  /**
   * Create a new GA4 connection
   */
  async createConnection(config: GA4ConnectionConfig): Promise<GA4Connection> {
    const response = await this.client.post<GA4Connection>('/connections', config);
    return response.data;
  }

  /**
   * Update GA4 connection configuration
   */
  async updateConnection(
    connectionId: string,
    updates: Partial<GA4ConnectionConfig>
  ): Promise<GA4Connection> {
    const response = await this.client.patch<GA4Connection>(
      `/connections/${connectionId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete a GA4 connection
   */
  async deleteConnection(connectionId: string): Promise<void> {
    await this.client.delete(`/connections/${connectionId}`);
  }

  /**
   * Test GA4 connection health
   */
  async testConnection(connectionId: string): Promise<{ healthy: boolean; message?: string }> {
    const response = await this.client.post<{ healthy: boolean; message?: string }>(
      `/connections/${connectionId}/test`
    );
    return response.data;
  }

  /**
   * Trigger manual sync for a connection
   * With aggressive retry for critical sync operations
   */
  async triggerSync(
    connectionId: string,
    dateRange?: GA4DateRange
  ): Promise<{ jobId: string; status: string }> {
    return withRetry(
      async () => {
        const response = await this.client.post<{ jobId: string; status: string }>(
          `/connections/${connectionId}/sync`,
          { dateRange }
        );
        return response.data;
      },
      RetryStrategies.aggressive
    );
  }

  // ==========================================================================
  // Analytics Data
  // ==========================================================================

  /**
   * Run a GA4 report with custom dimensions and metrics
   * With retry logic and rate limit handling
   */
  async runReport(connectionId: string, request: GA4ApiRequest): Promise<GA4Report> {
    return withRetry(
      async () => {
        const response = await this.client.post<GA4Report>(
          `/connections/${connectionId}/report`,
          request
        );
        return response.data;
      },
      {
        ...RetryStrategies.rateLimit,
        onRetry: (error, attempt, delay) => {
          console.log(`[GA4] Retrying report (attempt ${attempt}) after ${delay}ms`);
        },
      }
    );
  }

  /**
   * Get aggregated metrics for a connection
   * With retry logic for reliability
   */
  async getMetrics(
    connectionId: string,
    dateRange: GA4DateRange,
    comparisonRange?: GA4DateRange
  ): Promise<{
    current: GA4Metrics;
    previous?: GA4Metrics;
    change?: Partial<Record<keyof GA4Metrics, number>>;
  }> {
    return withRetry(
      async () => {
        const response = await this.client.post(
          `/connections/${connectionId}/metrics`,
          {
            dateRange,
            comparisonRange,
          }
        );
        return response.data;
      },
      RetryStrategies.standard
    );
  }

  /**
   * Get traffic sources breakdown
   */
  async getTrafficSources(
    connectionId: string,
    dateRange: GA4DateRange,
    limit: number = 50
  ): Promise<GA4TrafficSource[]> {
    const response = await this.client.post<GA4TrafficSource[]>(
      `/connections/${connectionId}/traffic-sources`,
      {
        dateRange,
        limit,
      }
    );
    return response.data;
  }

  /**
   * Get channel grouping data
   */
  async getChannelGrouping(
    connectionId: string,
    dateRange: GA4DateRange
  ): Promise<GA4ChannelGrouping[]> {
    const response = await this.client.post<GA4ChannelGrouping[]>(
      `/connections/${connectionId}/channel-grouping`,
      { dateRange }
    );
    return response.data;
  }

  /**
   * Get top pages by traffic
   */
  async getTopPages(
    connectionId: string,
    dateRange: GA4DateRange,
    limit: number = 100,
    filters?: GA4Filter[]
  ): Promise<Array<{
    pagePath: string;
    pageTitle: string;
    screenPageViews: number;
    users: number;
    averageEngagementTime: number;
    bounceRate: number;
  }>> {
    const response = await this.client.post(
      `/connections/${connectionId}/top-pages`,
      {
        dateRange,
        limit,
        filters,
      }
    );
    return response.data;
  }

  /**
   * Get user demographics
   */
  async getDemographics(
    connectionId: string,
    dateRange: GA4DateRange
  ): Promise<{
    byCountry: Array<{ country: string; users: number; sessions: number }>;
    byCity: Array<{ city: string; country: string; users: number }>;
    byDevice: Array<{ deviceCategory: string; users: number; sessions: number; percentage: number }>;
    byBrowser: Array<{ browser: string; users: number }>;
    byOS: Array<{ operatingSystem: string; users: number }>;
  }> {
    const response = await this.client.post(
      `/connections/${connectionId}/demographics`,
      { dateRange }
    );
    return response.data;
  }

  // ==========================================================================
  // User Journeys & Path Analysis
  // ==========================================================================

  /**
   * Get user journeys for analysis
   */
  async getUserJourneys(
    connectionId: string,
    dateRange: GA4DateRange,
    filters?: GA4Filter[],
    limit: number = 1000
  ): Promise<GA4UserJourney[]> {
    const response = await this.client.post<GA4UserJourney[]>(
      `/connections/${connectionId}/journeys`,
      {
        dateRange,
        filters,
        limit,
      }
    );
    return response.data;
  }

  /**
   * Get path analysis data
   */
  async getPathAnalysis(
    connectionId: string,
    dateRange: GA4DateRange,
    options?: {
      maxPathLength?: number;
      minSessionCount?: number;
      startPage?: string;
      endPage?: string;
    }
  ): Promise<GA4PathAnalysis> {
    const response = await this.client.post<GA4PathAnalysis>(
      `/connections/${connectionId}/path-analysis`,
      {
        dateRange,
        ...options,
      }
    );
    return response.data;
  }

  /**
   * Get Sankey diagram data for user flow visualization
   */
  async getSankeyData(
    connectionId: string,
    dateRange: GA4DateRange,
    options?: {
      maxNodes?: number;
      minFlowSize?: number;
      startPage?: string;
    }
  ): Promise<GA4SankeyData> {
    const response = await this.client.post<GA4SankeyData>(
      `/connections/${connectionId}/sankey-data`,
      {
        dateRange,
        ...options,
      }
    );
    return response.data;
  }

  /**
   * Get drop-off analysis for specific pages
   */
  async getDropoffAnalysis(
    connectionId: string,
    dateRange: GA4DateRange,
    pagePath: string
  ): Promise<{
    page: string;
    totalSessions: number;
    exitSessions: number;
    dropoffRate: number;
    nextPages: Array<{ page: string; percentage: number; count: number }>;
    previousPages: Array<{ page: string; percentage: number; count: number }>;
  }> {
    const response = await this.client.post(
      `/connections/${connectionId}/dropoff-analysis`,
      {
        dateRange,
        pagePath,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Conversion Funnels
  // ==========================================================================

  /**
   * Get all funnels for a connection
   */
  async getFunnels(connectionId: string): Promise<GA4Funnel[]> {
    const response = await this.client.get<GA4Funnel[]>(
      `/connections/${connectionId}/funnels`
    );
    return response.data;
  }

  /**
   * Get a specific funnel by ID
   */
  async getFunnel(connectionId: string, funnelId: string): Promise<GA4Funnel> {
    const response = await this.client.get<GA4Funnel>(
      `/connections/${connectionId}/funnels/${funnelId}`
    );
    return response.data;
  }

  /**
   * Create a new funnel
   */
  async createFunnel(
    connectionId: string,
    funnel: Omit<GA4Funnel, 'id' | 'createdAt' | 'updatedAt' | 'data'>
  ): Promise<GA4Funnel> {
    const response = await this.client.post<GA4Funnel>(
      `/connections/${connectionId}/funnels`,
      funnel
    );
    return response.data;
  }

  /**
   * Update an existing funnel
   */
  async updateFunnel(
    connectionId: string,
    funnelId: string,
    updates: Partial<GA4Funnel>
  ): Promise<GA4Funnel> {
    const response = await this.client.patch<GA4Funnel>(
      `/connections/${connectionId}/funnels/${funnelId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete a funnel
   */
  async deleteFunnel(connectionId: string, funnelId: string): Promise<void> {
    await this.client.delete(`/connections/${connectionId}/funnels/${funnelId}`);
  }

  /**
   * Get funnel data for a specific time period
   */
  async getFunnelData(
    connectionId: string,
    funnelId: string,
    dateRange: GA4DateRange
  ): Promise<GA4FunnelData> {
    const response = await this.client.post<GA4FunnelData>(
      `/connections/${connectionId}/funnels/${funnelId}/data`,
      { dateRange }
    );
    return response.data;
  }

  /**
   * Compare funnel performance across segments or time periods
   */
  async compareFunnel(
    connectionId: string,
    funnelId: string,
    comparison: {
      segments?: Array<{ name: string; filters: GA4Filter[] }>;
      currentRange?: GA4DateRange;
      previousRange?: GA4DateRange;
    }
  ): Promise<GA4FunnelComparison> {
    const response = await this.client.post<GA4FunnelComparison>(
      `/connections/${connectionId}/funnels/${funnelId}/compare`,
      comparison
    );
    return response.data;
  }

  // ==========================================================================
  // Event Tracking
  // ==========================================================================

  /**
   * Get all events for a connection
   */
  async getEvents(
    connectionId: string,
    dateRange: GA4DateRange,
    filters?: GA4Filter[]
  ): Promise<GA4Event[]> {
    const response = await this.client.post<GA4Event[]>(
      `/connections/${connectionId}/events`,
      {
        dateRange,
        filters,
      }
    );
    return response.data;
  }

  /**
   * Get event tracking summary
   */
  async getEventTracking(
    connectionId: string,
    dateRange: GA4DateRange
  ): Promise<GA4EventTracking> {
    const response = await this.client.post<GA4EventTracking>(
      `/connections/${connectionId}/event-tracking`,
      { dateRange }
    );
    return response.data;
  }

  /**
   * Get conversion events
   */
  async getConversionEvents(connectionId: string): Promise<GA4ConversionEvent[]> {
    const response = await this.client.get<GA4ConversionEvent[]>(
      `/connections/${connectionId}/conversion-events`
    );
    return response.data;
  }

  /**
   * Mark an event as a conversion
   */
  async markAsConversion(
    connectionId: string,
    eventName: string,
    countingMethod: 'once_per_event' | 'once_per_session' = 'once_per_session'
  ): Promise<GA4ConversionEvent> {
    const response = await this.client.post<GA4ConversionEvent>(
      `/connections/${connectionId}/conversion-events`,
      {
        eventName,
        countingMethod,
      }
    );
    return response.data;
  }

  /**
   * Unmark an event as a conversion
   */
  async unmarkConversion(connectionId: string, eventName: string): Promise<void> {
    await this.client.delete(
      `/connections/${connectionId}/conversion-events/${encodeURIComponent(eventName)}`
    );
  }

  /**
   * Track a custom event (client-side tracking)
   */
  async trackEvent(
    connectionId: string,
    eventName: string,
    parameters?: Record<string, any>
  ): Promise<{ success: boolean }> {
    const response = await this.client.post<{ success: boolean }>(
      `/connections/${connectionId}/track-event`,
      {
        eventName,
        parameters,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Real-time Data
  // ==========================================================================

  /**
   * Get current real-time data
   */
  async getRealtimeData(connectionId: string): Promise<GA4RealtimeData> {
    const response = await this.client.get<GA4RealtimeData>(
      `/connections/${connectionId}/realtime`
    );
    return response.data;
  }

  /**
   * Subscribe to real-time data updates via WebSocket
   */
  subscribeToRealtimeData(
    connectionId: string,
    onData: (data: GA4RealtimeData) => void,
    onError?: (error: Error) => void
  ): () => void {
    const wsUrl = this.baseUrl.replace('http', 'ws');
    const token = this.getAuthToken();

    this.realtimeConnection = new WebSocket(
      `${wsUrl}/integrations/ga4/connections/${connectionId}/realtime/stream?token=${token}`
    );

    this.realtimeConnection.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onData(data);
      } catch (error) {
        onError?.(new Error('Failed to parse real-time data'));
      }
    };

    this.realtimeConnection.onerror = (error) => {
      onError?.(new Error('WebSocket connection error'));
    };

    // Return unsubscribe function
    return () => {
      if (this.realtimeConnection) {
        this.realtimeConnection.close();
        this.realtimeConnection = null;
      }
    };
  }

  // ==========================================================================
  // E-commerce
  // ==========================================================================

  /**
   * Get e-commerce metrics
   */
  async getEcommerceMetrics(
    connectionId: string,
    dateRange: GA4DateRange
  ): Promise<GA4EcommerceMetrics> {
    const response = await this.client.post<GA4EcommerceMetrics>(
      `/connections/${connectionId}/ecommerce/metrics`,
      { dateRange }
    );
    return response.data;
  }

  /**
   * Get top products
   */
  async getTopProducts(
    connectionId: string,
    dateRange: GA4DateRange,
    limit: number = 50
  ): Promise<GA4Product[]> {
    const response = await this.client.post<GA4Product[]>(
      `/connections/${connectionId}/ecommerce/products`,
      {
        dateRange,
        limit,
      }
    );
    return response.data;
  }

  /**
   * Get recent transactions
   */
  async getTransactions(
    connectionId: string,
    dateRange: GA4DateRange,
    limit: number = 100
  ): Promise<GA4Transaction[]> {
    const response = await this.client.post<GA4Transaction[]>(
      `/connections/${connectionId}/ecommerce/transactions`,
      {
        dateRange,
        limit,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Audiences
  // ==========================================================================

  /**
   * Get all audiences
   */
  async getAudiences(connectionId: string): Promise<GA4Audience[]> {
    const response = await this.client.get<GA4Audience[]>(
      `/connections/${connectionId}/audiences`
    );
    return response.data;
  }

  /**
   * Create a new audience
   */
  async createAudience(
    connectionId: string,
    audience: Omit<GA4Audience, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<GA4Audience> {
    const response = await this.client.post<GA4Audience>(
      `/connections/${connectionId}/audiences`,
      audience
    );
    return response.data;
  }

  // ==========================================================================
  // Export Functions
  // ==========================================================================

  /**
   * Export report data to various formats
   */
  async exportReport(
    connectionId: string,
    request: GA4ApiRequest,
    format: 'csv' | 'xlsx' | 'json' | 'pdf' = 'csv'
  ): Promise<Blob> {
    const response = await this.client.post(
      `/connections/${connectionId}/export`,
      request,
      {
        params: { format },
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Export funnel data
   */
  async exportFunnelData(
    connectionId: string,
    funnelId: string,
    dateRange: GA4DateRange,
    format: 'csv' | 'xlsx' | 'pdf' = 'csv'
  ): Promise<Blob> {
    const response = await this.client.post(
      `/connections/${connectionId}/funnels/${funnelId}/export`,
      { dateRange },
      {
        params: { format },
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Export user journey data
   */
  async exportJourneyData(
    connectionId: string,
    dateRange: GA4DateRange,
    format: 'csv' | 'xlsx' = 'csv'
  ): Promise<Blob> {
    const response = await this.client.post(
      `/connections/${connectionId}/journeys/export`,
      { dateRange },
      {
        params: { format },
        responseType: 'blob',
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Utility Functions
  // ==========================================================================

  /**
   * Calculate date range from preset
   */
  calculateDateRange(preset: string): GA4DateRange {
    const presets: Record<string, GA4DateRange> = {
      today: { startDate: 'today', endDate: 'today' },
      yesterday: { startDate: 'yesterday', endDate: 'yesterday' },
      last_7_days: { startDate: '7daysAgo', endDate: 'today' },
      last_14_days: { startDate: '14daysAgo', endDate: 'today' },
      last_28_days: { startDate: '28daysAgo', endDate: 'today' },
      last_30_days: { startDate: '30daysAgo', endDate: 'today' },
      last_90_days: { startDate: '90daysAgo', endDate: 'today' },
    };

    return presets[preset] || presets.last_7_days;
  }

  /**
   * Format metric value based on type
   */
  formatMetricValue(value: number, metricName: string): string {
    // Percentage metrics
    if (metricName.includes('Rate') || metricName === 'bounceRate' || metricName === 'engagementRate') {
      return `${(value * 100).toFixed(2)}%`;
    }

    // Duration metrics (in seconds)
    if (metricName.includes('Duration') || metricName.includes('Time')) {
      const minutes = Math.floor(value / 60);
      const seconds = Math.floor(value % 60);
      return `${minutes}m ${seconds}s`;
    }

    // Revenue metrics
    if (metricName.includes('Revenue') || metricName.includes('revenue')) {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(value);
    }

    // Default: format as number
    return new Intl.NumberFormat('en-US').format(Math.round(value));
  }

  /**
   * Validate connection configuration
   */
  validateConnectionConfig(config: GA4ConnectionConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.propertyId || config.propertyId.trim() === '') {
      errors.push('Property ID is required');
    }

    if (!['realtime', 'hourly', 'daily'].includes(config.syncFrequency)) {
      errors.push('Invalid sync frequency');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

// Export singleton instance
export const ga4ApiService = new GA4ApiService();
export default ga4ApiService;
