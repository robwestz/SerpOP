import React from 'react';
import clsx from 'clsx';

/**
 * Card props
 */
export interface CardProps {
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

/**
 * Card component for content containers
 * 
 * @example
 * <Card title="Customer Details" subtitle="View and edit customer information">
 *   <p>Card content here</p>
 * </Card>
 * 
 * @example
 * <Card 
 *   title="Actions" 
 *   headerAction={<Button size="sm">Edit</Button>}
 *   footer={<div>Footer content</div>}
 * >
 *   <p>Content</p>
 * </Card>
 */
export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  headerAction,
  footer,
  children,
  className,
  padding = 'md',
}) => {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={clsx(
        'bg-white dark:bg-gray-800 rounded-lg shadow-card',
        className
      )}
    >
      {/* Header */}
      {(title || subtitle || headerAction) && (
        <div className={clsx(
          'border-b border-gray-200 dark:border-gray-700',
          paddingClasses[padding]
        )}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              {title && (
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {subtitle}
                </p>
              )}
            </div>
            {headerAction && (
              <div className="ml-4 flex-shrink-0">
                {headerAction}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className={paddingClasses[padding]}>
        {children}
      </div>

      {/* Footer */}
      {footer && (
        <div className={clsx(
          'border-t border-gray-200 dark:border-gray-700',
          paddingClasses[padding]
        )}>
          {footer}
        </div>
      )}
    </div>
  );
};
