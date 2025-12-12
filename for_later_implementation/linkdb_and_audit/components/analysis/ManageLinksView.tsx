/**
 * Manage Links View (Placeholder)
 */

import Card from '../common/Card';

interface ManageLinksViewProps {
  customerId: string;
}

export default function ManageLinksView({ customerId }: ManageLinksViewProps) {
  return (
    <Card title="Manage Links">
      <p className="text-gray-600 dark:text-gray-400">
        Full CRUD interface for links - Coming in Phase 20
      </p>
      <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
        Customer: {customerId}
      </p>
    </Card>
  );
}
