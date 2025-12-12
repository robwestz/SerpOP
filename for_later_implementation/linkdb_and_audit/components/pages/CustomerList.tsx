/**
 * Customer List Page
 * 
 * Displays a searchable list of all customers with their key metrics.
 * Allows navigation to individual customer analysis pages.
 * Filters data based on selected project.
 * 
 * @page
 * @example
 * ```tsx
 * <CustomerList onCustomerClick={handleCustomerClick} selectedProject={selectedProject} />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Customer List Page specification
 */

import { useState, useMemo } from 'react';
import { Search, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
import Card from '../common/Card';
import Input from '../common/Input';
import Table from '../common/Table';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { Project } from '../common/ProjectSelector';
import { filterByProject, domainToId } from '../../utils/dataFilters';

interface Customer {
  customer_id?: string;
  customer_name?: string;
  domain: string;
  brand: string;
  links: number;
  health: number;
  status: 'active' | 'warning' | 'danger';
}

interface CustomerListProps {
  /** Handler called when a customer row is clicked */
  onCustomerClick: (customer: Customer) => void;
  /** Currently selected project for filtering */
  selectedProject?: Project | null;
}

export default function CustomerList({ onCustomerClick, selectedProject }: CustomerListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  
  /**
   * Mock Customer Data
   * In production, this would come from API/state management
   * Now includes customer_id and customer_name for filtering
   */
  const customers: Customer[] = [
    { 
      customer_id: 'techstartup-com',
      customer_name: 'techstartup.com',
      domain: 'techstartup.com', 
      brand: 'Tech Startup AB', 
      links: 342, 
      health: 85, 
      status: 'active' 
    },
    { 
      customer_id: 'designagency-se',
      customer_name: 'designagency.se',
      domain: 'designagency.se', 
      brand: 'Design Agency', 
      links: 287, 
      health: 82, 
      status: 'active' 
    },
    { 
      customer_id: 'ecommerce-shop-com',
      customer_name: 'ecommerce-shop.com',
      domain: 'ecommerce-shop.com', 
      brand: 'E-Commerce Shop', 
      links: 256, 
      health: 92, 
      status: 'active' 
    },
    { 
      customer_id: 'consultingfirm-se',
      customer_name: 'consultingfirm.se',
      domain: 'consultingfirm.se', 
      brand: 'Consulting Firm', 
      links: 198, 
      health: 65, 
      status: 'warning' 
    },
    { 
      customer_id: 'softwarecompany-com',
      customer_name: 'softwarecompany.com',
      domain: 'softwarecompany.com', 
      brand: 'Software Company', 
      links: 176, 
      health: 71, 
      status: 'active' 
    },
    { 
      customer_id: 'marketingagency-se',
      customer_name: 'marketingagency.se',
      domain: 'marketingagency.se', 
      brand: 'Marketing Agency', 
      links: 154, 
      health: 88, 
      status: 'active' 
    },
    { 
      customer_id: 'financialservices-com',
      customer_name: 'financialservices.com',
      domain: 'financialservices.com', 
      brand: 'Financial Services Ltd', 
      links: 143, 
      health: 45, 
      status: 'danger' 
    },
    { 
      customer_id: 'healthtech-se',
      customer_name: 'healthtech.se',
      domain: 'healthtech.se', 
      brand: 'Health Tech AB', 
      links: 132, 
      health: 79, 
      status: 'active' 
    },
    { 
      customer_id: 'fashionbrand-com',
      customer_name: 'fashionbrand.com',
      domain: 'fashionbrand.com', 
      brand: 'Fashion Brand Inc', 
      links: 121, 
      health: 76, 
      status: 'active' 
    },
    { 
      customer_id: 'travelagency-se',
      customer_name: 'travelagency.se',
      domain: 'travelagency.se', 
      brand: 'Travel Agency', 
      links: 108, 
      health: 58, 
      status: 'warning' 
    },
    { 
      customer_id: 'fooddelivery-com',
      customer_name: 'fooddelivery.com',
      domain: 'fooddelivery.com', 
      brand: 'Food Delivery Service', 
      links: 97, 
      health: 83, 
      status: 'active' 
    },
    { 
      customer_id: 'educationplatform-se',
      customer_name: 'educationplatform.se',
      domain: 'educationplatform.se', 
      brand: 'Education Platform', 
      links: 89, 
      health: 91, 
      status: 'active' 
    },
    { 
      customer_id: 'realestate-com',
      customer_name: 'realestate.com',
      domain: 'realestate.com', 
      brand: 'Real Estate Group', 
      links: 76, 
      health: 38, 
      status: 'danger' 
    },
    { 
      customer_id: 'automotive-se',
      customer_name: 'automotive.se',
      domain: 'automotive.se', 
      brand: 'Automotive Company', 
      links: 64, 
      health: 72, 
      status: 'active' 
    },
    { 
      customer_id: 'sportsgear-com',
      customer_name: 'sportsgear.com',
      domain: 'sportsgear.com', 
      brand: 'Sports Gear Shop', 
      links: 52, 
      health: 81, 
      status: 'active' 
    }
  ];
  
  /**
   * Filter customers based on search query
   * Searches in both domain and brand name
   */
  const filteredCustomers = customers.filter(customer =>
    customer.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
    customer.brand.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  /**
   * Further filter customers based on selected project
   */
  const projectFilteredCustomers = useMemo(() => {
    if (!selectedProject) return filteredCustomers;
    return filterByProject(filteredCustomers, selectedProject);
  }, [filteredCustomers, selectedProject]);
  
  /**
   * Table Columns Configuration
   */
  const columns = [
    { 
      key: 'domain', 
      label: 'Customer',
      render: (value: string, row: Customer) => (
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
          <div className="flex items-center gap-2">
            <span className={`font-semibold ${getScoreColor(value)}`}>
              {value}
            </span>
          </div>
        );
      }
    },
    { 
      key: 'status', 
      label: 'Status',
      render: (value: string) => {
        const variantMap: { [key: string]: 'success' | 'warning' | 'danger' } = {
          active: 'success',
          warning: 'warning',
          danger: 'danger'
        };
        
        const labelMap: { [key: string]: string } = {
          active: 'Active',
          warning: 'Warning',
          danger: 'Critical'
        };
        
        return (
          <Badge variant={variantMap[value]}>
            {labelMap[value]}
          </Badge>
        );
      }
    }
  ];
  
  return (
    <div>
      {/* Page Title - 30px Bold, 24px margin-bottom */}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">
        Customers
      </h1>
      
      {/* Search Card - Full width, 24px margin-bottom */}
      <Card className="mb-6">
        <div className="relative">
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
            <Search className="w-5 h-5" />
          </div>
          <Input
            type="text"
            placeholder="Search customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </Card>
      
      {/* Customers Table Card - Full width */}
      <Card>
        {projectFilteredCustomers.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="No customers found"
            message={
              searchQuery 
                ? `No customers match "${searchQuery}"`
                : "No customers available"
            }
          />
        ) : (
          <>
            <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
              Showing {projectFilteredCustomers.length} of {customers.length} customers
            </div>
            <Table 
              columns={columns} 
              data={projectFilteredCustomers}
              onRowClick={onCustomerClick}
            />
          </>
        )}
      </Card>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Layout Structure:
 * 
 * 1. Page Title:
 *    - "Customers" ✓
 *    - Font: 30px (text-3xl), Bold (font-bold) ✓
 *    - Margin-bottom: 24px (mb-6) ✓
 * 
 * 2. Search Card:
 *    - Full width ✓
 *    - Contains search input ✓
 *    - Placeholder: "Search customers..." ✓
 *    - Margin-bottom: 24px (mb-6) ✓
 * 
 * 3. Customers Table Card:
 *    - Full width ✓
 *    - Columns:
 *      - Customer (domain) ✓
 *      - Brand ✓ (displayed as subtitle under domain)
 *      - Links (count) ✓
 *      - Health Score (number) ✓
 *      - Status (badge) ✓
 * 
 * Additional Features:
 * - Search icon in input (bonus) ✓
 * - Empty state handling ✓
 * - Result count display ✓
 * - Color-coded health scores ✓
 * - Number formatting ✓
 * - Brand as subtitle (better UX) ✓
 * - Clickable rows for navigation ✓
 * - 15 mock customers ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Basic Usage:
 * ```tsx
 * function CustomersPage() {
 *   const navigate = useNavigate();
 *   
 *   const handleCustomerClick = (customer) => {
 *     navigate(`/customers/${customer.domain}`);
 *   };
 *   
 *   return <CustomerList onCustomerClick={handleCustomerClick} />;
 * }
 * ```
 * 
 * 2. With Real Data:
 * ```tsx
 * function CustomersPage() {
 *   const { data: customers, loading } = useCustomers();
 *   
 *   if (loading) return <LoadingSpinner />;
 *   
 *   return <CustomerList customers={customers} onCustomerClick={...} />;
 * }
 * ```
 * 
 * 3. With State Management:
 * ```tsx
 * function CustomersPage() {
 *   const dispatch = useDispatch();
 *   const customers = useSelector(selectCustomers);
 *   
 *   const handleCustomerClick = (customer) => {
 *     dispatch(setSelectedCustomer(customer));
 *     dispatch(navigate('customer-analysis'));
 *   };
 *   
 *   return <CustomerList customers={customers} onCustomerClick={handleCustomerClick} />;
 * }
 * ```
 * 
 * 4. With URL Search Params:
 * ```tsx
 * function CustomersPage() {
 *   const [searchParams, setSearchParams] = useSearchParams();
 *   const searchQuery = searchParams.get('q') || '';
 *   
 *   const handleSearch = (query: string) => {
 *     setSearchParams(query ? { q: query } : {});
 *   };
 *   
 *   return <CustomerList searchQuery={searchQuery} onSearch={handleSearch} />;
 * }
 * ```
 */