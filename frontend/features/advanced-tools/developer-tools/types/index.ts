/**
 * Developer Tools Types
 * Comprehensive type definitions for API & Developer Portal
 */

// ============================================================================
// API Key Types
// ============================================================================

export type APIKeyScope =
  | 'keywords:read'
  | 'keywords:write'
  | 'rankings:read'
  | 'rankings:write'
  | 'audit:read'
  | 'audit:write'
  | 'backlinks:read'
  | 'backlinks:write'
  | 'projects:read'
  | 'projects:write'
  | 'integrations:read'
  | 'integrations:write'
  | 'analytics:read'
  | 'reports:read'
  | 'reports:write'
  | 'webhooks:read'
  | 'webhooks:write'
  | 'admin:read'
  | 'admin:write'
  | 'all:read'
  | 'all:write';

export type APIKeyStatus = 'active' | 'inactive' | 'revoked' | 'expired';

export interface APIKey {
  id: string;
  name: string;
  description?: string;
  key: string;
  keyPrefix: string; // First 8 chars for identification
  status: APIKeyStatus;
  scopes: APIKeyScope[];
  rateLimit: {
    requestsPerHour: number;
    requestsPerDay: number;
    requestsPerMonth: number;
  };
  usage: {
    totalRequests: number;
    requestsToday: number;
    requestsThisMonth: number;
    lastUsedAt?: Date;
  };
  createdAt: Date;
  expiresAt?: Date;
  lastRotatedAt?: Date;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  metadata?: Record<string, any>;
}

export interface CreateAPIKeyRequest {
  name: string;
  description?: string;
  scopes: APIKeyScope[];
  expiresAt?: Date;
  rateLimit?: {
    requestsPerHour?: number;
    requestsPerDay?: number;
    requestsPerMonth?: number;
  };
  metadata?: Record<string, any>;
}

export interface UpdateAPIKeyRequest {
  name?: string;
  description?: string;
  scopes?: APIKeyScope[];
  status?: APIKeyStatus;
  rateLimit?: {
    requestsPerHour?: number;
    requestsPerDay?: number;
    requestsPerMonth?: number;
  };
}

export interface RotateAPIKeyResponse {
  oldKey: string;
  newKey: string;
  rotatedAt: Date;
  validUntil: Date;
}

// ============================================================================
// API Documentation Types
// ============================================================================

export type HTTPMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type APIVersion = 'v1' | 'v2' | 'v3';

export interface APIEndpointCategory {
  id: string;
  name: string;
  description: string;
  icon?: string;
  endpoints: APIEndpoint[];
}

export interface APIEndpoint {
  id: string;
  method: HTTPMethod;
  path: string;
  version: APIVersion;
  category: string;
  title: string;
  description: string;
  authentication: {
    required: boolean;
    type: 'api-key' | 'bearer-token' | 'oauth2';
    scopes?: string[];
  };
  parameters: APIParameter[];
  requestBody?: APIRequestBody;
  responses: APIResponse[];
  rateLimit?: {
    limit: number;
    window: string;
  };
  examples: APIExample[];
  deprecated?: boolean;
  deprecationNote?: string;
}

export interface APIParameter {
  name: string;
  in: 'path' | 'query' | 'header';
  required: boolean;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description: string;
  default?: any;
  example?: any;
  enum?: any[];
  format?: string;
  pattern?: string;
}

export interface APIRequestBody {
  required: boolean;
  contentType: string;
  schema: JSONSchema;
  example?: any;
}

export interface APIResponse {
  statusCode: number;
  description: string;
  contentType: string;
  schema?: JSONSchema;
  example?: any;
}

export interface APIExample {
  title: string;
  description?: string;
  language: CodeLanguage;
  code: string;
  request?: {
    headers?: Record<string, string>;
    params?: Record<string, any>;
    body?: any;
  };
  response?: {
    statusCode: number;
    headers?: Record<string, string>;
    body: any;
  };
}

export interface JSONSchema {
  type: string;
  properties?: Record<string, JSONSchema>;
  required?: string[];
  items?: JSONSchema;
  enum?: any[];
  description?: string;
  example?: any;
}

// ============================================================================
// GraphQL Types
// ============================================================================

export interface GraphQLSchema {
  types: GraphQLType[];
  queries: GraphQLField[];
  mutations: GraphQLField[];
  subscriptions: GraphQLField[];
}

export interface GraphQLType {
  name: string;
  kind: 'OBJECT' | 'INPUT_OBJECT' | 'ENUM' | 'SCALAR' | 'INTERFACE' | 'UNION';
  description?: string;
  fields?: GraphQLField[];
  interfaces?: string[];
  enumValues?: GraphQLEnumValue[];
}

export interface GraphQLField {
  name: string;
  type: string;
  description?: string;
  args?: GraphQLArgument[];
  isDeprecated: boolean;
  deprecationReason?: string;
}

export interface GraphQLArgument {
  name: string;
  type: string;
  description?: string;
  defaultValue?: any;
}

export interface GraphQLEnumValue {
  name: string;
  description?: string;
  isDeprecated: boolean;
  deprecationReason?: string;
}

export interface GraphQLQuery {
  query: string;
  variables?: Record<string, any>;
  operationName?: string;
}

