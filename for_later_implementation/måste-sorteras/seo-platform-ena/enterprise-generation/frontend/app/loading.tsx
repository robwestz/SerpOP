/**
 * @fileoverview Global Loading State
 * 
 * Displayed during page transitions and data loading.
 * Uses skeleton animations for better perceived performance.
 */

import { Loader2 } from 'lucide-react';

export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Top Navigation Skeleton */}
      <div className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="w-32 h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-24 h-8 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
        </div>
      </div>

      {/* Content Area */}
      <div className="flex">
        {/* Sidebar Skeleton */}
        <div className="w-64 h-[calc(100vh-4rem)] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hidden lg:block">
          <div className="space-y-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-5 h-5 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                <div 
                  className="h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse"
                  style={{ width: `${60 + Math.random() * 40}%` }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Main Content Skeleton */}
        <div className="flex-1 p-6">
          {/* Page Header */}
          <div className="mb-8">
            <div className="w-48 h-8 rounded bg-slate-200 dark:bg-slate-700 animate-pulse mb-2" />
            <div className="w-96 h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="p-4 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-16 h-3 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="w-8 h-8 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                </div>
                <div className="w-24 h-6 rounded bg-slate-200 dark:bg-slate-700 animate-pulse mb-2" />
                <div className="w-20 h-3 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
              </div>
            ))}
          </div>

          {/* Main Content Area */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Large Card */}
            <div className="lg:col-span-2 p-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-6">
                <div className="w-40 h-5 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                <div className="w-24 h-8 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
              </div>
              
              {/* Table Skeleton */}
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 py-3 border-b border-slate-100 dark:border-slate-700 last:border-0">
                    <div className="w-6 h-6 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                    <div className="flex-1 h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                    <div className="w-16 h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                    <div className="w-12 h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  </div>
                ))}
              </div>
            </div>

            {/* Side Card */}
            <div className="p-6 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="w-32 h-5 rounded bg-slate-200 dark:bg-slate-700 animate-pulse mb-6" />
              
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse flex-shrink-0" />
                    <div className="flex-1">
                      <div className="w-full h-4 rounded bg-slate-200 dark:bg-slate-700 animate-pulse mb-2" />
                      <div className="w-3/4 h-3 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading Spinner Overlay */}
      <div className="fixed bottom-6 right-6 flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700">
        <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Loading...
        </span>
      </div>
    </div>
  );
}
