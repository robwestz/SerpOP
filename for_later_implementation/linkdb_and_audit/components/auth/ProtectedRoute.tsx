/**
 * Protected Route Component
 * 
 * Wrapper component that requires authentication to access.
 * Redirects to login page if user is not authenticated.
 * 
 * @component
 * @example
 * ```tsx
 * <ProtectedRoute>
 *   <Dashboard />
 * </ProtectedRoute>
 * ```
 */

import { ReactNode } from 'react';
import { useAuth } from '../../contexts/AuthContext';

interface ProtectedRouteProps {
  children: ReactNode;
  /** Required role to access this route */
  requiredRole?: 'admin' | 'user' | 'readonly';
}

export default function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  // Show loading state while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400 mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Not authenticated - show login prompt
  if (!isAuthenticated) {
    // Quick admin login handler
    const handleQuickAdminLogin = () => {
      // Create admin user
      const adminUser = {
        id: 'admin-001',
        email: 'admin@linkdb.com',
        name: 'Admin User',
        role: 'admin' as const,
        createdAt: new Date().toISOString()
      };
      const token = 'admin-token-' + Date.now();
      
      // Save to localStorage
      localStorage.setItem('auth_token', token);
      localStorage.setItem('auth_user', JSON.stringify(adminUser));
      
      // Redirect to dashboard (force page reload to trigger auth check)
      window.location.href = '#/dashboard';
      window.location.reload();
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
            <div className="text-6xl mb-4">🔒</div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Authentication Required
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Please log in to access this page.
            </p>
            
            {/* Quick Admin Login for Demo/Dev */}
            <button
              onClick={handleQuickAdminLogin}
              className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium mb-3"
            >
              🚀 Quick Login as Admin
            </button>
            
            <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
              Demo mode: Full access to all projects and data
            </p>
            
            {/* Alternative: Go to Login Page */}
            <button
              onClick={() => window.location.href = '#/login'}
              className="w-full px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Or Go to Login Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Check role-based access
  if (requiredRole && user) {
    const roleHierarchy = { readonly: 0, user: 1, admin: 2 };
    const userRoleLevel = roleHierarchy[user.role];
    const requiredRoleLevel = roleHierarchy[requiredRole];

    if (userRoleLevel < requiredRoleLevel) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="max-w-md w-full mx-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
              <div className="text-6xl mb-4">⛔</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                Access Denied
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-2">
                You don't have permission to access this page.
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mb-6">
                Required role: <strong>{requiredRole}</strong> | Your role: <strong>{user.role}</strong>
              </p>
              <button
                onClick={() => window.location.href = '#/dashboard'}
                className="w-full px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      );
    }
  }

  // Authenticated and authorized - render children
  return <>{children}</>;
}