/**
 * useLocalStorage Hook
 * 
 * Syncs state with localStorage for persistence across sessions
 * 
 * @hook
 * @example
 * ```tsx
 * const [theme, setTheme] = useLocalStorage('theme', 'light');
 * const [filters, setFilters] = useLocalStorage('filters', {});
 * ```
 */

import { useState, useEffect } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  // Get initial value from localStorage or use provided initialValue
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  });

  // Update localStorage when state changes
  const setValue = (value: T | ((val: T) => T)) => {
    try {
      // Allow value to be a function (like useState)
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      
      setStoredValue(valueToStore);
      
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
    }
  };

  return [storedValue, setValue];
}

/**
 * Clear all localStorage items with a specific prefix
 */
export function clearLocalStoragePrefix(prefix: string) {
  const keys = Object.keys(localStorage);
  keys.forEach(key => {
    if (key.startsWith(prefix)) {
      localStorage.removeItem(key);
    }
  });
}

/**
 * Get all localStorage items with a specific prefix
 */
export function getLocalStoragePrefix(prefix: string): { [key: string]: any } {
  const keys = Object.keys(localStorage);
  const result: { [key: string]: any } = {};
  
  keys.forEach(key => {
    if (key.startsWith(prefix)) {
      try {
        result[key] = JSON.parse(localStorage.getItem(key) || '');
      } catch (error) {
        result[key] = localStorage.getItem(key);
      }
    }
  });
  
  return result;
}
