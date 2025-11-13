/**
 * Developer API Service
 * Comprehensive service for managing API keys, usage, documentation, SDKs, and webhooks
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  APIKey,
  CreateAPIKeyRequest,
  UpdateAPIKeyRequest,
  RotateAPIKeyResponse,
  APIEndpointCategory,
  APIEndpoint,
  GraphQLSchema,
  GraphQLQuery,
  GraphQLResponse,
  SDK,
  WebhookTest,
  WebhookTestResponse,
  WebhookHistory,
  APIUsageMetrics,
  UsageFilter,
  APIError,
  CodeSnippetConfig,
  CodeSnippet,
  RateLimitInfo,
  PaginatedResponse,
  APIResponse,
  PaginationParams,
} from '../types';

// ============================================================================
// API Client Configuration
// ============================================================================

class DeveloperAPIService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });

    // Request interceptor for authentication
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
      return new Error(message);
    }
    return new Error(error.message || 'An unexpected error occurred');
  }

  // ============================================================================
  // API Key Management
  // ============================================================================

  /**
   * Get all API keys for the current user
   */
  async getAPIKeys(params?: PaginationParams): Promise<PaginatedResponse<APIKey>> {
    const response = await this.client.get<PaginatedResponse<APIKey>>('/developer/api-keys', {
      params,
    });
    return response.data;
  }

  /**
   * Get a specific API key by ID
   */
  async getAPIKey(id: string): Promise<APIKey> {
    const response = await this.client.get<APIResponse<APIKey>>(`/developer/api-keys/${id}`);
    return response.data.data!;
  }

  /**
   * Create a new API key
   */
  async createAPIKey(data: CreateAPIKeyRequest): Promise<APIKey> {
    const response = await this.client.post<APIResponse<APIKey>>('/developer/api-keys', data);
    return response.data.data!;
  }

  /**
   * Update an existing API key
   */
  async updateAPIKey(id: string, data: UpdateAPIKeyRequest): Promise<APIKey> {
    const response = await this.client.patch<APIResponse<APIKey>>(
      `/developer/api-keys/${id}`,
      data
    );
    return response.data.data!;
  }

  /**
   * Rotate an API key (generate new key, invalidate old one)
   */
  async rotateAPIKey(id: string): Promise<RotateAPIKeyResponse> {
    const response = await this.client.post<APIResponse<RotateAPIKeyResponse>>(
      `/developer/api-keys/${id}/rotate`
    );
    return response.data.data!;
  }

  /**
   * Revoke an API key
   */
  async revokeAPIKey(id: string): Promise<void> {
    await this.client.delete(`/developer/api-keys/${id}`);
  }

  /**
   * Test an API key
   */
  async testAPIKey(key: string): Promise<{ valid: boolean; scopes: string[] }> {
    const response = await this.client.post<
      APIResponse<{ valid: boolean; scopes: string[] }>
    >('/developer/api-keys/test', { key });
    return response.data.data!;
  }

  // ============================================================================
  // API Documentation
  // ============================================================================

  /**
   * Get all API endpoint categories
   */
  async getAPICategories(): Promise<APIEndpointCategory[]> {
    const response = await this.client.get<APIResponse<APIEndpointCategory[]>>(
      '/developer/documentation/categories'
    );
    return response.data.data!;
  }

  /**
   * Get all endpoints in a category
   */
  async getEndpointsByCategory(categoryId: string): Promise<APIEndpoint[]> {
    const response = await this.client.get<APIResponse<APIEndpoint[]>>(
      `/developer/documentation/categories/${categoryId}/endpoints`
    );
    return response.data.data!;
  }

  /**
   * Get a specific endpoint documentation
   */
  async getEndpoint(endpointId: string): Promise<APIEndpoint> {
    const response = await this.client.get<APIResponse<APIEndpoint>>(
      `/developer/documentation/endpoints/${endpointId}`
    );
    return response.data.data!;
  }

  /**
   * Search endpoints
   */
  async searchEndpoints(query: string): Promise<APIEndpoint[]> {
    const response = await this.client.get<APIResponse<APIEndpoint[]>>(
      '/developer/documentation/search',
      { params: { q: query } }
    );
    return response.data.data!;
  }

  /**
   * Try an endpoint (make a test request)
   */
  async tryEndpoint(
    endpointId: string,
    params: {
      parameters?: Record<string, any>;
      body?: any;
      headers?: Record<string, string>;
    }
  ): Promise<{
    statusCode: number;
    headers: Record<string, string>;
    body: any;
    responseTime: number;
  }> {
    const response = await this.client.post<
      APIResponse<{
        statusCode: number;
        headers: Record<string, string>;
        body: any;
        responseTime: number;
      }>
    >(`/developer/documentation/endpoints/${endpointId}/try`, params);
    return response.data.data!;
  }

  // ============================================================================
  // GraphQL API
  // ============================================================================

  /**
   * Get GraphQL schema
   */
  async getGraphQLSchema(): Promise<GraphQLSchema> {
    const response = await this.client.get<APIResponse<GraphQLSchema>>(
      '/developer/graphql/schema'
    );
    return response.data.data!;
  }

  /**
   * Execute GraphQL query
   */
  async executeGraphQLQuery(query: GraphQLQuery): Promise<GraphQLResponse> {
    const response = await this.client.post<GraphQLResponse>('/graphql', query);
    return response.data;
  }

  /**
   * Introspect GraphQL schema
   */
  async introspectGraphQL(): Promise<any> {
    const introspectionQuery = `
      query IntrospectionQuery {
        __schema {
          queryType { name }
          mutationType { name }
          subscriptionType { name }
          types {
            ...FullType
          }
        }
      }
      fragment FullType on __Type {
        kind
        name
        description
        fields(includeDeprecated: true) {
          name
          description
          args {
            ...InputValue
          }
          type {
            ...TypeRef
          }
          isDeprecated
          deprecationReason
        }
        inputFields {
          ...InputValue
        }
        interfaces {
          ...TypeRef
        }
        enumValues(includeDeprecated: true) {
          name
          description
          isDeprecated
          deprecationReason
        }
        possibleTypes {
          ...TypeRef
        }
      }
      fragment InputValue on __InputValue {
        name
        description
        type { ...TypeRef }
        defaultValue
      }
      fragment TypeRef on __Type {
        kind
        name
        ofType {
          kind
          name
          ofType {
            kind
            name
            ofType {
              kind
              name
              ofType {
                kind
                name
                ofType {
                  kind
                  name
                }
              }
            }
          }
        }
      }
    `;

    return this.executeGraphQLQuery({ query: introspectionQuery });
  }

  // ============================================================================
  // SDK Management
  // ============================================================================

  /**
   * Get all available SDKs
   */
  async getSDKs(): Promise<SDK[]> {
    const response = await this.client.get<APIResponse<SDK[]>>('/developer/sdks');
    return response.data.data!;
  }

  /**
   * Get a specific SDK
   */
  async getSDK(language: string): Promise<SDK> {
    const response = await this.client.get<APIResponse<SDK>>(`/developer/sdks/${language}`);
    return response.data.data!;
  }

  /**
   * Download SDK
   */
  async downloadSDK(language: string, version?: string): Promise<Blob> {
    const response = await this.client.get(`/developer/sdks/${language}/download`, {
      params: { version },
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Get SDK installation instructions
   */
  async getSDKInstallation(language: string): Promise<string> {
    const response = await this.client.get<APIResponse<string>>(
      `/developer/sdks/${language}/installation`
    );
    return response.data.data!;
  }

  // ============================================================================
  // Webhook Testing
  // ============================================================================

  /**
   * Test a webhook
   */
  async testWebhook(test: WebhookTest): Promise<WebhookTestResponse> {
    const response = await this.client.post<APIResponse<WebhookTestResponse>>(
      '/developer/webhooks/test',
      test
    );
    return response.data.data!;
  }

  /**
   * Get webhook test history
   */
  async getWebhookHistory(params?: PaginationParams): Promise<PaginatedResponse<WebhookHistory>> {
    const response = await this.client.get<PaginatedResponse<WebhookHistory>>(
      '/developer/webhooks/history',
      { params }
    );
    return response.data;
  }

  /**
   * Get webhook payload examples
   */
  async getWebhookPayloadExamples(eventType: string): Promise<any> {
    const response = await this.client.get<APIResponse<any>>(
      `/developer/webhooks/examples/${eventType}`
    );
    return response.data.data!;
  }

  // ============================================================================
  // API Usage Statistics
  // ============================================================================

  /**
   * Get API usage metrics
   */
  async getUsageMetrics(filter: UsageFilter): Promise<APIUsageMetrics> {
    const response = await this.client.post<APIResponse<APIUsageMetrics>>(
      '/developer/usage/metrics',
      filter
    );
    return response.data.data!;
  }

  /**
   * Get usage by API key
   */
  async getUsageByAPIKey(apiKeyId: string, filter: UsageFilter): Promise<APIUsageMetrics> {
    const response = await this.client.post<APIResponse<APIUsageMetrics>>(
      `/developer/usage/api-keys/${apiKeyId}/metrics`,
      filter
    );
    return response.data.data!;
  }

  /**
   * Get recent errors
   */
  async getRecentErrors(params?: PaginationParams): Promise<PaginatedResponse<APIError>> {
    const response = await this.client.get<PaginatedResponse<APIError>>(
      '/developer/usage/errors',
      { params }
    );
    return response.data;
  }

  /**
   * Export usage data
   */
  async exportUsageData(filter: UsageFilter, format: 'json' | 'csv' | 'xlsx'): Promise<Blob> {
    const response = await this.client.post(
      '/developer/usage/export',
      { ...filter, format },
      { responseType: 'blob' }
    );
    return response.data;
  }

  // ============================================================================
  // Rate Limits
  // ============================================================================

  /**
   * Get current rate limit status
   */
  async getRateLimitStatus(apiKeyId?: string): Promise<RateLimitInfo> {
    const response = await this.client.get<APIResponse<RateLimitInfo>>(
      '/developer/rate-limits',
      { params: { apiKeyId } }
    );
    return response.data.data!;
  }

  // ============================================================================
  // Code Snippets
  // ============================================================================

  /**
   * Generate code snippet
   */
  async generateCodeSnippet(config: CodeSnippetConfig): Promise<CodeSnippet> {
    const response = await this.client.post<APIResponse<CodeSnippet>>(
      '/developer/code-snippets/generate',
      config
    );
    return response.data.data!;
  }

  /**
   * Get code snippet templates
   */
  async getCodeSnippetTemplates(language?: string): Promise<CodeSnippet[]> {
    const response = await this.client.get<APIResponse<CodeSnippet[]>>(
      '/developer/code-snippets/templates',
      { params: { language } }
    );
    return response.data.data!;
  }

  // ============================================================================
  // API Health & Status
  // ============================================================================

  /**
   * Check API health
   */
  async checkAPIHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'down';
    uptime: number;
    latency: number;
    version: string;
  }> {
    const response = await this.client.get<
      APIResponse<{
        status: 'healthy' | 'degraded' | 'down';
        uptime: number;
        latency: number;
        version: string;
      }>
    >('/developer/health');
    return response.data.data!;
  }

  /**
   * Get API version info
   */
  async getAPIVersion(): Promise<{
    version: string;
    releaseDate: Date;
    changelog: string;
    deprecated: boolean;
  }> {
    const response = await this.client.get<
      APIResponse<{
        version: string;
        releaseDate: Date;
        changelog: string;
        deprecated: boolean;
      }>
    >('/developer/version');
    return response.data.data!;
  }
}

// Export singleton instance
export const developerAPIService = new DeveloperAPIService();
export default developerAPIService;
