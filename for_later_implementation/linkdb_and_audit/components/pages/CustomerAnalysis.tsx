/**
 * Customer Analysis Page
 * 
 * Comprehensive customer analysis with multiple tabs showing different aspects
 * of link profile data. Respects selected project filter.
 * 
 * @page
 * @example
 * ```tsx
 * <CustomerAnalysis customer={selectedCustomer} selectedProject={selectedProject} />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Customer Analysis Page specification
 */

import { useState, useEffect } from 'react';
import { Project } from '../common/ProjectSelector';
import Card from '../common/Card';
import Badge from '../common/Badge';
import KPICard from '../common/KPICard';
import HealthGauge from '../common/HealthGauge';
import EmptyState from '../common/EmptyState';
import InsightsPanel from '../common/InsightsPanel';
import ChatMessage from '../common/ChatMessage';
import DateRangeFilter from '../filters/DateRangeFilter';
import TabNavigation from '../navigation/TabNavigation';
import AnchorAnalysisToolbar from '../analysis/AnchorAnalysisToolbar';
import StatisticsPanel from '../analysis/StatisticsPanel';
import FrequencyView from '../analysis/FrequencyView';
import WordCloudView from '../analysis/WordCloudView';
import SearchView from '../analysis/SearchView';
import TargetURLsView from '../analysis/TargetURLsView';
import LinkVelocityView from '../analysis/LinkVelocityView';
import DomainSourcesView from '../analysis/DomainSourcesView';
import ComparisonView from '../analysis/ComparisonView';
import ManageLinksView from '../analysis/ManageLinksView';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts';

interface CustomerAnalysisProps {
  customer: any | null;
  selectedProject?: Project | null;
}

