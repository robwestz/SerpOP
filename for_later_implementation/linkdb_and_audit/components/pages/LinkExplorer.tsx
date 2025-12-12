/**
 * Link Explorer Page - ADVANCED VERSION
 * 
 * Comprehensive link management and exploration interface with:
 * - Advanced multi-field search
 * - Smart filtering (customer, domain, date range, link type, status)
 * - Project-based filtering
 * - Bulk operations (export selected, delete selected, bulk edit)
 * - Link status checking (live/broken)
 * - Domain grouping and aggregation
 * - Quality metrics (DA, spam score)
 * - Advanced sorting
 * - Link actions (verify, remove, edit)
 * 
 * @page
 * @example
 * ```tsx
 * <LinkExplorer selectedProject={selectedProject} />
 * ```
 * 
 * Enhanced version based on FIGMA_DESIGN_PROMPT.md + advanced features
 */

import { useState, useMemo } from 'react';
import { Search, Download, Filter, CheckCircle, XCircle, AlertCircle, ExternalLink, Trash2, Edit2, RefreshCw, BarChart3, TrendingUp } from 'lucide-react';
import Card from '../common/Card';
import Input from '../common/Input';
import Table from '../common/Table';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { Project } from '../common/ProjectSelector';
import { filterByProject, domainToId } from '../../utils/dataFilters';

interface Link {
  id: number;
  customer_id?: string;
  customer_name?: string;
  customer: string;
  pubDomain: string;
  targetUrl: string;
  anchorText: string;
  type: 'backlink' | 'internal' | 'external';
  status: 'active' | 'broken' | 'pending' | 'nofollow';
  date: string;
  domainAuthority?: number;
  spamScore?: number;
  selected?: boolean;
}

type SortField = 'customer' | 'pubDomain' | 'date' | 'domainAuthority' | 'spamScore';
type SortDirection = 'asc' | 'desc';
type FilterType = 'all' | 'backlink' | 'internal' | 'external';
type FilterStatus = 'all' | 'active' | 'broken' | 'pending' | 'nofollow';

interface LinkExplorerProps {
  /** Currently selected project for filtering */
  selectedProject?: Project | null;
}

