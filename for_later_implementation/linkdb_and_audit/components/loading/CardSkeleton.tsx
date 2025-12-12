/**
 * Card Skeleton Loader
 * 
 * Skeleton loading state for card components.
 * Used in dashboards, grids, and list views.
 * 
 * @component
 * @example
 * ```tsx
 * {isLoading ? <CardSkeleton count={3} /> : cards.map(card => <Card {...card} />)}
 * ```
 */

import SkeletonLoader from './SkeletonLoader';

interface CardSkeletonProps {
  /** Number of cards to display */
  count?: number;
  /** Show title skeleton */
  showTitle?: boolean;
  /** Show content lines */
  contentLines?: number;
}

export default function CardSkeleton({ 
  count = 1,
  showTitle = true,
  contentLines = 3 
}: CardSkeletonProps) {
  const singleCard = (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      {showTitle && (
        <div className="mb-4">
          <SkeletonLoader height="24px" width="60%" />
        </div>
      )}
      <div className="space-y-3">
        {Array.from({ length: contentLines }).map((_, index) => (
          <SkeletonLoader 
            key={index}
            height="16px" 
            width={index === contentLines - 1 ? '40%' : '100%'} 
          />
        ))}
      </div>
    </div>
  );

  if (count === 1) {
    return singleCard;
  }

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index}>
          {singleCard}
        </div>
      ))}
    </>
  );
}

/**
 * KPI Card Skeleton
 * Specialized skeleton for KPI/metric cards
 */
export function KPICardSkeleton({ count = 1 }: { count?: number }) {
  const singleCard = (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
      <div className="mb-2">
        <SkeletonLoader height="14px" width="80px" />
      </div>
      <div className="mb-3">
        <SkeletonLoader height="36px" width="120px" />
      </div>
      <div>
        <SkeletonLoader height="12px" width="100px" />
      </div>
    </div>
  );

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index}>
          {singleCard}
        </div>
      ))}
    </>
  );
}
