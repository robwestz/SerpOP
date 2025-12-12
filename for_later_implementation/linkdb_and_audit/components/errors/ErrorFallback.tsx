/**
 * Error Fallback Component
 * 
 * Displays a user-friendly error message when the app crashes.
 * Shows error details in development mode and provides recovery options.
 * 
 * @component
 */

import { ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import Button from '../common/Button';

interface ErrorFallbackProps {
  error: Error | null;
  errorInfo: ErrorInfo | null;
  onReset: () => void;
}

export default function ErrorFallback({ error, errorInfo, onReset }: ErrorFallbackProps) {
  // Simple check - assume development if no production markers
  const isDev = true; // Always show details in this environment

  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    window.location.href = '#/dashboard';
    onReset();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="max-w-2xl w-full">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 text-center mb-4">
            Oops! Something went wrong
          </h1>

          {/* Message */}
          <p className="text-gray-600 dark:text-gray-400 text-center mb-8">
            We're sorry for the inconvenience. The application encountered an unexpected error.
            {isDev && ' Check the console for more details.'}
          </p>

          {/* Error Details (Development Only) */}
          {isDev && error && (
            <div className="mb-8 p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg">
              <h3 className="text-sm font-semibold text-red-900 dark:text-red-300 mb-2">
                Error Details (Development Only):
              </h3>
              <pre className="text-xs text-red-800 dark:text-red-400 overflow-x-auto whitespace-pre-wrap">
                {error.toString()}
              </pre>
              {errorInfo && (
                <details className="mt-2">
                  <summary className="text-xs text-red-700 dark:text-red-400 cursor-pointer hover:underline">
                    Component Stack
                  </summary>
                  <pre className="mt-2 text-xs text-red-700 dark:text-red-400 overflow-x-auto whitespace-pre-wrap">
                    {errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={handleReload}
              variant="primary"
              className="flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </Button>
            <Button
              onClick={handleGoHome}
              variant="secondary"
              className="flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              Go to Dashboard
            </Button>
          </div>

          {/* Help Text */}
          <p className="mt-8 text-sm text-gray-500 dark:text-gray-500 text-center">
            If this problem persists, please contact support at{' '}
            <a href="mailto:support@linkdb.com" className="text-blue-600 dark:text-blue-400 hover:underline">
              support@linkdb.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}