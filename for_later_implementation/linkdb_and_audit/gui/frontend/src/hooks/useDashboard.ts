import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '@services/dashboard';

/**
 * Get dashboard metrics
 * 
 * Auto-refetches every 5 minutes to keep data fresh
 * 
 * @returns React Query result with dashboard metrics
 */
export const useDashboardMetrics = () => {
  return useQuery({
    queryKey: ['dashboard', 'metrics'],
    queryFn: () => dashboardService.getMetrics(),
    staleTime: 2 * 60 * 1000, // 2 minutes (more frequent for dashboard)
    refetchInterval: 5 * 60 * 1000, // Auto-refetch every 5 minutes
    retry: 2,
  });
};

/**
 * Get activity feed
 * 
 * @param limit - Number of activity items to fetch (default: 10)
 * @returns React Query result with activity items
 */
export const useActivity = (limit: number = 10) => {
  return useQuery({
    queryKey: ['dashboard', 'activity', limit],
    queryFn: () => dashboardService.getActivity(limit),
    staleTime: 1 * 60 * 1000, // 1 minute (fresh for activity)
    refetchInterval: 2 * 60 * 1000, // Auto-refetch every 2 minutes
  });
};

/**
 * Get top publishers
 * 
 * @param params - Query parameters (limit)
 * @returns React Query result with top publishers
 */
export const useTopPublishers = (params: { limit?: number } = {}) => {
  return useQuery({
    queryKey: ['dashboard', 'top-publishers', params.limit || 10],
    queryFn: () => dashboardService.getTopPublishers(params.limit || 10),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Get recent activity
 * 
 * @param params - Query parameters (limit)
 * @returns React Query result with recent activity
 */
export const useRecentActivity = (params: { limit?: number } = {}) => {
  return useQuery({
    queryKey: ['dashboard', 'recent-activity', params.limit || 8],
    queryFn: () => dashboardService.getActivity(params.limit || 8),
    staleTime: 1 * 60 * 1000, // 1 minute (fresh for activity)
    refetchInterval: 2 * 60 * 1000, // Auto-refetch every 2 minutes
  });
};

/**
 * Get customer health data
 * 
 * @param params - Query parameters (limit)
 * @returns React Query result with customer health data
 */
export const useCustomerHealth = (params: { limit?: number } = {}) => {
  return useQuery({
    queryKey: ['dashboard', 'customer-health', params.limit || 5],
    queryFn: async () => {
      // Mock data for now - will be replaced with real API
      return [
        {
          customer_id: 117,
          brand: 'Acme Corp',
          health_score: 92,
          health_status: 'excellent' as const,
          total_links: 1245,
          growth_rate: 15.3,
          trend: 'up' as const,
        },
        {
          customer_id: 118,
          brand: 'TechStart Inc',
          health_score: 78,
          health_status: 'good' as const,
          total_links: 856,
          growth_rate: 8.7,
          trend: 'up' as const,
        },
        {
          customer_id: 119,
          brand: 'Global Solutions',
          health_score: 65,
          health_status: 'fair' as const,
          total_links: 432,
          growth_rate: -2.1,
          trend: 'down' as const,
        },
        {
          customer_id: 120,
          brand: 'Digital Agency',
          health_score: 88,
          health_status: 'excellent' as const,
          total_links: 2134,
          growth_rate: 22.4,
          trend: 'up' as const,
        },
        {
          customer_id: 121,
          brand: 'E-Commerce Pro',
          health_score: 72,
          health_status: 'good' as const,
          total_links: 678,
          growth_rate: 5.2,
          trend: 'stable' as const,
        },
      ].slice(0, params.limit || 5);
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Get growth data for chart
 * 
 * @param params - Query parameters (months)
 * @returns React Query result with growth data
 */
export const useGrowthData = (params: { months?: number } = {}) => {
  return useQuery({
    queryKey: ['dashboard', 'growth-data', params.months || 12],
    queryFn: async () => {
      // Mock data for now - will be replaced with real API
      const months = params.months || 12;
      const data = [];
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      let cumulative = 5000;
      for (let i = 0; i < months; i++) {
        const newLinks = Math.floor(Math.random() * 300) + 150;
        cumulative += newLinks;
        data.push({
          month: monthNames[i % 12],
          new_links: newLinks,
          cumulative: cumulative,
        });
      }
      
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};
