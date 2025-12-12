import React from 'react';
import clsx from 'clsx';

/**
 * LoadingSpinner props
 */
export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'white' | 'gray';
  text?: string;
  className?: string;
  fullScreen?: boolean;
}

/**
 * LoadingSpinner component for loading states
 * 
 * @example
 * <LoadingSpinner size="md" text="Loading data..." />
 * 
 * @example
 * <LoadingSpinner size="lg" fullScreen />
 */
export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color = 'primary',
  text,
  className,
  fullScreen = false,
}) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  };

  const colorClasses = {
    primary: 'border-blue-600 dark:border-blue-400',
    white: 'border-white',
    gray: 'border-gray-600 dark:border-gray-400',
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
  };

  const spinner = (
    <div className={clsx('inline-flex flex-col items-center', className)}>
      <div
        className={clsx(
          'animate-spin rounded-full border-2 border-t-transparent',
          sizeClasses[size],
          colorClasses[color]
        )}
      />
      {text && (
        <p className={clsx(
          'mt-3 text-gray-700 dark:text-gray-300',
          textSizeClasses[size]
        )}>
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-100/75 dark:bg-gray-900/75 z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
};
