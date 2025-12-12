/**
 * Core API response types matching backend
 * 
 * IMPORTANT: These types MUST match backend response format exactly
 */

/**
 * Paginated response wrapper
 * Used by all list endpoints in backend
 */
export interface PaginatedResponse<T> {
  items: T[];           // Lista av items
  total: number;        // Totalt antal items
  page: number;         // Nuvarande sida (1-indexed)
  page_size: number;    // Items per sida
  total_pages: number;  // Totalt antal sidor
  has_next: boolean;    // Finns nästa sida?
  has_prev: boolean;    // Finns föregående sida?
}

/**
 * Pagination parameters for API requests
 */
export interface PaginationParams {
  page?: number;        // Page number (default: 1)
  page_size?: number;   // Items per page (default: 50)
}

/**
 * Date range filter parameters
 * Backend expects YYYY-MM format
 */
export interface DateRangeFilter {
  from_date?: string;   // YYYY-MM format (e.g., "2024-01")
  to_date?: string;     // YYYY-MM format (e.g., "2024-12")
}

/**
 * Sorting parameters
 */
export interface SortParams {
  sort_by?: string;         // Field to sort by
  sort_order?: 'asc' | 'desc';  // Sort direction
}

/**
 * Search parameters
 */
export interface SearchParams {
  search?: string;      // Search term
}

/**
 * Combined filter parameters
 * Includes pagination, date range, sorting, and search
 */
export type FilterParams = PaginationParams & DateRangeFilter & SortParams & SearchParams;

/**
 * API Error response
 */
export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string[]>;
}

/**
 * API Success response (generic)
 */
export interface ApiResponse<T> {
  data: T;
  message?: string;
}
