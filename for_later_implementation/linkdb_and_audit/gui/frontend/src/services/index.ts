/**
 * Central export point for all API services
 * 
 * Import usage examples:
 * import { customerService, linksService } from '@services';
 * import { api } from '@services/api';
 */

export { api } from './api';
export { customerService } from './customers';
export { linksService } from './links';
export { dashboardService } from './dashboard';
export { analysisService } from './analysis';

// Export as default object for convenience
export default {
  api,
  customers: customerService,
  links: linksService,
  dashboard: dashboardService,
  analysis: analysisService,
} as const;
