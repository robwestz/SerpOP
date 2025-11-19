/**
 * React Hooks for API Request Management
 *
 * Provides hooks for managing API requests with automatic cancellation
 * on component unmount.
 */

import { useEffect, useRef, useCallback } from 'react'
import { RequestManager } from './client'

/**
 * Hook for managing cancellable requests
 *
 * Returns a RequestManager instance that automatically cancels
 * all requests when the component unmounts.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const requestManager = useCancellableRequest();
 *
 *   const fetchData = async () => {
 *     const controller = requestManager.createController('fetchData');
 *     try {
 *       const data = await apiClient.get('/data', {
 *         signal: controller.signal
 *       });
 *       setData(data);
 *     } catch (error) {
 *       if (error.name === 'AbortError') {
 *         console.log('Request cancelled');
 *       }
 *     }
 *   };
 *
 *   return <button onClick={fetchData}>Fetch Data</button>;
 * }
 * ```
 */
export function useCancellableRequest(): RequestManager {
  const managerRef = useRef<RequestManager>()

  if (!managerRef.current) {
    managerRef.current = new RequestManager()
  }

  useEffect(() => {
    const manager = managerRef.current!

    // Cancel all requests when component unmounts
    return () => {
      manager.cancelAll()
    }
  }, [])

  return managerRef.current
}

/**
 * Hook for managing a single cancellable request
 *
 * Automatically cancels the previous request when a new one is initiated
 * or when the component unmounts.
 *
 * @param key - Unique key for this request
 *
 * @example
 * ```tsx
 * function SearchComponent() {
 *   const [query, setQuery] = useState('');
 *   const controller = useCancellableRequestKey('search');
 *
 *   const search = async () => {
 *     try {
 *       const results = await apiClient.get('/search', {
 *         params: { q: query },
 *         signal: controller.signal
 *       });
 *       setResults(results);
 *     } catch (error) {
 *       if (error.name !== 'AbortError') {
 *         console.error('Search failed:', error);
 *       }
 *     }
 *   };
 *
 *   useEffect(() => {
 *     search();
 *   }, [query]);
 * }
 * ```
 */
export function useCancellableRequestKey(key: string): AbortController {
  const managerRef = useRef<RequestManager>()
  const controllerRef = useRef<AbortController>()

  if (!managerRef.current) {
    managerRef.current = new RequestManager()
  }

  // Create or get controller for this key
  if (!controllerRef.current || controllerRef.current.signal.aborted) {
    controllerRef.current = managerRef.current.createController(key)
  }

  useEffect(() => {
    const manager = managerRef.current!

    // Cancel request when component unmounts
    return () => {
      manager.cancelRequest(key)
    }
  }, [key])

  return controllerRef.current
}

/**
 * Hook for creating an abort signal that cancels on unmount
 *
 * Simple hook that returns a fresh AbortSignal for each request.
 * The signal is automatically aborted when the component unmounts.
 *
 * @example
 * ```tsx
 * function DataFetcher() {
 *   const signal = useAbortSignal();
 *
 *   const fetchData = async () => {
 *     const data = await apiClient.get('/data', { signal });
 *     return data;
 *   };
 * }
 * ```
 */
export function useAbortSignal(): AbortSignal {
  const controllerRef = useRef<AbortController>()

  if (!controllerRef.current) {
    controllerRef.current = new AbortController()
  }

  useEffect(() => {
    const controller = controllerRef.current!

    return () => {
      controller.abort()
    }
  }, [])

  return controllerRef.current.signal
}

/**
 * Hook for debounced cancellable requests
 *
 * Automatically cancels the previous request and debounces new requests.
 * Useful for search inputs and auto-complete.
 *
 * @param callback - Function to execute after debounce
 * @param delay - Debounce delay in milliseconds
 * @param deps - Dependencies array (like useEffect)
 *
 * @example
 * ```tsx
 * function SearchBox() {
 *   const [query, setQuery] = useState('');
 *   const [results, setResults] = useState([]);
 *
 *   useDebouncedRequest(
 *     async (signal) => {
 *       if (!query) return;
 *       const data = await apiClient.get('/search', {
 *         params: { q: query },
 *         signal
 *       });
 *       setResults(data);
 *     },
 *     500,
 *     [query]
 *   );
 *
 *   return <input value={query} onChange={(e) => setQuery(e.target.value)} />;
 * }
 * ```
 */
export function useDebouncedRequest(
  callback: (signal: AbortSignal) => Promise<void>,
  delay: number,
  deps: React.DependencyList
): void {
  const managerRef = useRef<RequestManager>()
  const timeoutRef = useRef<NodeJS.Timeout>()

  if (!managerRef.current) {
    managerRef.current = new RequestManager()
  }

  useEffect(() => {
    const manager = managerRef.current!

    // Clear previous timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Cancel previous request
    manager.cancelRequest('debounced')

    // Set new timeout
    timeoutRef.current = setTimeout(async () => {
      const controller = manager.createController('debounced')
      try {
        await callback(controller.signal)
      } catch (error) {
        if ((error as any)?.name !== 'AbortError') {
          console.error('Debounced request failed:', error)
        }
      }
    }, delay)

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      manager.cancelRequest('debounced')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/**
 * Export all hooks
 */
export default {
  useCancellableRequest,
  useCancellableRequestKey,
  useAbortSignal,
  useDebouncedRequest,
}
