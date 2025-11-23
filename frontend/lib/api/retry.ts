/**
 * Retry Logic Infrastructure
 *
 * Provides configurable retry logic with exponential backoff for API requests.
 * Handles transient failures gracefully to improve reliability.
 *
 * Features:
 * - Configurable retry attempts
 * - Exponential backoff
 * - Custom retry conditions
 * - Retryable HTTP status codes
 */

export interface RetryOptions {
  /**
   * Maximum number of retry attempts
   * @default 3
   */
  maxAttempts?: number;

  /**
   * Initial delay in milliseconds before first retry
   * @default 1000
   */
  delayMs?: number;

  /**
   * Whether to use exponential backoff (delay doubles each retry)
   * @default true
   */
  exponentialBackoff?: boolean;

  /**
   * HTTP status codes that should trigger a retry
   * @default [408, 429, 500, 502, 503, 504]
   */
  retryableStatuses?: number[];

  /**
   * Custom function to determine if an error should be retried
   * Overrides retryableStatuses if provided
   */
  shouldRetry?: (error: any) => boolean;

  /**
   * Maximum delay in milliseconds (caps exponential backoff)
   * @default 30000
   */
  maxDelayMs?: number;

  /**
   * Callback invoked before each retry attempt
   */
  onRetry?: (error: any, attempt: number, delayMs: number) => void;
}

/**
 * Default retry configuration
 */
const DEFAULT_OPTIONS: Required<Omit<RetryOptions, 'shouldRetry' | 'onRetry'>> = {
  maxAttempts: 3,
  delayMs: 1000,
  exponentialBackoff: true,
  retryableStatuses: [408, 429, 500, 502, 503, 504],
  maxDelayMs: 30000,
};

/**
 * Sleep for a specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Calculate delay for current attempt using exponential backoff
 */
function calculateDelay(
  baseDelay: number,
  attempt: number,
  exponentialBackoff: boolean,
  maxDelay: number
): number {
  if (!exponentialBackoff) {
    return baseDelay;
  }

  // Exponential backoff: delay * 2^(attempt - 1)
  // Attempt 1: 1s, Attempt 2: 2s, Attempt 3: 4s
  const delay = baseDelay * Math.pow(2, attempt - 1);
  return Math.min(delay, maxDelay);
}

/**
 * Determine if an error should be retried based on HTTP status
 */
function isRetryableError(error: any, retryableStatuses: number[]): boolean {
  // Check if error has a response with status code
  if (error?.response?.status) {
    return retryableStatuses.includes(error.response.status);
  }

  // Check if error is a network error (no response)
  if (error?.request && !error?.response) {
    return true; // Retry network errors
  }

  // Check for timeout errors
  if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
    return true;
  }

  return false;
}

/**
 * Execute a function with retry logic
 *
 * @param fn - Function to execute (should return a Promise)
 * @param options - Retry configuration options
 * @returns Promise that resolves with the function result or rejects after max attempts
 *
 * @example
 * ```typescript
 * const data = await withRetry(
 *   () => apiClient.get('/endpoint'),
 *   { maxAttempts: 3, exponentialBackoff: true }
 * );
 * ```
 *
 * @example
 * ```typescript
 * // Custom retry condition
 * const data = await withRetry(
 *   () => apiClient.post('/billing/charge'),
 *   {
 *     maxAttempts: 5,
 *     shouldRetry: (error) => error.response?.status === 503,
 *     onRetry: (error, attempt, delay) => {
 *       console.log(`Retrying after ${delay}ms (attempt ${attempt})`)
 *     }
 *   }
 * );
 * ```
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts,
    delayMs,
    exponentialBackoff,
    retryableStatuses,
    maxDelayMs,
  } = { ...DEFAULT_OPTIONS, ...options };

  const { shouldRetry, onRetry } = options;

  let lastError: any;
  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt++;

    try {
      // Execute the function
      const result = await fn();
      return result;
    } catch (error) {
      lastError = error;

      // Check if we should retry
      const shouldRetryError = shouldRetry
        ? shouldRetry(error)
        : isRetryableError(error, retryableStatuses);

      // If this is the last attempt or error is not retryable, throw
      if (attempt >= maxAttempts || !shouldRetryError) {
        throw error;
      }

      // Calculate delay for this retry
      const delay = calculateDelay(delayMs, attempt, exponentialBackoff, maxDelayMs);

      // Invoke retry callback if provided
      if (onRetry) {
        onRetry(error, attempt, delay);
      }

      // Log retry attempt (can be disabled in production)
      if (process.env.NODE_ENV !== 'production') {
        console.warn(
          `[Retry] Attempt ${attempt}/${maxAttempts} failed. Retrying in ${delay}ms...`,
          error?.message || error
        );
      }

      // Wait before retrying
      await sleep(delay);
    }
  }

  // This should never be reached, but TypeScript needs it
  throw lastError;
}

/**
 * Create a retryable version of an async function
 *
 * @param fn - Function to wrap with retry logic
 * @param options - Default retry options for this function
 * @returns New function that automatically retries on failure
 *
 * @example
 * ```typescript
 * const fetchDataWithRetry = retryable(
 *   async (id: string) => apiClient.get(`/data/${id}`),
 *   { maxAttempts: 5, exponentialBackoff: true }
 * );
 *
 * const data = await fetchDataWithRetry('123');
 * ```
 */
