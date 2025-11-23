import React from 'react';
import { cn } from '@/lib/utils';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

/**
 * Base skeleton component for loading states
 * WCAG 2.1 AA compliant with proper ARIA attributes
 */
export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading content"
      className={cn('animate-pulse rounded-md bg-gray-200 dark:bg-gray-700', className)}
      {...props}
    />
  );
}

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  className?: string;
}

/**
 * Table skeleton for data table loading states
 * Shows animated placeholder rows with proper structure
 */
export function TableSkeleton({
  rows = 5,
  columns = 4,
  showHeader = true,
  className
}: TableSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading table data"
      className={cn('w-full space-y-3', className)}
    >
      {showHeader && (
        <div className="flex gap-4 border-b pb-3">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton
              key={`header-${i}`}
              className="h-4 flex-1"
              aria-hidden="true"
            />
          ))}
        </div>
      )}
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, rowIndex) => (
          <div key={`row-${rowIndex}`} className="flex gap-4">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton
                key={`cell-${rowIndex}-${colIndex}`}
                className="h-8 flex-1"
                aria-hidden="true"
              />
            ))}
          </div>
        ))}
      </div>
      <span className="sr-only">Loading table content, please wait...</span>
    </div>
  );
}

interface CardSkeletonProps {
  count?: number;
  className?: string;
}

/**
 * Card skeleton for card/grid loading states
 * Matches typical card structure with header and content
 */
export function CardSkeleton({ count = 1, className }: CardSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading cards"
      className={cn('space-y-4', className)}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={`card-${i}`}
          className="rounded-lg border border-gray-200 p-6 dark:border-gray-700"
          aria-hidden="true"
        >
          <div className="space-y-3">
            {/* Card title */}
            <Skeleton className="h-6 w-2/3" />
            {/* Card subtitle */}
            <Skeleton className="h-4 w-1/2" />
            {/* Card content lines */}
            <div className="space-y-2 pt-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
            </div>
            {/* Card footer */}
            <div className="flex gap-2 pt-4">
              <Skeleton className="h-8 w-20" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        </div>
      ))}
      <span className="sr-only">Loading card content, please wait...</span>
    </div>
  );
}

interface ChartSkeletonProps {
  type?: 'line' | 'bar' | 'pie' | 'area';
  className?: string;
}

/**
 * Chart skeleton for data visualization loading states
 * Provides visual placeholder for different chart types
 */
