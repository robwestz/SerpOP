import React from 'react';
import { LucideIcon } from 'lucide-react';

/**
 * Tab definition
 */
export interface TabDefinition {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
}

/**
 * CustomerTabs Props
 */
interface CustomerTabsProps {
  activeTab: string;
  tabs: TabDefinition[];
  onChange: (tabId: string) => void;
}

/**
 * CustomerTabs Component
 * 
 * Tab navigation for customer detail page
 * 
 * Features:
 * - Icon + label for each tab
 * - Optional badge (count)
 * - Active state styling
 * - Hover effects
 * - Dark mode support
 * 
 * @example
 * <CustomerTabs
 *   activeTab="overview"
 *   tabs={[
 *     { id: 'overview', label: 'Overview', icon: LayoutGrid },
 *     { id: 'links', label: 'Links', icon: Link, badge: 1245 },
 *   ]}
 *   onChange={setActiveTab}
 * />
 */
export const CustomerTabs: React.FC<CustomerTabsProps> = ({
  activeTab,
  tabs,
  onChange,
}) => {
  return (
    <div className="border-b border-gray-200 dark:border-gray-700">
      <nav className="-mb-px flex space-x-8" aria-label="Tabs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`
                group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm
                transition-colors
                ${
                  isActive
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                }
              `}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={`
                  -ml-0.5 mr-2 h-5 w-5
                  ${
                    isActive
                      ? 'text-blue-500 dark:text-blue-400'
                      : 'text-gray-400 dark:text-gray-500 group-hover:text-gray-500 dark:group-hover:text-gray-400'
                  }
                `}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
              
              {/* Badge (if present) */}
              {tab.badge !== undefined && (
                <span
                  className={`
                    ml-2 py-0.5 px-2.5 rounded-full text-xs font-medium
                    ${
                      isActive
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }
                  `}
                >
                  {typeof tab.badge === 'number' ? tab.badge.toLocaleString() : tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
