import React from 'react';
import { Card, Button } from '@components/common';
import { Plus, FileText } from 'lucide-react';

/**
 * NotesTab Props
 */
interface NotesTabProps {
  customerId: number;
}

/**
 * NotesTab Component
 * 
 * Customer notes tab
 * 
 * Features (to be implemented):
 * - Add/edit/delete notes
 * - Rich text editor
 * - Note categories/tags
 * - Search notes
 * 
 * @example
 * <NotesTab customerId={123} />
 */
export const NotesTab: React.FC<NotesTabProps> = ({ customerId }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Customer Notes
        </h3>
        <Button variant="primary" size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Note
        </Button>
      </div>

      {/* Notes List - Placeholder */}
      <Card>
        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg font-medium mb-2">No Notes Yet</p>
          <p className="text-sm mb-4">
            Add notes to keep track of important information about this customer
          </p>
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Create First Note
          </Button>
        </div>
      </Card>
    </div>
  );
};
