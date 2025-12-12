/**
 * Settings Page
 * 
 * Application settings and configuration interface.
 * Includes database configuration and analysis thresholds.
 * 
 * @page
 * @example
 * ```tsx
 * <Settings />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Settings Page specification
 */

import { Database, Sliders, Save } from 'lucide-react';
import Card from '../common/Card';
import Button from '../common/Button';
import Input from '../common/Input';
import { useState } from 'react';

export default function Settings() {
  /**
   * Settings State
   */
  const [databaseUrl, setDatabaseUrl] = useState('postgresql://localhost:5432/linkdb');
  const [criticalThreshold, setCriticalThreshold] = useState('50');
  const [warningThreshold, setWarningThreshold] = useState('75');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  
  /**
   * Handle Save Settings
   * In production, this would save to backend/localStorage
   */
  const handleSaveSettings = () => {
    setSaveStatus('saving');
    
    // Simulate API call
    setTimeout(() => {
      setSaveStatus('saved');
      alert('Settings saved successfully!');
      
      setTimeout(() => {
        setSaveStatus('idle');
      }, 2000);
    }, 1000);
  };
  
  return (
    <div>
      {/* Page Title - 30px Bold, 24px margin-bottom */}
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-6">
        Settings
      </h1>
      
      {/* Settings Cards - Stacked, full width, 24px gap */}
      <div className="space-y-6">
        
        {/* Database Configuration Card */}
        <Card>
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <Database className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Database Configuration
              </h2>
              
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Configure your database connection settings. Changes require application restart.
              </p>
              
              {/* Database URL Input */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Database URL
                </label>
                <Input
                  type="text"
                  value={databaseUrl}
                  onChange={(e) => setDatabaseUrl(e.target.value)}
                  placeholder="postgresql://localhost:5432/linkdb"
                  className="font-mono text-sm"
                />
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Format: postgresql://[user]:[password]@[host]:[port]/[database]
                </p>
              </div>
              
              {/* Action Button */}
              <Button
                variant="primary"
                onClick={handleSaveSettings}
                disabled={saveStatus === 'saving'}
                className="flex items-center gap-2"
              >
                <Database className="w-4 h-4" />
                {saveStatus === 'saving' ? 'Saving...' : 'Configure Database'}
              </Button>
            </div>
          </div>
        </Card>
        
        {/* Analysis Thresholds Card */}
        <Card>
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
              <Sliders className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Analysis Thresholds
              </h2>
              
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Set the health score thresholds for warning and critical alerts. 
                Scores are measured on a scale of 0-100.
              </p>
              
              {/* Thresholds Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {/* Critical Threshold */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Critical Threshold
                    <span className="text-red-500 ml-1">●</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={criticalThreshold}
                      onChange={(e) => setCriticalThreshold(e.target.value)}
                      className="flex-1"
                    />
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      / 100
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Scores below this value are marked as critical (red)
                  </p>
                </div>
                
                {/* Warning Threshold */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Warning Threshold
                    <span className="text-yellow-500 ml-1">●</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={warningThreshold}
                      onChange={(e) => setWarningThreshold(e.target.value)}
                      className="flex-1"
                    />
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      / 100
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Scores below this value are marked as warning (yellow)
                  </p>
                </div>
              </div>
              
              {/* Visual Preview */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 mb-4">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Score Ranges Preview:
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-red-500"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      0 - {criticalThreshold}: Critical
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {parseInt(criticalThreshold) + 1} - {warningThreshold}: Warning
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-green-500"></div>
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {parseInt(warningThreshold) + 1} - 100: Healthy
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Action Button */}
              <Button
                variant="primary"
                onClick={handleSaveSettings}
                disabled={saveStatus === 'saving'}
                className="flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved!' : 'Save Thresholds'}
              </Button>
            </div>
          </div>
        </Card>
        
        {/* Additional Settings Card - Placeholder for future settings */}
        <Card>
          <div className="flex items-start gap-4">
            {/* Icon */}
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
              <Sliders className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                More Settings Coming Soon
              </h2>
              
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Additional configuration options will be available in future updates, including:
              </p>
              
              <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-2 ml-4">
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>Email notification preferences</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>API integration settings</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>Export format customization</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>Advanced analysis options</span>
                </li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Layout Structure:
 * 
 * 1. Page Title ✓
 *    - "Settings" ✓
 *    - Font: 30px, Bold ✓
 *    - Margin-bottom: 24px ✓
 * 
 * 2. Settings Cards (Stacked) ✓
 *    - Full width ✓
 *    - Gap: 24px ✓
 *    - Cards: ✓
 *      a. Database Configuration ✓
 *         - Description text ✓
 *         - Configure button ✓
 *      b. Analysis Thresholds ✓
 *         - Description text ✓
 *         - Edit Thresholds button ✓
 * 
 * Additional Features:
 * - Database URL input field ✓
 * - Critical threshold input (0-50) ✓
 * - Warning threshold input (51-75) ✓
 * - Visual preview of score ranges ✓
 * - Save functionality ✓
 * - Loading states ✓
 * - Icons for each section ✓
 * - Helper text for inputs ✓
 * - Future settings placeholder ✓
 * - Dark mode support ✓
 * - Responsive layout ✓
 * - Input validation (min/max) ✓
 */
