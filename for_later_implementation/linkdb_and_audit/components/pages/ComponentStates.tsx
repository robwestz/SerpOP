import { useState } from 'react';
import { Loader2, CheckCircle2, XCircle, Search, Inbox, AlertCircle, Wifi, Lock } from 'lucide-react';

/**
 * Component States Page
 * Demonstrates all interactive and data states for components
 * Useful for developers to see how components look in different states
 */
export default function ComponentStates() {
  const [inputValue, setInputValue] = useState('');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors px-20 py-12">
      {/* Page Header */}
      <div className="mb-12">
        <h1 className="text-gray-900 dark:text-gray-100 mb-2">Component States</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Interactive and data states for all components in the design system
        </p>
      </div>

      {/* Section 1: Interactive States */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Interactive States</h2>

        {/* 1.1 Button States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Button States</h3>
          
          {/* Primary Button States */}
          <div className="mb-6">
            <p className="text-gray-500 dark:text-gray-400 mb-3">Primary Button</p>
            <div className="flex items-start gap-4 flex-wrap">
              {/* Default */}
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-lg transition-colors">
                  Default
                </button>
                <span className="text-xs text-gray-500">Default State</span>
              </div>

              {/* Hover */}
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-blue-700 dark:bg-blue-600 text-white rounded-lg">
                  Hover
                </button>
                <span className="text-xs text-gray-500">Hover State</span>
              </div>

              {/* Focus */}
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg ring-2 ring-blue-500 dark:ring-blue-400 ring-offset-2 dark:ring-offset-gray-900">
                  Focus
                </button>
                <span className="text-xs text-gray-500">Focus State</span>
              </div>

              {/* Active */}
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-blue-700 dark:bg-blue-600 text-white rounded-lg scale-[0.98]">
                  Active
                </button>
                <span className="text-xs text-gray-500">Active State</span>
              </div>

              {/* Disabled */}
              <div className="flex flex-col items-center gap-2">
                <button 
                  disabled 
                  className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg opacity-50 cursor-not-allowed"
                >
                  Disabled
                </button>
                <span className="text-xs text-gray-500">Disabled State</span>
              </div>

              {/* Loading */}
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading...
                </button>
                <span className="text-xs text-gray-500">Loading State</span>
              </div>
            </div>
          </div>

          {/* Secondary Button States */}
          <div className="mb-6">
            <p className="text-gray-500 dark:text-gray-400 mb-3">Secondary Button</p>
            <div className="flex items-start gap-4 flex-wrap">
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-lg transition-colors">
                  Default
                </button>
                <span className="text-xs text-gray-500">Default</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-lg">
                  Hover
                </button>
                <span className="text-xs text-gray-500">Hover</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg ring-2 ring-gray-400 dark:ring-gray-500 ring-offset-2 dark:ring-offset-gray-900">
                  Focus
                </button>
                <span className="text-xs text-gray-500">Focus</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button disabled className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg opacity-50 cursor-not-allowed">
                  Disabled
                </button>
                <span className="text-xs text-gray-500">Disabled</span>
              </div>
            </div>
          </div>

          {/* Danger Button States */}
          <div>
            <p className="text-gray-500 dark:text-gray-400 mb-3">Danger Button</p>
            <div className="flex items-start gap-4 flex-wrap">
              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white rounded-lg transition-colors">
                  Default
                </button>
                <span className="text-xs text-gray-500">Default</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-red-700 dark:bg-red-600 text-white rounded-lg">
                  Hover
                </button>
                <span className="text-xs text-gray-500">Hover</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button className="px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded-lg ring-2 ring-red-500 dark:ring-red-400 ring-offset-2 dark:ring-offset-gray-900">
                  Focus
                </button>
                <span className="text-xs text-gray-500">Focus</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button disabled className="px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded-lg opacity-50 cursor-not-allowed">
                  Disabled
                </button>
                <span className="text-xs text-gray-500">Disabled</span>
              </div>
            </div>
          </div>
        </div>

        {/* 1.2 Input States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Input States</h3>
          <div className="flex flex-col gap-6 max-w-md">
            {/* Empty */}
            <div>
              <input
                type="text"
                placeholder="Enter text..."
                className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500"
              />
              <span className="text-xs text-gray-500 mt-1 block">Empty State</span>
            </div>

            {/* Typing (Focus) */}
            <div>
              <input
                type="text"
                value="User is typing"
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full px-4 py-2 bg-white dark:bg-gray-800 border-2 border-blue-500 dark:border-blue-400 rounded-lg text-gray-900 dark:text-gray-100 ring-2 ring-blue-500 dark:ring-blue-400"
              />
              <span className="text-xs text-gray-500 mt-1 block">Typing (Focus) State</span>
            </div>

            {/* Filled (Valid) */}
            <div className="relative">
              <input
                type="email"
                value="john@example.com"
                readOnly
                className="w-full px-4 py-2 pr-10 bg-white dark:bg-gray-800 border border-green-500 dark:border-green-400 rounded-lg text-gray-900 dark:text-gray-100"
              />
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-green-500" />
              <span className="text-xs text-gray-500 mt-1 block">Filled (Valid) State</span>
            </div>

            {/* Error (Invalid) */}
            <div>
              <div className="relative">
                <input
                  type="email"
                  value="invalid-email"
                  readOnly
                  className="w-full px-4 py-2 pr-10 bg-white dark:bg-gray-800 border border-red-500 dark:border-red-400 rounded-lg text-gray-900 dark:text-gray-100"
                />
                <XCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-500" />
              </div>
              <span className="text-xs text-red-600 dark:text-red-400 mt-1 block">Please enter a valid email</span>
              <span className="text-xs text-gray-500 mt-1 block">Error (Invalid) State</span>
            </div>

            {/* Disabled */}
            <div>
              <input
                type="text"
                value="Disabled input"
                disabled
                className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-gray-100 opacity-60 cursor-not-allowed"
              />
              <span className="text-xs text-gray-500 mt-1 block">Disabled State</span>
            </div>
          </div>
        </div>

        {/* 1.3 Card States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Card States</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Default */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
              <h4 className="text-gray-900 dark:text-gray-100 mb-3">Default Card</h4>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-4/6"></div>
              </div>
              <span className="text-xs text-gray-500 mt-4 block">Default State</span>
            </div>

            {/* Hover */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-md hover:shadow-lg transition-all cursor-pointer transform scale-[1.02]">
              <h4 className="text-gray-900 dark:text-gray-100 mb-3">Hover Card</h4>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-4/6"></div>
              </div>
              <span className="text-xs text-gray-500 mt-4 block">Hover State (if clickable)</span>
            </div>

            {/* Loading */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
              <div className="animate-pulse">
                <div className="h-5 bg-gray-300 dark:bg-gray-600 rounded w-3/5 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-4/5"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/5"></div>
                </div>
              </div>
              <span className="text-xs text-gray-500 mt-4 block">Loading State (Skeleton)</span>
            </div>
          </div>
        </div>

        {/* 1.4 Badge States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Badge States</h3>
          <div className="flex flex-wrap gap-3">
            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 text-xs rounded-full">
                Default
              </span>
              <span className="text-xs text-gray-500">Default</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                Success
              </span>
              <span className="text-xs text-gray-500">Success</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-xs rounded-full">
                Warning
              </span>
              <span className="text-xs text-gray-500">Warning</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs rounded-full">
                Danger
              </span>
              <span className="text-xs text-gray-500">Danger</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs rounded-full">
                Info
              </span>
              <span className="text-xs text-gray-500">Info</span>
            </div>
          </div>
        </div>

        {/* 1.5 Table Row States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Table Row States</h3>
          <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden max-w-3xl">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-gray-700 dark:text-gray-300">Customer</th>
                  <th className="px-6 py-3 text-left text-gray-700 dark:text-gray-300">Status</th>
                  <th className="px-6 py-3 text-left text-gray-700 dark:text-gray-300">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {/* Default Row */}
                <tr className="bg-white dark:bg-gray-800">
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">example.com</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                      Active
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">85</td>
                </tr>

                {/* Hover Row */}
                <tr className="bg-gray-50 dark:bg-gray-700/50 cursor-pointer">
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">demo.com</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                      Active
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">72</td>
                </tr>

                {/* Selected Row */}
                <tr className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-600">
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">test.com</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                      Active
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">90</td>
                </tr>

                {/* Disabled Row */}
                <tr className="bg-white dark:bg-gray-800 opacity-40">
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">old.com</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 text-xs rounded-full">
                      Inactive
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-100">45</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="mt-4 space-y-1 text-xs text-gray-500">
            <div>Row 1: Default State</div>
            <div>Row 2: Hover State (bg-gray-50)</div>
            <div>Row 3: Selected State (bg-blue-50, border-left)</div>
            <div>Row 4: Disabled State (opacity-40)</div>
          </div>
        </div>
      </section>

      {/* Section 2: Data States */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Data States</h2>

        {/* 2.1 Loading States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Loading States</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Spinner Loading */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-48">
                <Loader2 className="w-12 h-12 text-blue-600 dark:text-blue-400 animate-spin mb-4" />
                <p className="text-gray-600 dark:text-gray-400">Loading data...</p>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">Spinner Loading</span>
            </div>

            {/* Skeleton Loading */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6 shadow-sm">
              <div className="animate-pulse h-48">
                <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded w-3/5 mb-4"></div>
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/5"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/5"></div>
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/5"></div>
                </div>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">Skeleton Loading</span>
            </div>

            {/* Progress Loading */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col justify-center h-48">
                <p className="text-gray-700 dark:text-gray-300 mb-3">Loading... 65%</p>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                  <div className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full" style={{ width: '65%' }}></div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Fetching customer data</p>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">Progress Loading</span>
            </div>
          </div>
        </div>

        {/* 2.2 Empty States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Empty States</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* No Data */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Inbox className="w-16 h-16 text-gray-400 dark:text-gray-500 mb-4" />
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-2">No customers found</p>
                <p className="text-sm text-gray-500 dark:text-gray-500">Try adjusting your filters</p>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">No Data State</span>
            </div>

            {/* No Search Results */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Search className="w-16 h-16 text-gray-400 dark:text-gray-500 mb-4" />
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">No results for "xyz"</p>
                <button className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-lg transition-colors">
                  Clear search
                </button>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">No Search Results</span>
            </div>

            {/* Empty List */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <div className="w-16 h-16 flex items-center justify-center text-4xl mb-4">📋</div>
                <p className="text-lg text-gray-600 dark:text-gray-400 mb-4">You haven't added any links yet</p>
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white rounded-lg transition-colors">
                  + Add your first link
                </button>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">Empty List State</span>
            </div>
          </div>
        </div>

        {/* 2.3 Error States */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Error States</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* API Error */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <AlertCircle className="w-16 h-16 text-red-500 dark:text-red-400 mb-4" />
                <p className="text-lg text-red-600 dark:text-red-400 mb-2">Failed to load data</p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Please try again later</p>
                <button className="px-4 py-2 bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600 text-white rounded-lg transition-colors">
                  Retry
                </button>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">API Error State</span>
            </div>

            {/* Network Error */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Wifi className="w-16 h-16 text-red-500 dark:text-red-400 mb-4" />
                <p className="text-lg text-red-600 dark:text-red-400 mb-2">Connection lost</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Check your internet connection</p>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">Network Error State</span>
            </div>

            {/* Permission Error */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-8 shadow-sm">
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Lock className="w-16 h-16 text-red-500 dark:text-red-400 mb-4" />
                <p className="text-lg text-red-600 dark:text-red-400 mb-2">Access denied</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">Contact administrator for access</p>
              </div>
              <span className="text-xs text-gray-500 mt-4 block text-center">Permission Error State</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Dark Mode States (Side-by-Side Comparison) */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Dark Mode States (Side-by-Side Comparison)</h2>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Compare light and dark mode variants of key component states
        </p>

        {/* Button States Comparison */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Button States</h3>
          <div className="grid grid-cols-2 gap-8">
            {/* Light Mode Column */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Light Mode</p>
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg p-6">
                <div className="flex flex-col gap-4">
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                    Default
                  </button>
                  <button className="px-4 py-2 bg-blue-700 text-white rounded-lg">
                    Hover
                  </button>
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg ring-2 ring-blue-500 ring-offset-2">
                    Focus
                  </button>
                </div>
              </div>
            </div>

            {/* Dark Mode Column */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Dark Mode</p>
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
                <div className="flex flex-col gap-4">
                  <button className="px-4 py-2 bg-blue-500 text-white rounded-lg">
                    Default
                  </button>
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                    Hover
                  </button>
                  <button className="px-4 py-2 bg-blue-500 text-white rounded-lg ring-2 ring-blue-400 ring-offset-2 ring-offset-gray-900">
                    Focus
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Input States Comparison */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Input States</h3>
          <div className="grid grid-cols-2 gap-8">
            {/* Light Mode Column */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Light Mode</p>
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg p-6">
                <div className="flex flex-col gap-4">
                  <input
                    type="text"
                    placeholder="Empty input..."
                    className="w-full px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400"
                  />
                  <input
                    type="text"
                    value="Focused input"
                    readOnly
                    className="w-full px-4 py-2 bg-white border-2 border-blue-500 rounded-lg text-gray-900 ring-2 ring-blue-500"
                  />
                  <div className="relative">
                    <input
                      type="text"
                      value="invalid-input"
                      readOnly
                      className="w-full px-4 py-2 pr-10 bg-white border border-red-500 rounded-lg text-gray-900"
                    />
                    <XCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-500" />
                  </div>
                </div>
              </div>
            </div>

            {/* Dark Mode Column */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Dark Mode</p>
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
                <div className="flex flex-col gap-4">
                  <input
                    type="text"
                    placeholder="Empty input..."
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-500"
                  />
                  <input
                    type="text"
                    value="Focused input"
                    readOnly
                    className="w-full px-4 py-2 bg-gray-800 border-2 border-blue-400 rounded-lg text-gray-100 ring-2 ring-blue-400"
                  />
                  <div className="relative">
                    <input
                      type="text"
                      value="invalid-input"
                      readOnly
                      className="w-full px-4 py-2 pr-10 bg-gray-800 border border-red-400 rounded-lg text-gray-100"
                    />
                    <XCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-red-400" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card States Comparison */}
        <div className="mb-12">
          <h3 className="text-gray-800 dark:text-gray-200 mb-6">Card States</h3>
          <div className="grid grid-cols-2 gap-8">
            {/* Light Mode Column */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Light Mode</p>
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg p-6">
                <div className="flex flex-col gap-4">
                  {/* Default Card */}
                  <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                    <h4 className="text-gray-900 mb-2">Default Card</h4>
                    <div className="space-y-2">
                      <div className="h-2 bg-gray-200 rounded w-full"></div>
                      <div className="h-2 bg-gray-200 rounded w-4/5"></div>
                    </div>
                  </div>

                  {/* Hover Card */}
                  <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-md transform scale-[1.02]">
                    <h4 className="text-gray-900 mb-2">Hover Card</h4>
                    <div className="space-y-2">
                      <div className="h-2 bg-gray-200 rounded w-full"></div>
                      <div className="h-2 bg-gray-200 rounded w-4/5"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dark Mode Column */}
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 font-medium">Dark Mode</p>
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6">
                <div className="flex flex-col gap-4">
                  {/* Default Card */}
                  <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 shadow-sm">
                    <h4 className="text-gray-100 mb-2">Default Card</h4>
                    <div className="space-y-2">
                      <div className="h-2 bg-gray-700 rounded w-full"></div>
                      <div className="h-2 bg-gray-700 rounded w-4/5"></div>
                    </div>
                  </div>

                  {/* Hover Card */}
                  <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 shadow-md transform scale-[1.02]">
                    <h4 className="text-gray-100 mb-2">Hover Card</h4>
                    <div className="space-y-2">
                      <div className="h-2 bg-gray-700 rounded w-full"></div>
                      <div className="h-2 bg-gray-700 rounded w-4/5"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Color Reference */}
        <div className="bg-purple-50 dark:bg-purple-900/20 border-l-4 border-purple-400 p-6 rounded-r-lg">
          <h4 className="text-purple-800 dark:text-purple-300 mb-3">Dark Mode Color Guidelines</h4>
          <div className="grid grid-cols-2 gap-4 text-sm text-purple-700 dark:text-purple-400">
            <div>
              <p className="font-medium mb-2">Light Mode Colors:</p>
              <ul className="space-y-1">
                <li>• Background: white, gray-50</li>
                <li>• Text: gray-900, gray-700</li>
                <li>• Borders: gray-200, gray-300</li>
                <li>• Primary: blue-600, blue-700</li>
              </ul>
            </div>
            <div>
              <p className="font-medium mb-2">Dark Mode Colors:</p>
              <ul className="space-y-1">
                <li>• Background: gray-800, gray-900</li>
                <li>• Text: gray-100, gray-300</li>
                <li>• Borders: gray-600, gray-700</li>
                <li>• Primary: blue-500, blue-400</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Developer Annotations */}
      <section className="mb-16">
        <h2 className="text-gray-900 dark:text-gray-100 mb-8">Developer Notes</h2>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-6 rounded-r-lg">
          <h4 className="text-yellow-800 dark:text-yellow-300 mb-4">Implementation Guidelines</h4>
          <ul className="space-y-2 text-sm text-yellow-700 dark:text-yellow-400">
            <li>• <strong>Transitions:</strong> All state changes should use 200ms duration</li>
            <li>• <strong>Hover states:</strong> Always use cursor: pointer for interactive elements</li>
            <li>• <strong>Focus ring:</strong> 2px solid with primary color (blue-500)</li>
            <li>• <strong>Disabled opacity:</strong> 0.5 for buttons and inputs</li>
            <li>• <strong>Loading spinner:</strong> Infinite rotation animation</li>
            <li>• <strong>Skeleton shimmer:</strong> Subtle pulse animation (animate-pulse)</li>
            <li>• <strong>Error states:</strong> Always provide actionable feedback or retry option</li>
            <li>• <strong>Empty states:</strong> Include helpful message and clear call-to-action</li>
          </ul>
        </div>
      </section>
    </div>
  );
}