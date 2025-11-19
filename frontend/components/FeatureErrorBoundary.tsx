/**
 * Feature Error Boundary Component
 *
 * Wrapper around ErrorBoundary for feature-specific error handling.
 * Provides custom error UI and logging per feature.
 *
 * Features:
 * - Feature-specific error context
 * - Custom fallback UI per feature
 * - Integrates with Sentry with feature tags
 * - Prevents feature errors from crashing entire app
 */

'use client';

import React, { ErrorInfo, ReactNode } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface FeatureErrorBoundaryProps {
  children: ReactNode;
  featureName: string;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

/**
 * Default fallback UI for feature errors
 */
function FeatureErrorFallback({ featureName, onReset }: { featureName: string; onReset: () => void }) {
  return (
    <div className="p-6 bg-white border border-red-200 rounded-lg">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-red-600" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">
            Unable to load {featureName}
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            This feature encountered an error and couldn&apos;t be displayed. You can try refreshing, or continue using other features.
          </p>
          <div className="flex gap-3">
            <button
              onClick={onReset}
              className="inline-flex items-center px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </button>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-200 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      </div>
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
          <strong>Development Mode:</strong> Check the console for detailed error information.
        </div>
      )}
    </div>
  );
}

/**
 * Feature-specific error boundary wrapper
 */
export function FeatureErrorBoundary({
  children,
  featureName,
  fallback,
  onError,
}: FeatureErrorBoundaryProps) {
  /**
   * Handle errors with feature context
   */
  const handleError = (error: Error, errorInfo: ErrorInfo): void => {
    // Log with feature context
    console.error(`[${featureName}] Error:`, error);
    console.error(`[${featureName}] Error Info:`, errorInfo);

    // Report to Sentry with feature tag
    if (typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.captureException(error, {
        tags: {
          feature: featureName,
        },
        contexts: {
          react: {
            componentStack: errorInfo.componentStack,
          },
        },
      });
    }

    // Call custom error handler
    onError?.(error, errorInfo);
  };

  return (
    <ErrorBoundary
      onError={handleError}
      fallback={fallback}
    >
      {children}
    </ErrorBoundary>
  );
}

/**
 * HOC for wrapping components with feature error boundary
 */
export function withFeatureErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  featureName: string
): React.FC<P> {
  const WrappedComponent: React.FC<P> = (props) => {
    const [resetKey, setResetKey] = React.useState(0);

    const handleReset = () => {
      setResetKey(prev => prev + 1);
    };

    return (
      <FeatureErrorBoundary
        featureName={featureName}
        fallback={<FeatureErrorFallback featureName={featureName} onReset={handleReset} />}
      >
        <Component key={resetKey} {...props} />
      </FeatureErrorBoundary>
    );
  };

  WrappedComponent.displayName = `withFeatureErrorBoundary(${Component.displayName || Component.name || 'Component'})`;

  return WrappedComponent;
}

export default FeatureErrorBoundary;
