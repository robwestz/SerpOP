import React from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '@components/common';
import { Sun, Moon, Bell, User } from 'lucide-react';

/**
 * Get page title from route path
 */
const getPageTitle = (pathname: string): string => {
  const routes: Record<string, string> = {
    '/dashboard': 'Dashboard',
    '/customers': 'Customers',
    '/links': 'Links',
    '/analysis': 'Analysis',
    '/reports': 'Reports',
  };

  // Check for exact match
  if (routes[pathname]) {
    return routes[pathname];
  }

  // Check for customer detail page
  if (pathname.startsWith('/customers/')) {
    return 'Customer Details';
  }

  // Default
  return 'LinkDB Analytics';
};

/**
 * Header Component
 * 
 * Top navigation bar (height: 64px)
 * Shows page title and actions (theme toggle, notifications, user menu)
 */
export const Header: React.FC = () => {
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);

  const [isDarkMode, setIsDarkMode] = React.useState(() => {
    // Check localStorage for saved theme preference
    const saved = localStorage.getItem('linkdb-ui');
    if (saved) {
      try {
        const { state } = JSON.parse(saved);
        return state?.isDarkMode || false;
      } catch {
        return false;
      }
    }
    return false;
  });

  // Sync with document class on mount
  React.useEffect(() => {
    const saved = localStorage.getItem('linkdb-ui');
    if (saved) {
      try {
        const { state } = JSON.parse(saved);
        const savedDarkMode = state?.isDarkMode || false;
        setIsDarkMode(savedDarkMode);
        if (savedDarkMode) {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);

    // Update document class
    if (newMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Save to localStorage
    const uiState = {
      state: { isDarkMode: newMode },
      version: 0,
    };
    localStorage.setItem('linkdb-ui', JSON.stringify(uiState));
  };

  return (
    <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div className="h-full px-6 flex items-center justify-between">
        {/* Left: Page Title */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {pageTitle}
          </h2>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center space-x-3">
          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? (
              <Sun size={20} />
            ) : (
              <Moon size={20} />
            )}
          </Button>

          {/* Notifications (future) */}
          <Button
            variant="ghost"
            size="sm"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell size={20} />
          </Button>

          {/* User Menu (future) */}
          <Button
            variant="ghost"
            size="sm"
            aria-label="User menu"
            title="User menu"
          >
            <User size={20} />
          </Button>
        </div>
      </div>
    </header>
  );
};