export interface GraphQLResponse {
  data?: any;
  errors?: GraphQLError[];
}

export interface GraphQLError {
  message: string;
  locations?: Array<{ line: number; column: number }>;
  path?: string[];
  extensions?: Record<string, any>;
}

// ============================================================================
// SDK Types
// ============================================================================

export type SDKLanguage =
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'php'
  | 'ruby'
  | 'go'
  | 'java'
  | 'dotnet';

export interface SDK {
  language: SDKLanguage;
  name: string;
  version: string;
  description: string;
  packageManager: string;
  installCommand: string;
  repository: {
    url: string;
    stars: number;
    issues: number;
  };
  documentation: {
    url: string;
    quickStart: string;
  };
  features: string[];
  requirements: string[];
  examples: SDKExample[];
  downloadUrl?: string;
  size?: string;
}

export interface SDKExample {
  title: string;
  description: string;
  code: string;
  language: SDKLanguage;
}

// ============================================================================
// Webhook Types
// ============================================================================

export type WebhookEventType =
  | 'keyword.created'
  | 'keyword.updated'
  | 'keyword.deleted'
  | 'ranking.updated'
  | 'audit.completed'
  | 'backlink.discovered'
  | 'backlink.lost'
  | 'project.created'
  | 'project.updated'
  | 'alert.triggered'
  | 'report.generated'
  | 'subscription.updated'
  | 'user.created';

export interface WebhookPayload {
  eventType: WebhookEventType;
  data: Record<string, any>;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface WebhookTest {
  url: string;
  method: 'POST' | 'PUT';
  eventType: WebhookEventType;
  headers: Record<string, string>;
  payload: WebhookPayload;
}

export interface WebhookTestResponse {
  success: boolean;
  statusCode: number;
  headers: Record<string, string>;
  body: any;
  responseTime: number;
  error?: string;
}

export interface WebhookHistory {
  id: string;
  url: string;
  eventType: WebhookEventType;
  request: {
    headers: Record<string, string>;
    payload: WebhookPayload;
  };
  response: {
    statusCode: number;
    headers: Record<string, string>;
    body: any;
    responseTime: number;
  };
  success: boolean;
  error?: string;
  timestamp: Date;
}

// ============================================================================
// API Usage Types
// ============================================================================

export interface APIUsageMetrics {
  period: UsagePeriod;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  successRate: number;
  averageLatency: number;
  medianLatency: number;
  p95Latency: number;
  p99Latency: number;
  totalDataTransferred: number;
  requestsByMethod: Record<HTTPMethod, number>;
  requestsByStatusCode: Record<string, number>;
  requestsByEndpoint: EndpointUsage[];
  requestsOverTime: TimeSeriesData[];
  errorRate: number;
  rateLimitHits: number;
}

export interface EndpointUsage {
  endpoint: string;
  method: HTTPMethod;
  requests: number;
  averageLatency: number;
  successRate: number;
  errors: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
  label?: string;
}

export type UsagePeriod = '24h' | '7d' | '30d' | '90d' | 'custom';

export interface CustomPeriod {
  startDate: Date;
  endDate: Date;
}

export interface UsageFilter {
  period: UsagePeriod;
  customPeriod?: CustomPeriod;
  apiKeyId?: string;
  endpoint?: string;
  method?: HTTPMethod;
  statusCode?: number;
}

export interface APIError {
  timestamp: Date;
  endpoint: string;
  method: HTTPMethod;
  statusCode: number;
  errorMessage: string;
  requestId: string;
  apiKeyId?: string;
  latency: number;
}

// ============================================================================
// Code Snippet Types
// ============================================================================

export type CodeLanguage =
  | 'curl'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'php'
  | 'ruby'
  | 'go'
  | 'java'
  | 'csharp'
  | 'bash'
  | 'shell';

export interface CodeSnippet {
  language: CodeLanguage;
  code: string;
  title?: string;
  description?: string;
}

export interface CodeSnippetConfig {
  endpoint: string;
  method: HTTPMethod;
  parameters?: Record<string, any>;
  body?: any;
  headers?: Record<string, string>;
  authType: 'api-key' | 'bearer-token';
  language: CodeLanguage;
}

// ============================================================================
// Rate Limit Types
// ============================================================================

export interface RateLimitStatus {
  limit: number;
  remaining: number;
  reset: Date;
  window: string;
  percentage: number;
}

export interface RateLimitInfo {
  hourly: RateLimitStatus;
  daily: RateLimitStatus;
  monthly: RateLimitStatus;
}

// ============================================================================
// Authentication Types
// ============================================================================

export type AuthType = 'api-key' | 'bearer-token' | 'oauth2' | 'basic';

export interface AuthConfig {
  type: AuthType;
  apiKey?: string;
  bearerToken?: string;
  username?: string;
  password?: string;
  oauth2Config?: {
    clientId: string;
    clientSecret: string;
    tokenUrl: string;
    scope: string[];
  };
}

// ============================================================================
// Export Types
// ============================================================================

export interface ExportConfig {
  format: 'json' | 'csv' | 'xlsx' | 'pdf';
  filename: string;
  includeMetadata: boolean;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

// ============================================================================
// Utility Types
// ============================================================================

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    requestId: string;
    timestamp: Date;
    version: string;
  };
}
