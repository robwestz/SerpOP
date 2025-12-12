import React from 'react';
import { Card, Button } from '@components/common';
import { Plus, Download } from 'lucide-react';

/**
 * LinksTab Props
 */
interface LinksTabProps {
  customerId: number;
}

/**
 * LinksTab Component
 * 
 * Links management tab - full CRUD for customer links
 * 
 * Features (to be implemented):
 * - Link table with CRUD
 * - Add/Edit/Delete modals
 * - Bulk operations
 * - Export to CSV
 * 
 * @example
 * <LinksTab customerId={123} />
 */
export const LinksTab: React.FC<LinksTabProps> = ({ customerId }) => {
  return (
    <div className="space-y-6">
      {/* Actions Bar */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Manage Links
        </h3>
        <div className="flex space-x-2">
          <Button variant="secondary" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Link
          </Button>
        </div>
      </div>

      {/* Links Table - Placeholder */}
      <Card>
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          <p className="text-lg font-medium mb-2">Link Management Coming Soon</p>
          <p className="text-sm">
            Full CRUD link table with add, edit, delete, and bulk operations
          </p>
        </div>
      </Card>
    </div>
  );
};
