import React from 'react';
import { Card } from '@components/common';

/**
 * Reports Page
 * 
 * Placeholder - Will be implemented in Phase 9
 */
export const Reports: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Reports
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Generate and export reports
        </p>
      </div>

      <Card title="Reports Page" subtitle="Coming soon in Phase 9">
        <p className="text-gray-500 dark:text-gray-400">
          This page will allow you to generate custom reports.
        </p>
        <ul className="mt-4 space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <li>• Custom date ranges</li>
          <li>• Select specific customers</li>
          <li>• Export to PDF or Excel</li>
          <li>• Scheduled reports (email)</li>
          <li>• Report templates</li>
        </ul>
      </Card>
    </div>
  );
};
