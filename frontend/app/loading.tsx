import { Loader2 } from 'lucide-react';

/**
 * Global Loading Component
 * Displayed when navigating between pages or loading async content
 */
export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100">
      <div className="text-center space-y-4">
        {/* Spinner */}
        <div className="flex justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        </div>

        {/* Loading Text */}
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">
            Loading...
          </h2>
          <p className="text-sm text-gray-600">
            Please wait while we fetch your data
          </p>
        </div>

        {/* Progress Bar (Optional) */}
        <div className="w-64 mx-auto mt-8">
          <div className="h-1 w-full bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 rounded-full animate-pulse"
                 style={{ width: '60%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
