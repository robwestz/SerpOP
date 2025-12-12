/**
 * Skeleton Loader Component
 * 
 * Base skeleton loading component for shimmer effect placeholders.
 * Used while content is loading to improve perceived performance.
 * 
 * @component
 * @example
 * ```tsx
 * <SkeletonLoader width="200px" height="20px" />
 * <SkeletonLoader className="w-full h-48 rounded-lg" />
 * ```
 */

interface SkeletonLoaderProps {
  /** Width of skeleton (CSS value) */
  width?: string;
  /** Height of skeleton (CSS value) */
  height?: string;
  /** Border radius */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  /** Additional CSS classes */
  className?: string;
  /** Number of skeleton elements to render */
  count?: number;
}

export default function SkeletonLoader({ 
  width, 
  height, 
  rounded = 'md',
  className = '',
  count = 1
}: SkeletonLoaderProps) {
  const roundedClasses = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full'
  };

  const skeletonElement = (
    <div
      className={`
        bg-gray-200 dark:bg-gray-700
        animate-pulse
        ${roundedClasses[rounded]}
        ${className}
      `}
      style={{ width, height }}
    />
  );

  if (count === 1) {
    return skeletonElement;
  }

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="mb-2 last:mb-0">
          {skeletonElement}
        </div>
      ))}
    </>
  );
}

/**
 * Shimmer effect skeleton (alternative with gradient animation)
 */
export function ShimmerSkeleton({ width, height, className = '' }: Omit<SkeletonLoaderProps, 'count'>) {
  return (
    <div
      className={`
        relative overflow-hidden
        bg-gray-200 dark:bg-gray-700
        rounded-md
        ${className}
      `}
      style={{ width, height }}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </div>
  );
}
