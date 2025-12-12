/**
 * Spinner Component
 * 
 * Loading spinner for inline loading states.
 * Supports different sizes and colors.
 * 
 * @component
 * @example
 * ```tsx
 * <Spinner size="sm" />
 * <Spinner size="lg" color="blue" />
 * ```
 */

interface SpinnerProps {
  /** Size of spinner */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Color variant */
  color?: 'blue' | 'white' | 'gray';
  /** Additional CSS classes */
  className?: string;
}

export default function Spinner({ 
  size = 'md', 
  color = 'blue',
  className = '' 
}: SpinnerProps) {
  const sizeClasses = {
    xs: 'w-3 h-3 border',
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-8 h-8 border-2',
    xl: 'w-12 h-12 border-4'
  };

  const colorClasses = {
    blue: 'border-blue-600 dark:border-blue-400 border-t-transparent',
    white: 'border-white border-t-transparent',
    gray: 'border-gray-400 dark:border-gray-600 border-t-transparent'
  };

  return (
    <div
      className={`
        inline-block
        rounded-full
        animate-spin
        ${sizeClasses[size]}
        ${colorClasses[color]}
        ${className}
      `}
      role="status"
      aria-label="Loading"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
}

/**
 * Full Page Spinner
 * Centered spinner that covers the entire viewport
 */
export function PageSpinner({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
      <Spinner size="xl" />
      {message && (
        <p className="mt-4 text-gray-600 dark:text-gray-400">
          {message}
        </p>
      )}
    </div>
  );
}