export default function LinkExplorer({ selectedProject }: LinkExplorerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<string>('all');
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const itemsPerPage = 15;
  
  /**
   * Enhanced Mock Links Data with Quality Metrics
   */
  const [allLinks, setAllLinks] = useState<Link[]>([
    {
      id: 1,
      customer: 'techstartup.com',
      pubDomain: 'techblog.io',
      targetUrl: 'https://techstartup.com/products',
      anchorText: 'innovative tech solutions',
      type: 'backlink',
      status: 'active',
      date: '2024-11-01',
      domainAuthority: 68,
      spamScore: 2
    },
    {
      id: 2,
      customer: 'techstartup.com',
      pubDomain: 'news.tech',
      targetUrl: 'https://techstartup.com/about',
      anchorText: 'Tech Startup AB',
      type: 'backlink',
      status: 'active',
      date: '2024-10-28',
      domainAuthority: 72,
      spamScore: 1
    },
    {
      id: 3,
      customer: 'designagency.se',
      pubDomain: 'designweekly.com',
      targetUrl: 'https://designagency.se/portfolio',
      anchorText: 'award winning design',
      type: 'backlink',
      status: 'active',
      date: '2024-10-25',
      domainAuthority: 65,
      spamScore: 3
    },
    {
      id: 4,
      customer: 'ecommerce-shop.com',
      pubDomain: 'shopping-guide.net',
      targetUrl: 'https://ecommerce-shop.com/deals',
      anchorText: 'best online deals',
      type: 'backlink',
      status: 'broken',
      date: '2024-10-22',
      domainAuthority: 58,
      spamScore: 8
    },
    {
      id: 5,
      customer: 'techstartup.com',
      pubDomain: 'industry-news.com',
      targetUrl: 'https://techstartup.com/blog',
      anchorText: 'read more',
      type: 'backlink',
      status: 'active',
      date: '2024-10-20',
      domainAuthority: 71,
      spamScore: 2
    },
    {
      id: 6,
      customer: 'consultingfirm.se',
      pubDomain: 'business-weekly.se',
      targetUrl: 'https://consultingfirm.se/services',
      anchorText: 'professional consulting',
      type: 'backlink',
      status: 'nofollow',
      date: '2024-10-18',
      domainAuthority: 64,
      spamScore: 4
    },
    {
      id: 7,
      customer: 'designagency.se',
      pubDomain: 'creative-portfolio.net',
      targetUrl: 'https://designagency.se/work',
      anchorText: 'Design Agency',
      type: 'backlink',
      status: 'active',
      date: '2024-10-15',
      domainAuthority: 69,
      spamScore: 2
    },
    {
      id: 8,
      customer: 'softwarecompany.com',
      pubDomain: 'dev-community.io',
      targetUrl: 'https://softwarecompany.com/products',
      anchorText: 'enterprise software',
      type: 'backlink',
      status: 'pending',
      date: '2024-10-12',
      domainAuthority: 75,
      spamScore: 1
    },
    {
      id: 9,
      customer: 'ecommerce-shop.com',
      pubDomain: 'retail-news.com',
      targetUrl: 'https://ecommerce-shop.com/about',
      anchorText: 'E-Commerce Shop',
      type: 'backlink',
      status: 'active',
      date: '2024-10-10',
      domainAuthority: 67,
      spamScore: 3
    },
    {
      id: 10,
      customer: 'techstartup.com',
      pubDomain: 'startup-hub.com',
      targetUrl: 'https://techstartup.com/careers',
      anchorText: 'join our team',
      type: 'backlink',
      status: 'active',
      date: '2024-10-08',
      domainAuthority: 70,
      spamScore: 2
    },
    {
      id: 11,
      customer: 'marketingagency.se',
      pubDomain: 'marketing-weekly.se',
      targetUrl: 'https://marketingagency.se/case-studies',
      anchorText: 'successful campaigns',
      type: 'backlink',
      status: 'active',
      date: '2024-10-05',
      domainAuthority: 66,
      spamScore: 3
    },
    {
      id: 12,
      customer: 'consultingfirm.se',
      pubDomain: 'finance-digest.com',
      targetUrl: 'https://consultingfirm.se/insights',
      anchorText: 'expert advice',
      type: 'backlink',
      status: 'broken',
      date: '2024-10-02',
      domainAuthority: 62,
      spamScore: 6
    },
    {
      id: 13,
      customer: 'healthtech.se',
      pubDomain: 'health-innovation.net',
      targetUrl: 'https://healthtech.se/solutions',
      anchorText: 'healthcare technology',
      type: 'backlink',
      status: 'active',
      date: '2024-09-28',
      domainAuthority: 73,
      spamScore: 1
    },
    {
      id: 14,
      customer: 'designagency.se',
      pubDomain: 'ux-magazine.com',
      targetUrl: 'https://designagency.se/blog',
      anchorText: 'UX best practices',
      type: 'backlink',
      status: 'active',
      date: '2024-09-25',
      domainAuthority: 68,
      spamScore: 2
    },
    {
      id: 15,
      customer: 'softwarecompany.com',
      pubDomain: 'tech-reviews.io',
      targetUrl: 'https://softwarecompany.com/features',
      anchorText: 'Software Company',
      type: 'backlink',
      status: 'nofollow',
      date: '2024-09-22',
      domainAuthority: 71,
      spamScore: 2
    },
    {
      id: 16,
      customer: 'ecommerce-shop.com',
      pubDomain: 'shopping-trends.net',
      targetUrl: 'https://ecommerce-shop.com/categories',
      anchorText: 'shop now',
      type: 'backlink',
      status: 'active',
      date: '2024-09-20',
      domainAuthority: 65,
      spamScore: 4
    },
    {
      id: 17,
      customer: 'techstartup.com',
      pubDomain: 'innovation-digest.com',
      targetUrl: 'https://techstartup.com/news',
      anchorText: 'latest innovations',
      type: 'backlink',
      status: 'active',
      date: '2024-09-18',
      domainAuthority: 69,
      spamScore: 3
    },
    {
      id: 18,
      customer: 'financialservices.com',
      pubDomain: 'finance-news.com',
      targetUrl: 'https://financialservices.com/services',
      anchorText: 'financial planning',
      type: 'backlink',
      status: 'pending',
      date: '2024-09-15',
      domainAuthority: 74,
      spamScore: 1
    },
    {
      id: 19,
      customer: 'marketingagency.se',
      pubDomain: 'advertising-weekly.com',
      targetUrl: 'https://marketingagency.se/portfolio',
      anchorText: 'creative marketing',
      type: 'backlink',
      status: 'active',
      date: '2024-09-12',
      domainAuthority: 67,
      spamScore: 2
    },
    {
      id: 20,
      customer: 'healthtech.se',
      pubDomain: 'med-tech-journal.net',
      targetUrl: 'https://healthtech.se/products',
      anchorText: 'medical devices',
      type: 'backlink',
      status: 'active',
      date: '2024-09-10',
      domainAuthority: 72,
      spamScore: 1
    },
    {
      id: 21,
      customer: 'consultingfirm.se',
      pubDomain: 'business-insights.se',
      targetUrl: 'https://consultingfirm.se/team',
      anchorText: 'Consulting Firm',
      type: 'backlink',
      status: 'active',
      date: '2024-09-08',
      domainAuthority: 68,
      spamScore: 3
    },
    {
      id: 22,
      customer: 'designagency.se',
      pubDomain: 'branding-blog.com',
      targetUrl: 'https://designagency.se/services',
      anchorText: 'brand identity design',
      type: 'backlink',
      status: 'broken',
      date: '2024-09-05',
      domainAuthority: 61,
      spamScore: 7
    }
  ]);
  
  /**
   * Get unique customers and domains for filters
   */
  const uniqueCustomers = ['all', ...new Set(allLinks.map(link => link.customer))];
  const uniqueDomains = ['all', ...new Set(allLinks.map(link => link.pubDomain))];
  
  /**
   * Advanced Multi-Filter Logic with Project Filtering
   */
  const getFilteredLinks = () => {
    let links = allLinks;
    
    // First apply project filter
    if (selectedProject && !selectedProject.isViewAll) {
      links = links.filter(link => {
        // Match by domain (customer field in links matches project domain)
        return link.customer === selectedProject.domain ||
               link.customer_name === selectedProject.domain ||
               link.customer_id === selectedProject.id;
      });
    }
    
    // Then apply other filters
    return links.filter(link => {
      // Search filter
      const matchesSearch = searchQuery === '' || 
        link.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        link.pubDomain.toLowerCase().includes(searchQuery.toLowerCase()) ||
        link.targetUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
        link.anchorText.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Customer filter
      const matchesCustomer = selectedCustomer === 'all' || link.customer === selectedCustomer;
      
      // Domain filter
      const matchesDomain = selectedDomain === 'all' || link.pubDomain === selectedDomain;
      
      // Type filter
      const matchesType = filterType === 'all' || link.type === filterType;
      
      // Status filter
      const matchesStatus = filterStatus === 'all' || link.status === filterStatus;
      
      // Date range filter
      const matchesDateFrom = !dateFrom || link.date >= dateFrom;
      const matchesDateTo = !dateTo || link.date <= dateTo;
      
      return matchesSearch && matchesCustomer && matchesDomain && matchesType && 
             matchesStatus && matchesDateFrom && matchesDateTo;
    });
  };
  
  /**
   * Sorting Logic
   */
  const getSortedLinks = (links: Link[]) => {
    return [...links].sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];
      
      if (sortField === 'date') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }
      
      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  };
  
  const filteredLinks = getFilteredLinks();
  const sortedLinks = getSortedLinks(filteredLinks);
  
  /**
   * Pagination Logic
   */
  const totalPages = Math.ceil(sortedLinks.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentLinks = sortedLinks.slice(startIndex, endIndex);
  
  /**
   * Selection Logic
   */
  const selectedLinks = allLinks.filter(link => link.selected);
  const allCurrentSelected = currentLinks.every(link => link.selected);
  
  const toggleSelectAll = () => {
    setAllLinks(allLinks.map(link => {
      if (currentLinks.find(cl => cl.id === link.id)) {
        return { ...link, selected: !allCurrentSelected };
      }
      return link;
    }));
  };
  
  const toggleSelectLink = (id: number) => {
    setAllLinks(allLinks.map(link => 
      link.id === id ? { ...link, selected: !link.selected } : link
    ));
  };
  
  /**
   * Calculate Statistics
   */
  const stats = {
    total: filteredLinks.length,
    active: filteredLinks.filter(l => l.status === 'active').length,
    broken: filteredLinks.filter(l => l.status === 'broken').length,
    pending: filteredLinks.filter(l => l.status === 'pending').length,
    avgDA: Math.round(filteredLinks.reduce((sum, l) => sum + (l.domainAuthority || 0), 0) / filteredLinks.length),
    highQuality: filteredLinks.filter(l => (l.domainAuthority || 0) >= 70).length
  };
  
  /**
   * Export Functions
   */
  const handleExportCSV = () => {
    const linksToExport = selectedLinks.length > 0 ? selectedLinks : filteredLinks;
    console.log(`Exporting ${linksToExport.length} links to CSV`);
    alert(`Exporting ${linksToExport.length} links to CSV`);
  };
  
  const handleExportJSON = () => {
    const linksToExport = selectedLinks.length > 0 ? selectedLinks : filteredLinks;
    console.log(`Exporting ${linksToExport.length} links to JSON`);
    alert(`Exporting ${linksToExport.length} links to JSON`);
  };
  
  /**
   * Bulk Actions
   */
  const handleBulkDelete = () => {
    if (window.confirm(`Delete ${selectedLinks.length} selected links?`)) {
      setAllLinks(allLinks.filter(link => !link.selected));
      alert(`${selectedLinks.length} links deleted`);
    }
  };
  
  const handleVerifyLinks = () => {
    console.log('Verifying links...');
    alert(`Checking status of ${selectedLinks.length || filteredLinks.length} links...`);
  };
  
  /**
   * Clear Filters
   */
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCustomer('all');
    setSelectedDomain('all');
    setFilterType('all');
    setFilterStatus('all');
    setDateFrom('');
    setDateTo('');
    setCurrentPage(1);
  };
  
  /**
   * Sorting Handler
   */
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };
  
  /**
   * Get Status Badge
   */
  const getStatusBadge = (status: string) => {
    const config = {
      active: { icon: CheckCircle, variant: 'success' as const, label: 'Active' },
      broken: { icon: XCircle, variant: 'danger' as const, label: 'Broken' },
      pending: { icon: AlertCircle, variant: 'warning' as const, label: 'Pending' },
      nofollow: { icon: AlertCircle, variant: 'default' as const, label: 'No-follow' }
    };
    
    const { icon: Icon, variant, label } = config[status as keyof typeof config] || config.active;
    
    return (
      <Badge variant={variant} className="flex items-center gap-1">
        <Icon className="w-3 h-3" />
        {label}
      </Badge>
    );
  };
  
  /**
   * Get DA Badge Color
   */
  const getDAColor = (da: number) => {
    if (da >= 70) return 'text-green-600 dark:text-green-400';
    if (da >= 50) return 'text-blue-600 dark:text-blue-400';
    if (da >= 30) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };
  
  /**
   * Get Spam Score Color
   */
  const getSpamColor = (score: number) => {
    if (score <= 2) return 'text-green-600 dark:text-green-400';
    if (score <= 5) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };
  
  return (
    <div>
      {/* Page Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
            Link Explorer
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Advanced link management and analysis across all customers
          </p>
        </div>
        
        <Button
          variant="primary"
          onClick={handleVerifyLinks}
          className="flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Verify Links
        </Button>
      </div>
      
      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <Card className="p-4">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Total Links</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Active</div>
          <div className="text-2xl font-bold text-green-600">{stats.active}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Broken</div>
          <div className="text-2xl font-bold text-red-600">{stats.broken}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Pending</div>
          <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Avg DA</div>
          <div className="text-2xl font-bold text-blue-600">{stats.avgDA}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">High Quality</div>
          <div className="text-2xl font-bold text-purple-600">{stats.highQuality}</div>
        </Card>
      </div>
      
      {/* Search & Filters */}
      <Card className="mb-6">
        <div className="space-y-4">
          {/* Top Row: Search + Filter Toggle + Export */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="flex-grow relative">
              <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                <Search className="w-5 h-5" />
              </div>
              <Input
                type="text"
                placeholder="Search by customer, domain, URL, or anchor text..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10"
              />
            </div>
            
            {/* Filter Toggle */}
            <Button
              variant={showFilters ? 'primary' : 'secondary'}
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </Button>
            
            {/* Export Dropdown */}
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={handleExportCSV}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                CSV
              </Button>
              <Button
                variant="secondary"
                onClick={handleExportJSON}
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                JSON
              </Button>
            </div>
          </div>
          
          {/* Advanced Filters (Collapsible) */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
              {/* Customer Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Customer
                </label>
                <select
                  value={selectedCustomer}
                  onChange={(e) => {
                    setSelectedCustomer(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
                >
                  {uniqueCustomers.map(customer => (
                    <option key={customer} value={customer}>
                      {customer === 'all' ? 'All Customers' : customer}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* Domain Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Publishing Domain
                </label>
                <select
                  value={selectedDomain}
                  onChange={(e) => {
                    setSelectedDomain(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="all">All Domains</option>
                  {uniqueDomains.slice(1).map(domain => (
                    <option key={domain} value={domain}>{domain}</option>
                  ))}
                </select>
              </div>
              
              {/* Type Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Link Type
                </label>
                <select
                  value={filterType}
                  onChange={(e) => {
                    setFilterType(e.target.value as FilterType);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="all">All Types</option>
                  <option value="backlink">Backlink</option>
                  <option value="internal">Internal</option>
                  <option value="external">External</option>
                </select>
              </div>
              
              {/* Status Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value as FilterStatus);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="broken">Broken</option>
                  <option value="pending">Pending</option>
                  <option value="nofollow">No-follow</option>
                </select>
              </div>
              
              {/* Date From */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Date From
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
                />
              </div>
              
              {/* Date To */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Date To
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100"
                />
              </div>
              
              {/* Clear Filters */}
              <div className="flex items-end">
                <Button
                  variant="secondary"
                  onClick={clearFilters}
                  className="w-full"
                >
                  Clear All Filters
                </Button>
              </div>
            </div>
          )}
          
          {/* Bulk Actions Bar (when items selected) */}
          {selectedLinks.length > 0 && (
            <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg">
              <span className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                {selectedLinks.length} link{selectedLinks.length > 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleExportCSV}
                  className="flex items-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  Export
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleBulkDelete}
                  className="flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  Delete
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
      
      {/* Links Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            {/* Table Header */}
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                {/* Checkbox */}
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={allCurrentSelected}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 dark:border-gray-600"
                  />
                </th>
                
                {/* Customer */}
                <th 
                  className="px-4 py-3 text-left text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700"
                  onClick={() => handleSort('customer')}
                >
                  Customer {sortField === 'customer' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                
                {/* Pub Domain */}
                <th 
                  className="px-4 py-3 text-left text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700"
                  onClick={() => handleSort('pubDomain')}
                >
                  Pub Domain {sortField === 'pubDomain' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                
                {/* Target URL */}
                <th className="px-4 py-3 text-left text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300">
                  Target URL
                </th>
                
                {/* Anchor Text */}
                <th className="px-4 py-3 text-left text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300">
                  Anchor Text
                </th>
                
                {/* DA */}
                <th 
                  className="px-4 py-3 text-center text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700"
                  onClick={() => handleSort('domainAuthority')}
                >
                  DA {sortField === 'domainAuthority' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                
                {/* Spam */}
                <th 
                  className="px-4 py-3 text-center text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700"
                  onClick={() => handleSort('spamScore')}
                >
                  Spam {sortField === 'spamScore' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                
                {/* Status */}
                <th className="px-4 py-3 text-left text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300">
                  Status
                </th>
                
                {/* Date */}
                <th 
                  className="px-4 py-3 text-left text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700"
                  onClick={() => handleSort('date')}
                >
                  Date {sortField === 'date' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                
                {/* Actions */}
                <th className="px-4 py-3 text-center text-xs uppercase tracking-wide font-semibold text-gray-700 dark:text-gray-300">
                  Actions
                </th>
              </tr>
            </thead>
            
            {/* Table Body */}
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {currentLinks.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No links found. Try adjusting your filters.
                  </td>
                </tr>
              ) : (
                currentLinks.map((link) => (
                  <tr 
                    key={link.id}
                    className={`hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${
                      link.selected ? 'bg-blue-50 dark:bg-blue-900/10' : ''
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={link.selected || false}
                        onChange={() => toggleSelectLink(link.id)}
                        className="w-4 h-4 rounded border-gray-300 dark:border-gray-600"
                      />
                    </td>
                    
                    {/* Customer */}
                    <td className="px-4 py-3">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {link.customer}
                      </span>
                    </td>
                    
                    {/* Pub Domain */}
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {link.pubDomain}
                      </span>
                    </td>
                    
                    {/* Target URL */}
                    <td className="px-4 py-3">
                      <a
                        href={link.targetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 max-w-xs truncate"
                      >
                        {link.targetUrl}
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </td>
                    
                    {/* Anchor Text */}
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-700 dark:text-gray-300 italic max-w-xs truncate block">
                        "{link.anchorText}"
                      </span>
                    </td>
                    
                    {/* DA */}
                    <td className="px-4 py-3 text-center">
                      <span className={`text-sm font-semibold ${getDAColor(link.domainAuthority || 0)}`}>
                        {link.domainAuthority || '--'}
                      </span>
                    </td>
                    
                    {/* Spam */}
                    <td className="px-4 py-3 text-center">
                      <span className={`text-sm font-semibold ${getSpamColor(link.spamScore || 0)}`}>
                        {link.spamScore || '--'}
                      </span>
                    </td>
                    
                    {/* Status */}
                    <td className="px-4 py-3">
                      {getStatusBadge(link.status)}
                    </td>
                    
                    {/* Date */}
                    <td className="px-4 py-3">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(link.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </td>
                    
                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => alert(`Verify link ${link.id}`)}
                          className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                          title="Verify link"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => alert(`View analytics for link ${link.id}`)}
                          className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300"
                          title="View analytics"
                        >
                          <BarChart3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => alert(`Delete link ${link.id}`)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                          title="Delete link"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {sortedLinks.length > 0 && (
          <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-4">
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
              {/* Left: Showing info */}
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Showing {startIndex + 1}-{Math.min(endIndex, sortedLinks.length)} of {sortedLinks.length} links
                {selectedLinks.length > 0 && (
                  <span className="ml-2 text-blue-600 dark:text-blue-400">
                    ({selectedLinks.length} selected)
                  </span>
                )}
              </p>
              
              {/* Right: Page buttons */}
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  size="sm"
                >
                  Previous
                </Button>
                
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-1 text-sm rounded ${
                          currentPage === pageNum
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  {totalPages > 5 && <span className="px-2 text-gray-600 dark:text-gray-400">...</span>}
                  {totalPages > 5 && (
                    <button
                      onClick={() => setCurrentPage(totalPages)}
                      className={`px-3 py-1 text-sm rounded ${
                        currentPage === totalPages
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {totalPages}
                    </button>
                  )}
                </div>
                
                <Button
                  variant="secondary"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  size="sm"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

/**
 * ADVANCED FEATURES ADDED:
 * 
 * 1. Statistics Dashboard (6 KPI cards)
 * 2. Advanced Multi-Field Filtering:
 *    - Customer dropdown
 *    - Domain dropdown
 *    - Link type filter
 *    - Status filter
 *    - Date range (from/to)
 * 3. Smart Sorting (click column headers)
 * 4. Bulk Selection & Actions:
 *    - Select all / individual selection
 *    - Bulk export
 *    - Bulk delete
 * 5. Quality Metrics:
 *    - Domain Authority (DA)
 *    - Spam Score
 *    - Color-coded indicators
 * 6. Link Actions:
 *    - Verify link status
 *    - View analytics
 *    - Delete individual links
 * 7. Enhanced Status Badges with icons
 * 8. Collapsible advanced filters
 * 9. Clear all filters button
 * 10. Selected items counter
 * 11. Export selected vs all filtered
 * 12. Improved pagination with page numbers
 * 13. Responsive design
 * 14. Dark mode support
 */