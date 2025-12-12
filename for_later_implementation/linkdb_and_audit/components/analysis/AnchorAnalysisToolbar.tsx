/**
 * Anchor Analysis Toolbar
 * 
 * Sub-navigation for Anchor Analysis tab with 4 views:
 * - Distribution (Pie chart)
 * - Frequency (Table with stats)
 * - Word Cloud (Word frequency table)
 * - Search (Search interface)
 * 
 * Based on Guidelines.md Phase 17.
 */

import { Download, Settings } from 'lucide-react';
import TabNavigation from '../navigation/TabNavigation';

interface AnchorAnalysisToolbarProps {
  /** Currently active view */
  activeView: 'distribution' | 'frequency' | 'wordcloud' | 'search';
  
  /** Callback when view changes */
  onViewChange: (view: 'distribution' | 'frequency' | 'wordcloud' | 'search') => void;
  
  /** Export callback */
  onExport: () => void;
  
  /** Additional CSS classes */
  className?: string;
}

export default function AnchorAnalysisToolbar({ 
  activeView, 
  onViewChange, 
  onExport, 
  className = '' 
}: AnchorAnalysisToolbarProps) {
  
  const tabs = [
    { id: 'distribution', label: 'Distribution' },
    { id: 'frequency', label: 'Frequency' },
    { id: 'wordcloud', label: 'Word Cloud' },
    { id: 'search', label: 'Search' }
  ];
  
  return (
    <div className={`flex items-center justify-between ${className}`}>
      {/* Left: Tab Pills */}
      <TabNavigation
        tabs={tabs}
        activeTab={activeView}
        onTabChange={(tabId) => onViewChange(tabId as any)}
      />
      
      {/* Right: Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={onExport}
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
          title="Export to CSV"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Export</span>
        </button>
        
        <button
          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
