import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { FileQuestion, Home, ArrowLeft } from 'lucide-react';

/**
 * 404 Not Found Page
 * Displayed when a user navigates to a non-existent route
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 px-4">
      <div className="w-full max-w-md space-y-8 text-center">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="rounded-full bg-blue-100 p-6">
            <FileQuestion className="h-16 w-16 text-blue-600" />
          </div>
        </div>

        {/* 404 */}
        <div className="space-y-2">
          <h1 className="text-6xl font-bold tracking-tight text-gray-900">
            404
          </h1>
          <h2 className="text-2xl font-semibold text-gray-700">
            Page Not Found
          </h2>
          <p className="text-lg text-gray-600">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            asChild
            className="inline-flex items-center gap-2"
            size="lg"
          >
            <Link href="/">
              <Home className="h-4 w-4" />
              Go Home
            </Link>
          </Button>

          <Button
            asChild
            variant="outline"
            className="inline-flex items-center gap-2"
            size="lg"
            onClick={() => window.history.back()}
          >
            <button>
              <ArrowLeft className="h-4 w-4" />
              Go Back
            </button>
          </Button>
        </div>

        {/* Helpful Links */}
        <div className="pt-8">
          <p className="mb-3 text-sm font-medium text-gray-700">
            Quick Links
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <Link
              href="/dashboard"
              className="text-blue-600 hover:text-blue-500 hover:underline"
            >
              Dashboard
            </Link>
            <Link
              href="/projects"
              className="text-blue-600 hover:text-blue-500 hover:underline"
            >
              Projects
            </Link>
            <Link
              href="/help"
              className="text-blue-600 hover:text-blue-500 hover:underline"
            >
              Help Center
            </Link>
            <a
              href="mailto:support@seo-intelligence.com"
              className="text-blue-600 hover:text-blue-500 hover:underline"
            >
              Contact Support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
