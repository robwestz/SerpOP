'use client';

/**
 * @fileoverview Global Error Page
 * 
 * Catches and displays errors in a user-friendly way.
 * Provides recovery options and error reporting.
 */

import { useEffect } from 'react';
import { AlertTriangle, RefreshCw, Home, Bug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // Log error to monitoring service
    console.error('Application error:', error);
    
    // Send to error tracking (e.g., Sentry)
    if (typeof window !== 'undefined' && (window as any).Sentry) {
      (window as any).Sentry.captureException(error);
    }
  }, [error]);

  const isNetworkError = error.message.includes('fetch') || 
                         error.message.includes('network') ||
                         error.message.includes('ECONNREFUSED');

  const isAuthError = error.message.includes('401') || 
                      error.message.includes('unauthorized') ||
                      error.message.includes('session');

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4">
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
            {isNetworkError 
              ? 'Connection Problem'
              : isAuthError
              ? 'Session Expired'
              : 'Something Went Wrong'}
          </CardTitle>
        </CardHeader>

        <CardContent className="text-center space-y-4">
          <p className="text-slate-600 dark:text-slate-300">
            {isNetworkError
              ? 'Unable to connect to the server. Please check your internet connection.'
              : isAuthError
              ? 'Your session has expired. Please log in again to continue.'
              : 'An unexpected error occurred. Our team has been notified.'}
          </p>

          {process.env.NODE_ENV === 'development' && (
            <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded-lg text-left">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mb-2">
                Error Details (Development Only)
              </p>
              <code className="text-sm text-red-600 dark:text-red-400 break-all">
                {error.message}
              </code>
              {error.digest && (
                <p className="mt-2 text-xs text-slate-400">
                  Digest: {error.digest}
                </p>
              )}
            </div>
          )}

          <div className="pt-4 space-y-3">
            <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300">
              What you can try:
            </h4>
            <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Refresh the page
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Clear your browser cache
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                Try again in a few minutes
              </li>
            </ul>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col sm:flex-row gap-3 pt-6">
          <Button
            onClick={reset}
            className="w-full sm:w-auto"
            variant="default"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>

          <Button
            onClick={() => window.location.href = '/dashboard'}
            className="w-full sm:w-auto"
            variant="outline"
          >
            <Home className="w-4 h-4 mr-2" />
            Go to Dashboard
          </Button>

          <Button
            onClick={() => {
              const subject = encodeURIComponent('Bug Report: Application Error');
              const body = encodeURIComponent(
                `Error: ${error.message}\n` +
                `Digest: ${error.digest || 'N/A'}\n` +
                `URL: ${window.location.href}\n` +
                `Time: ${new Date().toISOString()}`
              );
              window.location.href = `mailto:support@example.com?subject=${subject}&body=${body}`;
            }}
            className="w-full sm:w-auto"
            variant="ghost"
          >
            <Bug className="w-4 h-4 mr-2" />
            Report Issue
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