export function ChartSkeleton({ type = 'line', className }: ChartSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading chart data"
      className={cn('space-y-4', className)}
    >
      {/* Chart header */}
      <div className="flex items-center justify-between">
        <Skeleton className="h-6 w-1/3" aria-hidden="true" />
        <Skeleton className="h-8 w-24" aria-hidden="true" />
      </div>

      {/* Chart legend */}
      <div className="flex gap-4">
        <Skeleton className="h-4 w-20" aria-hidden="true" />
        <Skeleton className="h-4 w-20" aria-hidden="true" />
        <Skeleton className="h-4 w-20" aria-hidden="true" />
      </div>

      {/* Chart area */}
      <div className="relative h-64 w-full rounded-lg border border-gray-200 p-4 dark:border-gray-700">
        {type === 'line' && (
          <div className="flex h-full items-end justify-between gap-2">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton
                key={`line-${i}`}
                className="w-full"
                style={{ height: `${Math.random() * 100}%` }}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
        {type === 'bar' && (
          <div className="flex h-full items-end justify-between gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton
                key={`bar-${i}`}
                className="w-full"
                style={{ height: `${50 + Math.random() * 50}%` }}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
        {type === 'pie' && (
          <div className="flex h-full items-center justify-center">
            <Skeleton className="h-48 w-48 rounded-full" aria-hidden="true" />
          </div>
        )}
        {type === 'area' && (
          <div className="flex h-full items-end justify-between gap-1">
            {Array.from({ length: 20 }).map((_, i) => (
              <Skeleton
                key={`area-${i}`}
                className="w-full"
                style={{ height: `${30 + Math.random() * 70}%` }}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
      </div>

      {/* Chart footer/stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1">
          <Skeleton className="h-3 w-12" aria-hidden="true" />
          <Skeleton className="h-5 w-16" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <Skeleton className="h-3 w-12" aria-hidden="true" />
          <Skeleton className="h-5 w-16" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <Skeleton className="h-3 w-12" aria-hidden="true" />
          <Skeleton className="h-5 w-16" aria-hidden="true" />
        </div>
      </div>

      <span className="sr-only">Loading chart visualization, please wait...</span>
    </div>
  );
}

interface FormSkeletonProps {
  fields?: number;
  className?: string;
}

/**
 * Form skeleton for form loading states
 * Shows labeled input fields and submit button
 */
export function FormSkeleton({ fields = 4, className }: FormSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading form"
      className={cn('space-y-6', className)}
    >
      {/* Form title */}
      <Skeleton className="h-8 w-1/3" aria-hidden="true" />

      {/* Form fields */}
      {Array.from({ length: fields }).map((_, i) => (
        <div key={`field-${i}`} className="space-y-2">
          <Skeleton className="h-4 w-24" aria-hidden="true" />
          <Skeleton className="h-10 w-full" aria-hidden="true" />
        </div>
      ))}

      {/* Checkbox/toggle field */}
      <div className="flex items-center gap-2">
        <Skeleton className="h-5 w-5" aria-hidden="true" />
        <Skeleton className="h-4 w-32" aria-hidden="true" />
      </div>

      {/* Form actions */}
      <div className="flex gap-3 pt-4">
        <Skeleton className="h-10 w-24" aria-hidden="true" />
        <Skeleton className="h-10 w-24" aria-hidden="true" />
      </div>

      <span className="sr-only">Loading form fields, please wait...</span>
    </div>
  );
}

interface DashboardSkeletonProps {
  layout?: 'default' | 'compact' | 'detailed';
  className?: string;
}

/**
 * Dashboard skeleton for complex dashboard loading states
 * Shows cards, charts, and tables in typical dashboard layout
 */
export function DashboardSkeleton({
  layout = 'default',
  className
}: DashboardSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading dashboard"
      className={cn('space-y-6', className)}
    >
      {/* Dashboard header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-8 w-64" aria-hidden="true" />
          <Skeleton className="h-4 w-48" aria-hidden="true" />
        </div>
        <Skeleton className="h-10 w-32" aria-hidden="true" />
      </div>

      {/* Stats cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`stat-${i}`}
            className="rounded-lg border border-gray-200 p-4 dark:border-gray-700"
            aria-hidden="true"
          >
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-20 mb-1" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>

      {layout === 'default' && (
        <>
          {/* Main chart */}
          <div className="rounded-lg border border-gray-200 p-6 dark:border-gray-700">
            <ChartSkeleton type="line" />
          </div>

          {/* Two column layout */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-gray-200 p-6 dark:border-gray-700">
              <ChartSkeleton type="bar" />
            </div>
            <div className="rounded-lg border border-gray-200 p-6 dark:border-gray-700">
              <TableSkeleton rows={5} columns={3} />
            </div>
          </div>
        </>
      )}

      {layout === 'compact' && (
        <div className="grid gap-4 md:grid-cols-2">
          <ChartSkeleton type="bar" />
          <ChartSkeleton type="pie" />
        </div>
      )}

      {layout === 'detailed' && (
        <>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ChartSkeleton type="area" />
            </div>
            <CardSkeleton count={2} />
          </div>
          <TableSkeleton rows={8} columns={5} />
        </>
      )}

      <span className="sr-only">Loading dashboard data, please wait...</span>
    </div>
  );
}

// Export all skeletons
export default {
  Skeleton,
  TableSkeleton,
  CardSkeleton,
  ChartSkeleton,
  FormSkeleton,
  DashboardSkeleton
};
