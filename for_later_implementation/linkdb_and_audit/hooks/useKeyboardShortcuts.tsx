/**
 * useKeyboardShortcuts Hook
 * 
 * Provides keyboard shortcuts for power users
 * 
 * Shortcuts:
 * - Cmd/Ctrl + K: Focus search
 * - Cmd/Ctrl + /: Toggle theme
 * - Cmd/Ctrl + 1-8: Navigate to pages
 * - Escape: Close modals/clear selection
 * 
 * @hook
 * @example
 * ```tsx
 * useKeyboardShortcuts({
 *   onSearch: () => setSearchOpen(true),
 *   onToggleTheme: () => setDarkMode(!darkMode),
 *   onNavigate: (page) => navigate(page)
 * });
 * ```
 */

import { useEffect } from 'react';

interface KeyboardShortcutHandlers {
  onSearch?: () => void;
  onToggleTheme?: () => void;
  onNavigate?: (route: string) => void;
  onEscape?: () => void;
}

const ROUTE_MAP: { [key: string]: string } = {
  '1': 'dashboard',
  '2': 'customers',
  '3': 'customer-analysis',
  '4': 'link-explorer',
  '5': 'competitive',
  '6': 'ai-chat',
  '7': 'settings',
  '8': 'component-states',
  '9': 'data-visualization'
};

export function useKeyboardShortcuts(handlers: KeyboardShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifierKey = isMac ? event.metaKey : event.ctrlKey;
      
      // Cmd/Ctrl + K: Focus search
      if (modifierKey && event.key === 'k') {
        event.preventDefault();
        handlers.onSearch?.();
        return;
      }
      
      // Cmd/Ctrl + /: Toggle theme
      if (modifierKey && event.key === '/') {
        event.preventDefault();
        handlers.onToggleTheme?.();
        return;
      }
      
      // Cmd/Ctrl + 1-8: Navigate to pages
      if (modifierKey && event.key in ROUTE_MAP) {
        event.preventDefault();
        const route = ROUTE_MAP[event.key];
        handlers.onNavigate?.(route);
        return;
      }
      
      // Escape: Clear/close
      if (event.key === 'Escape') {
        handlers.onEscape?.();
        return;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handlers]);
}

/**
 * Get keyboard shortcut display text
 */
export function getShortcutText(action: string): string {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const mod = isMac ? '⌘' : 'Ctrl';
  
  const shortcuts: { [key: string]: string } = {
    'search': `${mod}+K`,
    'theme': `${mod}+/`,
    'dashboard': `${mod}+1`,
    'customers': `${mod}+2`,
    'analysis': `${mod}+3`,
    'links': `${mod}+4`,
    'competitive': `${mod}+5`,
    'ai': `${mod}+6`,
    'settings': `${mod}+7`,
    'component-states': `${mod}+8`,
    'data-visualization': `${mod}+9`
  };
  
  return shortcuts[action] || '';
}