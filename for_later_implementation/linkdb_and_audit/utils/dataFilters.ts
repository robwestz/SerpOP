/**
 * Data Filtering Utilities
 * 
 * Provides utilities for filtering data based on selected project/customer.
 * In the database, customers are identified by:
 * - customer_id (primary identifier)
 * - customer_name (synonym - usually domain name)
 * 
 * These are synonyms and do not duplicate if both are present.
 * customer_name connected to customer_id = customer_id
 */

import { Project } from '../components/common/ProjectSelector';

/**
 * Data item with customer identification
 */
export interface CustomerData {
  customer_id?: string;
  customer_name?: string;
  [key: string]: any; // Allow other properties
}

/**
 * Checks if a data item belongs to the selected project/customer
 * 
 * @param item - Data item with customer_id and/or customer_name
 * @param selectedProject - Currently selected project
 * @returns true if item should be included in filtered results
 */
export function matchesSelectedProject(
  item: CustomerData,
  selectedProject: Project | null
): boolean {
  // If no project selected or "View All", include everything
  if (!selectedProject || selectedProject.isViewAll) {
    return true;
  }
  
  // Match by customer_id if available
  if (item.customer_id && selectedProject.id === item.customer_id) {
    return true;
  }
  
  // Match by customer_name (domain) if available
  if (item.customer_name && selectedProject.domain === item.customer_name) {
    return true;
  }
  
  // Also check if customer_name matches project id (for backwards compat)
  if (item.customer_name && selectedProject.id === item.customer_name.replace(/\./g, '-')) {
    return true;
  }
  
  return false;
}

/**
 * Filters an array of data items based on selected project
 * 
 * @param data - Array of data items
 * @param selectedProject - Currently selected project
 * @returns Filtered array
 */
export function filterByProject<T extends CustomerData>(
  data: T[],
  selectedProject: Project | null
): T[] {
  // If "View All" or no selection, return everything
  if (!selectedProject || selectedProject.isViewAll) {
    return data;
  }
  
  // Filter items that match the selected project
  return data.filter(item => matchesSelectedProject(item, selectedProject));
}

/**
 * Aggregates numeric values from filtered data
 * 
 * @param data - Array of data items
 * @param selectedProject - Currently selected project
 * @param key - Property key to sum
 * @returns Sum of values
 */
export function sumByProject<T extends CustomerData>(
  data: T[],
  selectedProject: Project | null,
  key: keyof T
): number {
  const filtered = filterByProject(data, selectedProject);
  return filtered.reduce((sum, item) => {
    const value = item[key];
    return sum + (typeof value === 'number' ? value : 0);
  }, 0);
}

/**
 * Counts items for selected project
 * 
 * @param data - Array of data items
 * @param selectedProject - Currently selected project
 * @returns Count of filtered items
 */
export function countByProject<T extends CustomerData>(
  data: T[],
  selectedProject: Project | null
): number {
  return filterByProject(data, selectedProject).length;
}

/**
 * Gets unique values from filtered data
 * 
 * @param data - Array of data items
 * @param selectedProject - Currently selected project
 * @param key - Property key to get unique values from
 * @returns Array of unique values
 */
export function uniqueByProject<T extends CustomerData>(
  data: T[],
  selectedProject: Project | null,
  key: keyof T
): any[] {
  const filtered = filterByProject(data, selectedProject);
  const values = filtered.map(item => item[key]);
  return Array.from(new Set(values));
}

/**
 * Helper to create customer identifier from domain
 * Converts domain (techstartup.com) to ID (techstartup-com)
 * 
 * @param domain - Domain name
 * @returns Customer ID
 */
export function domainToId(domain: string): string {
  return domain.replace(/\./g, '-');
}

/**
 * Helper to create domain from customer ID
 * Converts ID (techstartup-com) to domain (techstartup.com)
 * 
 * @param id - Customer ID
 * @returns Domain name
 */
export function idToDomain(id: string): string {
  return id.replace(/-/g, '.');
}
