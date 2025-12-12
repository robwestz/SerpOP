/**
 * Tab Navigation Component
 * 
 * Professional tab navigation menu with border-bottom styling.
 * Based on Guidelines.md - making sub-navigations proper menus.
 * 
 * @component
 */

interface Tab {
  /** Unique identifier */
  id: string;
  
  /** Display label */
  label: string;
  
  /** Optional icon (emoji or component) */
  icon?: React.ReactNode;
  
  /** Badge count (optional) */
  badge?: number;
}

interface TabNavigationProps {
  /** Array of tabs */
  tabs: Tab[];
  
  /** Currently active tab ID */
  activeTab: string;
  
  /** Callback when tab is clicked */
  onTabChange: (tabId: string) => void;
  
  /** Additional CSS classes */
  className?: string;
}

export default function TabNavigation({ 
  tabs, 
  activeTab, 
  onTabChange,
  className = '' 
}: TabNavigationProps) {
  return (
    <nav 
      className={`border-b border-gray-200 dark:border-gray-700 mb-6 ${className}`}
      role="tablist"
      aria-label="Tab navigation"
    >
      <div className="flex gap-0 overflow-x-auto scrollbar-hide">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              className={`
                relative px-6 py-3 whitespace-nowrap
                text-sm font-medium transition-all
                border-b-2 -mb-px
                ${isActive 
                  ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400' 
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:border-gray-300 dark:hover:border-gray-600'
                }
              `.trim().replace(/\s+/g, ' ')}
            >
              <div className="flex items-center gap-2">
                {/* Icon */}
                {tab.icon && (
                  <span className="text-base">{tab.icon}</span>
                )}
                
                {/* Label */}
                <span>{tab.label}</span>
                
                {/* Badge */}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className={`
                    inline-flex items-center justify-center
                    min-w-[20px] h-5 px-1.5 rounded-full text-xs font-medium
                    ${isActive
                      ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                    }
                  `.trim().replace(/\s+/g, ' ')}>
                    {tab.badge}
                  </span>
                )}
              </div>
              
              {/* Active indicator bar (additional visual cue) */}
              {isActive && (
                <div className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-400" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
