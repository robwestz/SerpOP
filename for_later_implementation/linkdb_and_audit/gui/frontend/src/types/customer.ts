/**
 * Customer model - matches backend Customer table
 */
export interface Customer {
  customer_id: number;      // Primary key (NOT id!)
  canonical_root: string;   // Domain (e.g., "example.com")
  domain: string;           // Alias for canonical_root (for display)
  brand: string;            // Brand name (e.g., "Example Brand")
  total_links: number;      // Total number of backlinks
  status?: 'active' | 'inactive';  // Customer status
  created_at?: string;      // ISO date string
  updated_at?: string;      // ISO date string
}

/**
 * Customer filters for list page
 */
export interface CustomerFilters {
  search?: string;          // Search by brand or domain
  status?: string;          // Filter by status (active, inactive)
  date_from?: string;       // ISO date string
  date_to?: string;         // ISO date string
}

/**
 * Customer statistics response
 * GET /api/v1/customers/{id}/stats
 */
export interface CustomerStats {
  customer_id: number;
  total_links: number;
  total_publishers: number;  // Updated from unique_publishers
  total_domains: number;     // Added
  avg_quality: number;       // Added (0-100)
  growth_rate: number;       // Added (percentage)
  last_link_date: string;    // Added
  date_range?: {
    first_published: string;  // ISO date string (YYYY-MM-DD)
    last_published: string;   // ISO date string (YYYY-MM-DD)
  };
  avg_links_per_month?: number;
}

/**
 * Extended customer with UI-specific fields
 * Used in customer list display
 */
export interface CustomerListItem extends Customer {
  health?: number;          // Health score (0-100)
  status?: 'active' | 'warning' | 'danger';  // Status indicator
  last_activity?: string;   // ISO date string
}

/**
 * Customer creation/update payload
 */
export interface CustomerPayload {
  canonical_root: string;
  brand: string;
}