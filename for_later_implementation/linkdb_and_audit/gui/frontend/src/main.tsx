import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import App from './App';
import './index.css';

// Initialize dark mode from localStorage
const savedTheme = localStorage.getItem('linkdb-ui');
if (savedTheme) {
  try {
    const uiState = JSON.parse(savedTheme);
    if (uiState.state?.isDarkMode) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    console.error('Failed to parse theme from localStorage', e);
  }
}

/**
 * Configure React Query Client
 * 
 * Default options:
 * - 5 minute stale time (matches backend cache)
 * - 1 retry on error
 * - No refetch on window focus (can be enabled per-query)
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
    mutations: {
      retry: 0, // No retries for mutations
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      {/* React Query DevTools - only in development */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </React.StrictMode>
);