export function retryable<TArgs extends any[], TResult>(
  fn: (...args: TArgs) => Promise<TResult>,
  options: RetryOptions = {}
): (...args: TArgs) => Promise<TResult> {
  return async (...args: TArgs): Promise<TResult> => {
    return withRetry(() => fn(...args), options);
  };
}

/**
 * Retry-specific error class
 */
export class RetryError extends Error {
  constructor(
    message: string,
    public attempts: number,
    public lastError: any
  ) {
    super(message);
    this.name = 'RetryError';
  }
}

/**
 * Wrap a function to throw RetryError with attempt information
 */
export async function withRetryError<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxAttempts = options.maxAttempts || DEFAULT_OPTIONS.maxAttempts;

  try {
    return await withRetry(fn, options);
  } catch (error) {
    throw new RetryError(
      `Failed after ${maxAttempts} attempts`,
      maxAttempts,
      error
    );
  }
}

/**
 * Pre-configured retry strategies for common scenarios
 */
export const RetryStrategies = {
  /**
   * Standard retry for general API calls
   * 3 attempts, 1s -> 2s -> 4s delays
   */
  standard: {
    maxAttempts: 3,
    delayMs: 1000,
    exponentialBackoff: true,
  } as RetryOptions,

  /**
   * Aggressive retry for critical operations
   * 5 attempts, exponential backoff
   */
  aggressive: {
    maxAttempts: 5,
    delayMs: 1000,
    exponentialBackoff: true,
  } as RetryOptions,

  /**
   * Conservative retry for expensive operations
   * 2 attempts, 2s delay
   */
  conservative: {
    maxAttempts: 2,
    delayMs: 2000,
    exponentialBackoff: false,
  } as RetryOptions,

  /**
   * Quick retry for fast operations
   * 3 attempts, 500ms -> 1s -> 2s delays
   */
  quick: {
    maxAttempts: 3,
    delayMs: 500,
    exponentialBackoff: true,
  } as RetryOptions,

  /**
   * Network-only retry (only retry network errors, not HTTP errors)
   */
  networkOnly: {
    maxAttempts: 3,
    delayMs: 1000,
    exponentialBackoff: true,
    shouldRetry: (error: any) => {
      // Only retry if there's no response (network error)
      return !!error?.request && !error?.response;
    },
  } as RetryOptions,

  /**
   * Rate limit retry (specifically for 429 errors)
   */
  rateLimit: {
    maxAttempts: 5,
    delayMs: 2000,
    exponentialBackoff: true,
    retryableStatuses: [429],
    maxDelayMs: 60000, // Wait up to 1 minute for rate limits
  } as RetryOptions,
};

/**
 * Export default instance for convenience
 */
export default {
  withRetry,
  retryable,
  withRetryError,
  RetryStrategies,
  RetryError,
};
