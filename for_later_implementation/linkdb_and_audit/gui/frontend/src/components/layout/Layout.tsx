import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

/**
 * Main Layout Component
 * 
 * Wraps all pages with sidebar and header
 * Uses React Router's Outlet to render child routes
 * 
 * Structure:
 * - Sidebar (left, fixed width: 256px)
 * - Main content area (right)
 *   - Header (top)
 *   - Page content (Outlet)
 */
export const Layout: React.FC = () => {
  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 overflow-hidden">
      {/* Sidebar - Fixed width 256px (w-64), scrollable if needed */}
      <div className="flex-shrink-0 w-64 overflow-y-auto">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header - Fixed height 64px (h-16) */}
        <div className="flex-shrink-0">
          <Header />
        </div>

        {/* Page Content - Scrollable */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden bg-gray-100 dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};