/**
 * @fileoverview 404 Not Found Page
 * 
 * Displayed when a route doesn't exist.
 * Provides helpful navigation back to valid routes.
 */

import Link from 'next/link';
import { FileQuestion, Home, Search, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4">
      <div className="text-center max-w-lg">
        {/* Large 404 Display */}
        <div className="relative mb-8">
          <h1 className="text-[150px] font-bold text-slate-200 dark:text-slate-800 leading-none select-none">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-24 h-24 rounded-full bg-white dark:bg-slate-700 shadow-lg flex items-center justify-center">
              <FileQuestion className="w-12 h-12 text-slate-400 dark:text-slate-500" />
            </div>
          </div>
        </div>

        {/* Message */}
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
          Page Not Found
        </h2>
        <p className="text-slate-600 dark:text-slate-300 mb-8">
          The page you're looking for doesn't exist or has been moved.
          Let's get you back on track.
        </p>

        {/* Quick Links */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <Link href="/dashboard" className="group">
            <div className="p-4 rounded-lg bg-white dark:bg-slate-800 shadow hover:shadow-md transition-shadow">
              <Home className="w-6 h-6 mx-auto mb-2 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                Dashboard
              </span>
            </div>
          </Link>

          <Link href="/keywords" className="group">
            <div className="p-4 rounded-lg bg-white dark:bg-slate-800 shadow hover:shadow-md transition-shadow">
              <Search className="w-6 h-6 mx-auto mb-2 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-green-600 dark:group-hover:text-green-400">
                Keywords
              </span>
            </div>
          </Link>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild variant="default">
            <Link href="/dashboard">
              <Home className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Link>
          </Button>

          <Button
            variant="outline"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.history.back();
              }
            }}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>

        {/* Help Text */}
        <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">
          If you believe this is an error,{' '}
          <Link
            href="/support"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            contact support
          </Link>
        </p>
      </div>
    </div>
  );
}
