/**
 * Dashboard Page
 * 
 * Main dashboard showing key performance indicators and top performers.
 * Filters data based on selected project/customer.
 * 
 * @page
 * @example
 * ```tsx
 * <Dashboard selectedProject={selectedProject} />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Dashboard Page specification
 */

import { useMemo } from 'react';
import Card from '../common/Card';
import KPICard from '../common/KPICard';
import Table from '../common/Table';
import InsightsPanel from '../ai/InsightsPanel';
import { Project } from '../common/ProjectSelector';
import { filterByProject, sumByProject, countByProject } from '../../utils/dataFilters';

interface DashboardProps {
  /** Currently selected project for filtering data */
  selectedProject?: Project | null;
}

export default function Dashboard({ selectedProject }: DashboardProps) {
  /**
   * Mock KPI Data
   * In production, this would come from API/state management
   */
  const kpiData = {
    totalCustomers: 47,
    totalLinks: 3847,
    averageHealth: 78
  };
  
  /**
   * Top Performers Data
   * Shows top 5 customers by link count
   * Each includes customer_name for filtering
   */
  const topPerformers = [
    { 
      rank: 1,
      customer_id: 'techstartup-com',
      customer_name: 'techstartup.com',
      customer: 'techstartup.com', 
      brand: 'Tech Startup AB',
      links: 342,
      health: 85 
    },
    { 
      rank: 2,
      customer_id: 'designagency-se',
      customer_name: 'designagency.se',
      customer: 'designagency.se', 
      brand: 'Design Agency',
      links: 287,
      health: 82 
    },
    { 
      rank: 3,
      customer_id: 'ecommerce-shop-com',
      customer_name: 'ecommerce-shop.com',
      customer: 'ecommerce-shop.com', 
      brand: 'E-commerce Shop',
      links: 256,
      health: 78 
    },
    { 
      rank: 4,
      customer_id: 'consultingfirm-se',
      customer_name: 'consultingfirm.se',
      customer: 'consultingfirm.se', 
      brand: 'Consulting Firm',
      links: 198,
      health: 72 
    },
    { 
      rank: 5,
      customer_id: 'softwarecompany-com',
      customer_name: 'softwarecompany.com',
      customer: 'softwarecompany.com', 
      brand: 'Software Company',
      links: 176,
      health: 88 
    }
  ];
  
  /**
   * AI Insights
   * Generated insights about overall performance
   */
  const insights = [
    'Overall health score improved by 12% this month - great progress!',
    '5 customers have broken links that need attention',
    'Tech Startup AB gained 23 new backlinks this week',
    'Average link quality is trending upward across all customers'
  ];
  
  /**
   * Table Columns Configuration
   */
  const columns = [
    { 
      key: 'rank', 
      label: 'Rank',
      render: (value: number) => (
        <span className="font-medium text-gray-700 dark:text-gray-300">
          #{value}
        </span>
      )
    },
    { 
      key: 'customer', 
      label: 'Customer',
      render: (value: string, row: any) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-gray-100">
            {value}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {row.brand}
          </div>
        </div>
      )
    },
    { 
      key: 'links', 
      label: 'Links',
      render: (value: number) => (
        <span className="font-medium text-gray-900 dark:text-gray-100">
          {value.toLocaleString()}
        </span>
      )
    },
    { 
      key: 'health', 
      label: 'Health Score',
      render: (value: number) => {
        const getScoreColor = (score: number) => {
          if (score <= 50) return 'text-red-500';
          if (score <= 75) return 'text-yellow-500';
          return 'text-green-500';
        };
        
        return (
          <span className={`font-semibold ${getScoreColor(value)}`}>
            {value}
          </span>
        );
      }
    }
  ];
  
  /**
   * Filtered Data
   * Based on selected project
   */
  const filteredTopPerformers = useMemo(() => {
    if (!selectedProject) return topPerformers;
    return filterByProject(topPerformers, selectedProject);
  }, [selectedProject, topPerformers]);
  
  const filteredKPIs = useMemo(() => {
    if (!selectedProject || selectedProject.isViewAll) return kpiData;
    
    const count = countByProject(topPerformers, selectedProject);
    const totalLinks = sumByProject(topPerformers, selectedProject, 'links');
    const totalHealth = sumByProject(topPerformers, selectedProject, 'health');
    
    return {
      totalCustomers: count,
      totalLinks: totalLinks,
      averageHealth: count > 0 ? Math.round(totalHealth / count) : 0
    };
  }, [selectedProject]);
  
  return (
    <div>
      {/* Page Title - 30px Bold, 24px margin-bottom */}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">
        Dashboard
      </h1>
      
      {/* KPI Cards Row - 3 columns grid, 24px gap */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Total Customers KPI */}
        <KPICard
          label="Total Customers"
          value={filteredKPIs.totalCustomers}
          icon="👥"
          subtitle="Active clients"
        />
        
        {/* Total Links KPI */}
        <KPICard
          label="Total Links"
          value={filteredKPIs.totalLinks.toLocaleString()}
          icon="🔗"
          subtitle="Across all customers"
        />
        
        {/* Average Health KPI with Gauge */}
        <KPICard
          label="Average Health"
          value={filteredKPIs.averageHealth}
          healthScore={filteredKPIs.averageHealth}
          subtitle="Overall score"
        />
      </div>
      
      {/* Main Content Grid - 2/3 + 1/3 layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Performers Table - 2 columns span */}
        <div className="lg:col-span-2">
          <Card title="Top Performers">
            <Table 
              columns={columns} 
              data={filteredTopPerformers}
            />
          </Card>
        </div>
        
        {/* AI Insights Panel - 1 column */}
        <div>
          <InsightsPanel
            title="AI Insights"
            insights={insights}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Layout Structure:
 * 
 * 1. Page Title:
 *    - "Dashboard" ✓
 *    - Font: 30px (text-3xl), Bold (font-bold) ✓
 *    - Margin-bottom: 24px (mb-6) ✓
 * 
 * 2. KPI Cards Row:
 *    - Grid: 3 columns (1 on mobile) ✓
 *    - Gap: 24px (gap-6) ✓
 *    - Cards:
 *      a. Total Customers ✓
 *      b. Total Links ✓
 *      c. Average Health (with gauge) ✓
 * 
 * 3. Top Performers Table Card:
 *    - Full width (with insights panel on large screens) ✓
 *    - Margin-top: 24px (mb-6 on previous element) ✓
 *    - Contains table with:
 *      - Rank ✓
 *      - Customer name ✓
 *      - Links count ✓
 *      - Health Score (bonus) ✓
 * 
 * Additional Features:
 * - AI Insights panel (bonus) ✓
 * - Responsive grid layout ✓
 * - Mock data included ✓
 * - Number formatting ✓
 * - Color-coded health scores ✓
 * - Brand names in table ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. With Real Data:
 * ```tsx
 * function DashboardPage() {
 *   const { data, loading } = useDashboardData();
 *   
 *   if (loading) return <LoadingSpinner />;
 *   
 *   return <Dashboard data={data} />;
 * }
 * ```
 * 
 * 2. With State Management:
 * ```tsx
 * function DashboardPage() {
 *   const kpiData = useSelector(selectKPIData);
 *   const topPerformers = useSelector(selectTopPerformers);
 *   const insights = useSelector(selectAIInsights);
 *   
 *   return (
 *     <Dashboard 
 *       kpiData={kpiData}
 *       topPerformers={topPerformers}
 *       insights={insights}
 *     />
 *   );
 * }
 * ```
 * 
 * 3. With Navigation:
 * ```tsx
 * function DashboardPage() {
 *   const navigate = useNavigate();
 *   
 *   const handleCustomerClick = (customer: string) => {
 *     navigate(`/customers/${customer}`);
 *   };
 *   
 *   return <Dashboard onCustomerClick={handleCustomerClick} />;
 * }
 * ```
 */