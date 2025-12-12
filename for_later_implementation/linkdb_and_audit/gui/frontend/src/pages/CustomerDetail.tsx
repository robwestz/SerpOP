import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, LoadingSpinner } from '@components/common';
import {
  CustomerTabs,
  OverviewTab,
  LinksTab,
  AnalyticsTab,
  NotesTab,
  ActivityTab,
} from '@components/customers';
import type { TabDefinition } from '@components/customers';
import { useCustomer, useCustomerStats } from '@hooks/useCustomers';
import { ArrowLeft, LayoutGrid, Link, BarChart, FileText, Clock } from 'lucide-react';

/**
 * CustomerDetail Page
 * 
 * Detailed view of a single customer with tabs
 * 
 * Features:
 * - Customer header (brand, domain)
 * - Tab navigation (5 tabs)
 * - Overview tab (KPIs, recent links)
 * - Links tab (CRUD table)
 * - Analytics tab (charts)
 * - Notes tab (customer notes)
 * - Activity tab (history timeline)
 * 
 * Routing:
 * - /customers/:id
 */
export const CustomerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const customerId = id ? parseInt(id, 10) : null;

  const [activeTab, setActiveTab] = useState('overview');

  // Fetch customer data
  const { data: customer, isLoading: isLoadingCustomer } = useCustomer(customerId);
  const { data: stats, isLoading: isLoadingStats } = useCustomerStats(customerId);

  // Define tabs
  const tabs: TabDefinition[] = [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutGrid,
    },
    {
      id: 'links',
      label: 'Links',
      icon: Link,
      badge: customer?.total_links,
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: BarChart,
    },
    {
      id: 'notes',
      label: 'Notes',
      icon: FileText,
    },
    {
      id: 'activity',
      label: 'Activity',
      icon: Clock,
    },
  ];

  // Loading state
  if (isLoadingCustomer) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="lg" text="Loading customer..." />
      </div>
    );
  }

  // Not found state
  if (!customer) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
          Customer Not Found
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">
          The customer you're looking for doesn't exist or has been deleted.
        </p>
        <Button onClick={() => navigate('/customers')}>
          Back to Customers
        </Button>
      </div>
    );
  }

  // Render active tab content
  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <OverviewTab
            customer={customer}
            stats={stats}
            isLoadingStats={isLoadingStats}
          />
        );
      case 'links':
        return <LinksTab customerId={customer.customer_id} />;
      case 'analytics':
        return <AnalyticsTab customerId={customer.customer_id} />;
      case 'notes':
        return <NotesTab customerId={customer.customer_id} />;
      case 'activity':
        return <ActivityTab customerId={customer.customer_id} />;
      default:
        return <div>Tab not found</div>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/customers')}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Customers
        </Button>
      </div>

      {/* Customer Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              {customer.brand}
            </h1>
            <p className="mt-2 text-lg text-gray-500 dark:text-gray-400">
              {customer.domain || customer.canonical_root}
            </p>
          </div>
          
          <div className="flex space-x-2">
            <Button variant="secondary" size="md">
              Edit Customer
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700">
        <div className="px-6 pt-6">
          <CustomerTabs
            activeTab={activeTab}
            tabs={tabs}
            onChange={setActiveTab}
          />
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};
