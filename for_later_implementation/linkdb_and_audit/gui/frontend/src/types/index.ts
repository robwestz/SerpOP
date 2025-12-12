/**
 * Central export point for all TypeScript types
 * 
 * Import usage examples:
 * import type { Customer, Link, PaginatedResponse } from '@types';
 * import { useCustomers } from '@hooks/useCustomers';
 */

// Export all types from sub-modules
export * from './api';
export * from './customer';
export * from './link';
export * from './analysis';
export * from './dashboard';

// Re-export commonly used types for convenience
export type {
  // API
  PaginatedResponse,
  PaginationParams,
  DateRangeFilter,
  FilterParams,
  ApiError,
  ApiResponse,
} from './api';

export type {
  // Customer
  Customer,
  CustomerStats,
  CustomerFilters,
  CustomerListItem,
  CustomerPayload,
} from './customer';

export type {
  // Link
  Link,
  LinkFilters,
  LinkStats,
  LinkPayload,
  LinkUpdatePayload,
} from './link';

export type {
  // Analysis
  CustomerAnalysis,
  GrowthData,
  TopPublisher,
  TopAnchor,
  TopTarget,
  AnchorDistribution,
  DomainQuality,
  TemporalPattern,
  LinkVelocity,
  PeriodComparison,
} from './analysis';

export type {
  // Dashboard
  DashboardMetrics,
  ActivityItem,
  QuickStat,
  TopPerformer,
  SystemHealth,
} from './dashboard';