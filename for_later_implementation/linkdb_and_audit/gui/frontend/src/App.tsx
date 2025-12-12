import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/layout';
import { ErrorBoundary, ToastProvider } from './components/common';
import {
  Dashboard,
  Customers,
  CustomerDetail,
  Links,
  Analysis,
  Reports,
  NotFound,
} from './pages';

/**
 * Main App Component
 * 
 * Sets up React Router with all routes
 * Wraps everything in ErrorBoundary for error handling
 * 
 * Routes:
 * - / → Redirect to /dashboard
 * - /dashboard → Dashboard page
 * - /customers → Customers list
 * - /customers/:id → Customer detail
 * - /links → Links page (placeholder)
 * - /analysis → Analysis page (placeholder)
 * - /reports → Reports page (placeholder)
 * - * → 404 Not Found
 */
function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              {/* Root redirect to dashboard */}
              <Route index element={<Navigate to="/dashboard" replace />} />

              {/* Main routes */}
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<CustomerDetail />} />
              <Route path="links" element={<Links />} />
              <Route path="analysis" element={<Analysis />} />
              <Route path="reports" element={<Reports />} />

              {/* 404 catch-all */}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;