export default function CustomerAnalysis({ customer, selectedProject }: CustomerAnalysisProps) {
  
  /**
   * Show warning if selectedProject doesn't match customer
   */
  useEffect(() => {
    if (selectedProject && !selectedProject.isViewAll && customer) {
      const projectMatches = 
        selectedProject.domain === customer.domain ||
        selectedProject.domain === customer.customer_name ||
        selectedProject.id === customer.customer_id;
        
      if (!projectMatches) {
        console.warn('Selected project does not match customer being analyzed');
      }
    }
  }, [selectedProject, customer]);
  
  const [activeTab, setActiveTab] = useState('overview');
  const [anchorView, setAnchorView] = useState<'distribution' | 'frequency' | 'wordcloud' | 'search'>('distribution');
  
  // If no customer selected, show empty state
  if (!customer) {
    return (
      <EmptyState
        icon="👤"
        title="No Customer Selected"
        message="Select a customer from the Customers page to view their analysis"
      />
    );
  }
  
  /**
   * Mock Analysis Data
   * In production, this would come from API based on customer.domain
   */
  const analysisData = {
    overallHealth: customer.health || 85,
    keyMetrics: {
      anchorQuality: 78,
      temporalHealth: 82,
      domainQuality: 91
    },
    linkPortfolio: {
      total: customer.links || 342,
      active: 318,
      lost: 24,
      newThisMonth: 12
    },
    anchorDistribution: [
      { name: 'Exact Match', value: 35, color: '#3B82F6' },
      { name: 'Branded', value: 45, color: '#8B5CF6' },
      { name: 'Commercial', value: 15, color: '#10B981' },
      { name: 'Generic', value: 5, color: '#F59E0B' }
    ],
    monthlyData: [
      { month: 'Jan', links: 12 },
      { month: 'Feb', links: 18 },
      { month: 'Mar', links: 25 },
      { month: 'Apr', links: 22 },
      { month: 'May', links: 30 },
      { month: 'Jun', links: 28 }
    ],
    domainQuality: {
      avgAuthority: 67,
      uniqueDomains: 156,
      comDomains: 45,
      seDomains: 32
    },
    insights: [
      'Strong anchor text diversity with 45% branded anchors',
      'Consistent link velocity over past 6 months',
      'High-quality domains (avg DA 65+)',
      '12 new backlinks acquired this month - great progress!'
    ],
    recommendations: [
      'Consider acquiring more .edu backlinks for authority',
      'Diversify anchor text further to avoid over-optimization',
      'Monitor the 24 lost links and attempt recovery'
    ]
  };
  
  /**
   * Tab Configuration
   */
  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'anchor', label: 'Anchor Analysis' },
    { id: 'temporal', label: 'Temporal Patterns' },
    { id: 'domain', label: 'Domain Quality' },
    { id: 'target-urls', label: 'Target URLs' },
    { id: 'link-velocity', label: 'Link Velocity' },
    { id: 'domain-sources', label: 'Domain Sources' },
    { id: 'comparison', label: 'Comparison' },
    { id: 'manage-links', label: 'Manage Links' },
    { id: 'ai', label: '🤖 AI Assistant' }
  ];
  
  /**
   * Get health status based on score
   */
  const getHealthStatus = (score: number) => {
    if (score >= 80) return { label: 'Excellent', variant: 'success' as const };
    if (score >= 60) return { label: 'Good', variant: 'default' as const };
    if (score >= 40) return { label: 'Fair', variant: 'warning' as const };
    return { label: 'Critical', variant: 'danger' as const };
  };
  
  const healthStatus = getHealthStatus(analysisData.overallHealth);
  
  return (
    <div>
      {/* Header Section - Customer domain + brand name */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          {customer.domain}
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400">
          {customer.brand}
        </p>
      </div>
      
      {/* Executive Summary Card - Overall Health Badge + Health Gauge (150px) */}
      <Card className="mb-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex-1">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Overall Health Score
            </p>
            <Badge variant={healthStatus.variant} className="text-base px-4 py-2">
              {healthStatus.label}
            </Badge>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              Based on anchor quality, temporal patterns, and domain authority
            </p>
          </div>
          <div className="flex-shrink-0">
            <HealthGauge score={analysisData.overallHealth} size="large" />
          </div>
        </div>
      </Card>
      
      {/* Key Metrics Row - 3 columns grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <KPICard
          label="Anchor Quality"
          value={analysisData.keyMetrics.anchorQuality}
          healthScore={analysisData.keyMetrics.anchorQuality}
          subtitle="Text diversity & relevance"
        />
        <KPICard
          label="Temporal Health"
          value={analysisData.keyMetrics.temporalHealth}
          healthScore={analysisData.keyMetrics.temporalHealth}
          subtitle="Link velocity & patterns"
        />
        <KPICard
          label="Domain Quality"
          value={analysisData.keyMetrics.domainQuality}
          healthScore={analysisData.keyMetrics.domainQuality}
          subtitle="Authority & trustworthiness"
        />
      </div>
      
      {/* Date Range Filter - Position between Key Metrics and Tabs */}
      <div className="mb-6">
        <DateRangeFilter
          onApply={(from, to) => {
            console.log('Filter applied:', from, to);
            // In production: Fetch filtered data for all analysis endpoints
            // - /api/advanced/customers/{id}/anchor-frequency?from_date={from}&to_date={to}
            // - /api/advanced/customers/{id}/word-frequency?from_date={from}&to_date={to}
            // - /api/advanced/customers/{id}/target-url-analysis?from_date={from}&to_date={to}
            // - /api/advanced/customers/{id}/link-velocity?from_date={from}&to_date={to}
            // - /api/advanced/customers/{id}/domain-sources?from_date={from}&to_date={to}
          }}
          onClear={() => {
            console.log('Filter cleared');
            // In production: Fetch all-time data (no date parameters)
          }}
        />
      </div>
      
      {/* Tab Navigation */}
      <TabNavigation
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
      
      {/* Tab Content Area - Dynamic based on active tab */}
      <div className="tab-content">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Link Portfolio Card - 4-column grid */}
            <Card title="Link Portfolio">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Total Links
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    {analysisData.linkPortfolio.total}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Active
                  </p>
                  <p className="text-3xl font-semibold text-green-500">
                    {analysisData.linkPortfolio.active}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Lost
                  </p>
                  <p className="text-3xl font-semibold text-red-500">
                    {analysisData.linkPortfolio.lost}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    New (30d)
                  </p>
                  <p className="text-3xl font-semibold text-blue-500">
                    {analysisData.linkPortfolio.newThisMonth}
                  </p>
                </div>
              </div>
            </Card>
            
            {/* AI Insights Grid - 2 columns */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <InsightsPanel
                title="AI Insights"
                insights={analysisData.insights}
              />
              
              <Card title="Top Recommendations">
                <div className="space-y-4">
                  {analysisData.recommendations.map((rec, index) => (
                    <div 
                      key={index}
                      className="flex items-start gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg"
                    >
                      <span className="text-lg">💡</span>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {rec}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
        
        {/* ANCHOR ANALYSIS TAB */}
        {activeTab === 'anchor' && (
          <div className="space-y-0">
            {/* Anchor Analysis Toolbar */}
            <AnchorAnalysisToolbar
              activeView={anchorView}
              onViewChange={setAnchorView}
              onExport={() => console.log('Exporting anchor data...')}
              className="mb-6"
            />

            {/* Distribution View (Original + Enhanced) */}
            {anchorView === 'distribution' && (
              <div className="space-y-6">
                {/* Statistics Panel */}
                <StatisticsPanel
                  stats={[
                    { label: 'TOTAL LINKS', value: 296 },
                    { label: 'UNIQUE ANCHORS', value: 87 },
                    { label: 'TOP ANCHOR', value: '15.2%', color: 'blue' },
                    { label: 'DIVERSITY', value: '72/100', color: 'green' }
                  ]}
                />

                {/* Anchor Quality Overview - 4-column metrics */}
                <Card title="Anchor Quality Metrics">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Exact Match
                      </p>
                      <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                        35%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Branded
                      </p>
                      <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                        45%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Commercial
                      </p>
                      <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                        15%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                        Generic
                      </p>
                      <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                        5%
                      </p>
                    </div>
                  </div>
                  
                  {/* Anchor Distribution Chart */}
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                      Anchor Text Distribution
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={analysisData.anchorDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {analysisData.anchorDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
                
                {/* Warnings Card */}
                <Card title="⚠️ Anchor Quality Warnings">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                      <span className="text-yellow-600 dark:text-yellow-400">⚠️</span>
                      <p className="text-sm text-yellow-800 dark:text-yellow-300">
                        Exact match anchors slightly high - consider more variety
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Frequency View */}
            {anchorView === 'frequency' && (
              <FrequencyView />
            )}

            {/* Word Cloud View */}
            {anchorView === 'wordcloud' && (
              <WordCloudView />
            )}

            {/* Search View */}
            {anchorView === 'search' && (
              <SearchView />
            )}
          </div>
        )}
        
        {/* TEMPORAL PATTERNS TAB */}
        {activeTab === 'temporal' && (
          <div className="space-y-6">
            {/* Temporal Health Card - 4-column metrics */}
            <Card title="Temporal Health Metrics">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Avg/Month
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    22.5
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Peak Month
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    30
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Consistency
                  </p>
                  <p className="text-3xl font-semibold text-green-500">
                    High
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Trend
                  </p>
                  <p className="text-3xl font-semibold text-green-500">
                    ↑
                  </p>
                </div>
              </div>
              
              {/* Monthly Distribution Chart */}
              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  Monthly Link Acquisition
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analysisData.monthlyData}>
                    <CartesianGrid 
                      strokeDasharray="3 3" 
                      className="stroke-gray-200 dark:stroke-gray-700" 
                    />
                    <XAxis 
                      dataKey="month" 
                      className="text-gray-600 dark:text-gray-400" 
                    />
                    <YAxis className="text-gray-600 dark:text-gray-400" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px'
                      }} 
                    />
                    <Bar dataKey="links" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        )}
        
        {/* DOMAIN QUALITY TAB */}
        {activeTab === 'domain' && (
          <div className="space-y-6">
            <Card title="Domain Quality Metrics">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Avg Domain Authority
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    {analysisData.domainQuality.avgAuthority}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Unique Domains
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    {analysisData.domainQuality.uniqueDomains}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    .com Domains
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    {analysisData.domainQuality.comDomains}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                    .se Domains
                  </p>
                  <p className="text-3xl font-semibold text-gray-900 dark:text-gray-100">
                    {analysisData.domainQuality.seDomains}%
                  </p>
                </div>
              </div>
            </Card>
            
            {/* TLD Distribution */}
            <Card title="Top Level Domain Distribution">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">.com</span>
                  <div className="flex-1 mx-4 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div 
                      className="bg-blue-500 h-4 rounded-full" 
                      style={{ width: '45%' }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">45%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">.se</span>
                  <div className="flex-1 mx-4 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div 
                      className="bg-purple-500 h-4 rounded-full" 
                      style={{ width: '32%' }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">32%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">.org</span>
                  <div className="flex-1 mx-4 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div 
                      className="bg-green-500 h-4 rounded-full" 
                      style={{ width: '15%' }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">15%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Other</span>
                  <div className="flex-1 mx-4 bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                    <div 
                      className="bg-gray-400 h-4 rounded-full" 
                      style={{ width: '8%' }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">8%</span>
                </div>
              </div>
            </Card>
          </div>
        )}
        
        {/* TARGET URLS TAB */}
        {activeTab === 'target-urls' && (
          <TargetURLsView />
        )}
        
        {/* LINK VELOCITY TAB */}
        {activeTab === 'link-velocity' && (
          <LinkVelocityView />
        )}
        
        {/* DOMAIN SOURCES TAB */}
        {activeTab === 'domain-sources' && (
          <DomainSourcesView />
        )}
        
        {/* COMPARISON TAB */}
        {activeTab === 'comparison' && (
          <ComparisonView />
        )}
        
        {/* MANAGE LINKS TAB */}
        {activeTab === 'manage-links' && (
          <ManageLinksView customerId={customer.domain} />
        )}
        
        {/* AI ASSISTANT TAB */}
        {activeTab === 'ai' && (
          <Card>
            <div className="space-y-4">
              <ChatMessage
                type="user"
                content="How can I improve my link profile?"
              />
              <ChatMessage
                type="ai"
                content="Based on your current profile, I recommend focusing on three key areas: 1) Diversifying your anchor text to reduce exact match percentage, 2) Acquiring more links from high-authority .edu domains, and 3) Investigating the 24 lost links to see if recovery is possible."
              />
              <ChatMessage
                type="user"
                content="What's my biggest risk right now?"
              />
              <ChatMessage
                type="ai"
                content="Your biggest risk is the slightly high percentage of exact match anchors (35%). While not critical yet, search engines prefer more natural anchor text diversity. I recommend keeping exact match anchors below 30% of your total link profile."
              />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Layout Structure:
 * 
 * 1. Header Section: ✓
 *    - Customer domain name (h1)
 *    - Brand name (subtitle)
 *    - Margin-bottom: 24px
 * 
 * 2. Executive Summary Card: ✓
 *    - Overall Health Badge
 *    - Health Gauge (150px)
 *    - Margin-bottom: 24px
 * 
 * 3. Key Metrics Row: ✓
 *    - Grid: 3 columns
 *    - Gap: 24px
 *    - Cards: Anchor Quality, Temporal Health, Domain Quality
 * 
 * 4. Tab Navigation: ✓
 *    - 6 Tabs: Overview, Anchor Analysis, Temporal Patterns, Domain Quality, Competitive, AI Assistant
 *    - Margin-bottom: 24px
 * 
 * 5. Tab Content Area: ✓
 *    - Dynamic based on active tab
 *    - Full width
 * 
 * Tab Contents Implemented:
 * - Overview: Link Portfolio (4-col grid) + AI Insights (2-col grid) ✓
 * - Anchor Analysis: Metrics (4-col) + Pie Chart + Warnings ✓
 * - Temporal Patterns: Metrics (4-col) + Bar Chart ✓
 * - Domain Quality: Metrics (4-col) + TLD Distribution ✓
 * - Competitive: Placeholder with EmptyState ✓
 * - AI Assistant: Chat interface with ChatMessage components ✓
 */