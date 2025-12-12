/**
 * Empty State Component
 * 
 * A friendly empty state component to display when there's no data.
 * Helps guide users on what to do next.
 * 
 * @component
 * @example
 * ```tsx
 * // Basic empty state
 * <EmptyState 
 *   title="No customers yet"
 *   message="Get started by adding your first customer."
 * />
 * 
 * // With action button
 * <EmptyState 
 *   title="No links found"
 *   message="Start building your link profile."
 *   action={{
 *     label: "Add Link",
 *     onClick: () => setShowAddDialog(true)
 *   }}
 * />
 * 
 * // With icon
 * <EmptyState 
 *   icon={<SearchIcon className="w-12 h-12" />}
 *   title="No results found"
 *   message="Try adjusting your search criteria."
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Empty State specification
 */

import Button from './Button';

interface EmptyStateProps {
  /** Optional icon to display */
  icon?: React.ReactNode;
  
  /** Title text */
  title: string;
  
  /** Descriptive message */
  message?: string;
  
  /** Optional action button */
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary';
  };
  
  /** Additional CSS classes */
  className?: string;
}

export default function EmptyState({ 
  icon,
  title,
  message,
  action,
  className = ""
}: EmptyStateProps) {
  
  /**
   * Structure from design system:
   * - Display: flex
   * - Flex-direction: column
   * - Align-items: center
   * - Justify-content: center
   * - Padding: 48px vertical (py-12)
   */
  return (
    <div 
      className={`
        flex flex-col items-center justify-center
        py-12 px-4
        text-center
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {/* Optional Icon */}
      {icon && (
        <div className="mb-4 text-gray-400 dark:text-gray-600">
          {icon}
        </div>
      )}
      
      {/* Title */}
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
        {title}
      </h3>
      
      {/* Message */}
      {message && (
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 max-w-md">
          {message}
        </p>
      )}
      
      {/* Action Button */}
      {action && (
        <Button 
          variant={action.variant || 'primary'}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Structure:
 * - Display: flex ✓
 * - Flex-direction: column ✓
 * - Align-items: center ✓
 * - Justify-content: center ✓
 * - Padding: 48px vertical (py-12) ✓
 * 
 * Additional Features:
 * - Optional icon support ✓
 * - Title (heading) ✓
 * - Descriptive message ✓
 * - Optional action button ✓
 * - Centered text layout ✓
 * - Responsive max-width for message ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Empty Customer List:
 * ```tsx
 * {customers.length === 0 && (
 *   <EmptyState 
 *     title="No customers yet"
 *     message="Start building your client base by adding your first customer."
 *     action={{
 *       label: "Add Customer",
 *       onClick: () => setShowAddDialog(true)
 *     }}
 *   />
 * )}
 * ```
 * 
 * 2. Empty Search Results:
 * ```tsx
 * {filteredData.length === 0 && (
 *   <EmptyState 
 *     icon={<SearchIcon className="w-12 h-12" />}
 *     title="No results found"
 *     message={`No results for "${searchQuery}". Try different keywords.`}
 *   />
 * )}
 * ```
 * 
 * 3. No Data with Secondary Action:
 * ```tsx
 * <EmptyState 
 *   title="No links tracked"
 *   message="Connect your analytics to start tracking link performance."
 *   action={{
 *     label: "Connect Analytics",
 *     onClick: handleConnect,
 *     variant: "secondary"
 *   }}
 * />
 * ```
 * 
 * 4. Simple Message:
 * ```tsx
 * <EmptyState 
 *   title="Nothing here yet"
 *   message="Check back later for updates."
 * />
 * ```
 */
