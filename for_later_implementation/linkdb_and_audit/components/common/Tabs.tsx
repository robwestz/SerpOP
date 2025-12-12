/**
 * Tabs Component
 * 
 * A tab navigation component with active state indication.
 * Displays multiple tabs with content switching.
 * 
 * @component
 * @example
 * ```tsx
 * const tabs = [
 *   { id: 'overview', label: 'Overview' },
 *   { id: 'analytics', label: 'Analytics' },
 *   { id: 'settings', label: 'Settings' }
 * ];
 * 
 * <Tabs 
 *   tabs={tabs}
 *   activeTab={activeTab}
 *   onTabChange={setActiveTab}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Tab Navigation specification
 */

interface Tab {
  /** Unique identifier for the tab */
  id: string;
  
  /** Display label */
  label: string;
  
  /** Optional icon element */
  icon?: React.ReactNode;
  
  /** Whether the tab is disabled */
  disabled?: boolean;
}

interface TabsProps {
  /** Array of tab definitions */
  tabs: Tab[];
  
  /** Currently active tab ID */
  activeTab: string;
  
  /** Handler called when tab is changed */
  onTabChange: (tabId: string) => void;
  
  /** Additional CSS classes for container */
  className?: string;
}

export default function Tabs({ 
  tabs,
  activeTab, 
  onTabChange,
  className = ""
}: TabsProps) {
  
  /**
   * Tab Container styles:
   * - Border-bottom: 1px solid gray-200 (light) / gray-700 (dark)
   * - Display: flex
   * - Gap: 32px (gap-8)
   */
  const containerStyles = `
    flex
    gap-8
    border-b border-gray-200 dark:border-gray-700
  `;
  
  return (
    <div 
      className={`${containerStyles} ${className}`.trim().replace(/\s+/g, ' ')}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        
        /**
         * Tab Button (Default):
         * - Padding: 16px vertical, 8px horizontal (py-4 px-2)
         * - Border-bottom: 2px solid transparent
         * - Font: 16px (text-base), Medium (font-medium)
         * - Color: gray-600 (light) / gray-400 (dark)
         * - Transition: All 200ms
         * - Cursor: pointer
         * 
         * Tab Button (Active):
         * - Border-bottom-color: blue-600 (light) / blue-400 (dark)
         * - Color: blue-600 (light) / blue-400 (dark)
         * 
         * Tab Button (Hover):
         * - Color: gray-900 (light) / gray-200 (dark)
         */
        const tabStyles = isActive
          ? `
              flex items-center gap-2
              px-2 py-4
              text-base font-medium
              border-b-2 border-blue-600 dark:border-blue-400
              text-blue-600 dark:text-blue-400
              transition-all duration-200
              cursor-pointer
            `
          : `
              flex items-center gap-2
              px-2 py-4
              text-base font-medium
              border-b-2 border-transparent
              text-gray-600 dark:text-gray-400
              hover:text-gray-900 dark:hover:text-gray-200
              transition-all duration-200
              cursor-pointer
              ${tab.disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `;
        
        return (
          <button
            key={tab.id}
            onClick={() => !tab.disabled && onTabChange(tab.id)}
            className={tabStyles.trim().replace(/\s+/g, ' ')}
            disabled={tab.disabled}
            role="tab"
            aria-selected={isActive}
            aria-controls={`tabpanel-${tab.id}`}
            id={`tab-${tab.id}`}
            type="button"
          >
            {/* Optional Icon */}
            {tab.icon && (
              <span aria-hidden="true">
                {tab.icon}
              </span>
            )}
            
            {/* Tab Label */}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Tab Panel Component
 * 
 * Container for tab content. Use with Tabs component.
 * 
 * @example
 * ```tsx
 * <TabPanel activeTab={activeTab} tabId="overview">
 *   <p>Overview content...</p>
 * </TabPanel>
 * ```
 */

interface TabPanelProps {
  /** Content to display */
  children: React.ReactNode;
  
  /** Currently active tab */
  activeTab: string;
  
  /** This panel's tab ID */
  tabId: string;
  
  /** Additional CSS classes */
  className?: string;
}

export function TabPanel({ 
  children, 
  activeTab, 
  tabId,
  className = ""
}: TabPanelProps) {
  
  if (activeTab !== tabId) return null;
  
  return (
    <div
      role="tabpanel"
      id={`tabpanel-${tabId}`}
      aria-labelledby={`tab-${tabId}`}
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Tab Container:
 * - Border-bottom: 1px solid gray-200 (light) / gray-700 (dark) ✓
 * - Display: flex ✓
 * - Gap: 32px ✓
 * 
 * Tab Button (Default):
 * - Padding: 16px vertical, 8px horizontal ✓
 * - Border-bottom: 2px solid transparent ✓
 * - Font: 16px, Medium ✓
 * - Color: gray-600 (light) / gray-400 (dark) ✓
 * - Transition: All 200ms ✓
 * - Cursor: pointer ✓
 * 
 * Tab Button (Active):
 * - Border-bottom-color: blue-600 (light) / blue-400 (dark) ✓
 * - Color: blue-600 (light) / blue-400 (dark) ✓
 * 
 * Tab Button (Hover):
 * - Color: gray-900 (light) / gray-200 (dark) ✓
 * 
 * Additional Features:
 * - Full accessibility (role, aria-selected, aria-controls) ✓
 * - Keyboard support ✓
 * - Optional icons ✓
 * - Disabled state ✓
 * - TabPanel component for content ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Basic Tabs:
 * ```tsx
 * function CustomerAnalysis() {
 *   const [activeTab, setActiveTab] = useState('overview');
 *   
 *   const tabs = [
 *     { id: 'overview', label: 'Overview' },
 *     { id: 'links', label: 'Links' },
 *     { id: 'analytics', label: 'Analytics' },
 *     { id: 'competitors', label: 'Competitors' },
 *     { id: 'recommendations', label: 'Recommendations' },
 *     { id: 'history', label: 'History' }
 *   ];
 *   
 *   return (
 *     <div>
 *       <Tabs 
 *         tabs={tabs}
 *         activeTab={activeTab}
 *         onTabChange={setActiveTab}
 *       />
 *       
 *       <div className="mt-6">
 *         <TabPanel activeTab={activeTab} tabId="overview">
 *           <OverviewContent />
 *         </TabPanel>
 *         
 *         <TabPanel activeTab={activeTab} tabId="links">
 *           <LinksContent />
 *         </TabPanel>
 *         
 *         <TabPanel activeTab={activeTab} tabId="analytics">
 *           <AnalyticsContent />
 *         </TabPanel>
 *         
 *         {/* More panels... *\/}
 *       </div>
 *     </div>
 *   );
 * }
 * ```
 * 
 * 2. Tabs with Icons:
 * ```tsx
 * import { BarChart, Link, TrendingUp } from 'lucide-react';
 * 
 * const tabs = [
 *   { 
 *     id: 'overview', 
 *     label: 'Overview',
 *     icon: <BarChart className="w-4 h-4" />
 *   },
 *   { 
 *     id: 'links', 
 *     label: 'Links',
 *     icon: <Link className="w-4 h-4" />
 *   },
 *   { 
 *     id: 'trends', 
 *     label: 'Trends',
 *     icon: <TrendingUp className="w-4 h-4" />
 *   }
 * ];
 * 
 * <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
 * ```
 * 
 * 3. Tabs with Disabled State:
 * ```tsx
 * const tabs = [
 *   { id: 'current', label: 'Current Data' },
 *   { id: 'historical', label: 'Historical', disabled: true },
 *   { id: 'forecast', label: 'Forecast', disabled: true }
 * ];
 * 
 * <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
 * ```
 * 
 * 4. Tabs in Card:
 * ```tsx
 * <Card>
 *   <Tabs 
 *     tabs={tabs}
 *     activeTab={activeTab}
 *     onTabChange={setActiveTab}
 *     className="mb-6"
 *   />
 *   
 *   <TabPanel activeTab={activeTab} tabId="overview">
 *     <MetricsGrid metrics={overviewMetrics} />
 *   </TabPanel>
 *   
 *   <TabPanel activeTab={activeTab} tabId="details">
 *     <DetailedTable data={detailsData} />
 *   </TabPanel>
 * </Card>
 * ```
 * 
 * 5. Tabs with URL Sync (React Router):
 * ```tsx
 * import { useSearchParams } from 'react-router-dom';
 * 
 * function TabbedPage() {
 *   const [searchParams, setSearchParams] = useSearchParams();
 *   const activeTab = searchParams.get('tab') || 'overview';
 *   
 *   const handleTabChange = (tabId: string) => {
 *     setSearchParams({ tab: tabId });
 *   };
 *   
 *   return (
 *     <Tabs 
 *       tabs={tabs}
 *       activeTab={activeTab}
 *       onTabChange={handleTabChange}
 *     />
 *   );
 * }
 * ```
 */
