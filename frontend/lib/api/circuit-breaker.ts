/**
 * Circuit Breaker Pattern Implementation
 *
 * Prevents cascading failures by tracking error rates and "opening" the circuit
 * when failure threshold is exceeded. Provides automatic recovery through half-open state.
 *
 * States:
 * - CLOSED: Normal operation, requests flow through
 * - OPEN: Circuit is open, requests fail immediately
 * - HALF_OPEN: Testing if service has recovered
 *
 * Features:
 * - Configurable failure threshold
 * - Automatic recovery attempts
 * - Time-based window for failure tracking
 * - Success rate monitoring
 */

/**
 * Circuit breaker states
 */
export enum CircuitState {
  CLOSED = 'CLOSED',     // Normal operation
  OPEN = 'OPEN',         // Circuit is open, failing fast
  HALF_OPEN = 'HALF_OPEN', // Testing if service recovered
}

/**
 * Circuit breaker configuration
 */
export interface CircuitBreakerOptions {
  /**
   * Failure threshold percentage (0-1) that triggers circuit open
   * @default 0.5 (50%)
   */
  failureThreshold?: number;

  /**
   * Minimum number of requests before circuit can open
   * @default 5
   */
  minimumRequests?: number;

  /**
   * Time window in ms for tracking failures
   * @default 60000 (1 minute)
   */
  windowMs?: number;

  /**
   * Time in ms to wait before attempting recovery (half-open)
   * @default 30000 (30 seconds)
   */
  resetTimeoutMs?: number;

  /**
   * Number of successful requests needed in half-open to close circuit
   * @default 2
   */
  successThreshold?: number;

  /**
   * Callback when circuit state changes
   */
  onStateChange?: (from: CircuitState, to: CircuitState) => void;

  /**
   * Callback when circuit opens
   */
  onOpen?: (stats: CircuitBreakerStats) => void;

  /**
   * Callback when circuit closes
   */
  onClose?: () => void;
}

/**
 * Circuit breaker statistics
 */
export interface CircuitBreakerStats {
  state: CircuitState;
  totalRequests: number;
  successCount: number;
  failureCount: number;
  failureRate: number;
  lastFailureTime?: number;
  lastSuccessTime?: number;
}

/**
 * Request record for tracking
 */
interface RequestRecord {
  timestamp: number;
  success: boolean;
}

/**
 * Circuit breaker error thrown when circuit is open
 */
export class CircuitBreakerError extends Error {
  constructor(
    public state: CircuitState,
    public stats: CircuitBreakerStats
  ) {
    super(`Circuit breaker is ${state}. Service may be experiencing issues.`);
    this.name = 'CircuitBreakerError';
  }
}

/**
 * Circuit Breaker implementation
 */
export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private requests: RequestRecord[] = [];
  private consecutiveSuccesses = 0;
  private openedAt?: number;
  private lastFailureTime?: number;
  private lastSuccessTime?: number;

  private readonly options: Required<Omit<CircuitBreakerOptions, 'onStateChange' | 'onOpen' | 'onClose'>>;
  private readonly onStateChange?: (from: CircuitState, to: CircuitState) => void;
  private readonly onOpen?: (stats: CircuitBreakerStats) => void;
  private readonly onClose?: () => void;

  constructor(private name: string, options: CircuitBreakerOptions = {}) {
    this.options = {
      failureThreshold: options.failureThreshold ?? 0.5,
      minimumRequests: options.minimumRequests ?? 5,
      windowMs: options.windowMs ?? 60000,
      resetTimeoutMs: options.resetTimeoutMs ?? 30000,
      successThreshold: options.successThreshold ?? 2,
    };

    this.onStateChange = options.onStateChange;
    this.onOpen = options.onOpen;
    this.onClose = options.onClose;
  }

  /**
   * Execute a function with circuit breaker protection
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    // Check if circuit should transition to half-open
    if (this.state === CircuitState.OPEN) {
      const timeSinceOpen = Date.now() - (this.openedAt || 0);
      if (timeSinceOpen >= this.options.resetTimeoutMs) {
        this.transitionTo(CircuitState.HALF_OPEN);
      } else {
        throw new CircuitBreakerError(this.state, this.getStats());
      }
    }

    // Execute the function
    try {
      const result = await fn();
      this.recordSuccess();
      return result;
    } catch (error) {
      this.recordFailure();
      throw error;
    }
  }

  /**
   * Record a successful request
   */
  private recordSuccess(): void {
    this.lastSuccessTime = Date.now();
    this.addRequest(true);

    if (this.state === CircuitState.HALF_OPEN) {
      this.consecutiveSuccesses++;
      if (this.consecutiveSuccesses >= this.options.successThreshold) {
        this.transitionTo(CircuitState.CLOSED);
        this.consecutiveSuccesses = 0;
      }
    }
  }

  /**
   * Record a failed request
   */
  private recordFailure(): void {
    this.lastFailureTime = Date.now();
    this.addRequest(false);

    if (this.state === CircuitState.HALF_OPEN) {
      // Immediately open if failure in half-open
      this.transitionTo(CircuitState.OPEN);
      this.consecutiveSuccesses = 0;
    } else if (this.state === CircuitState.CLOSED) {
      // Check if we should open the circuit
      this.checkThreshold();
    }
  }

  /**
   * Add request to history
   */
  private addRequest(success: boolean): void {
    const now = Date.now();
    this.requests.push({ timestamp: now, success });

    // Remove old requests outside the window
    this.cleanupOldRequests();
  }

  /**
   * Remove requests outside the time window
   */
  private cleanupOldRequests(): void {
    const cutoff = Date.now() - this.options.windowMs;
    this.requests = this.requests.filter(req => req.timestamp > cutoff);
  }

  /**
   * Check if failure threshold is exceeded
   */
  private checkThreshold(): void {
    this.cleanupOldRequests();

    if (this.requests.length < this.options.minimumRequests) {
      return; // Not enough data
    }

    const failures = this.requests.filter(req => !req.success).length;
    const failureRate = failures / this.requests.length;

    if (failureRate >= this.options.failureThreshold) {
      this.transitionTo(CircuitState.OPEN);
    }
  }

  /**
   * Transition to a new state
   */
  private transitionTo(newState: CircuitState): void {
    if (this.state === newState) {
      return;
    }

    const oldState = this.state;
    this.state = newState;

    // Handle state-specific logic
    if (newState === CircuitState.OPEN) {
      this.openedAt = Date.now();
      if (this.onOpen) {
        this.onOpen(this.getStats());
      }
    } else if (newState === CircuitState.CLOSED) {
      this.openedAt = undefined;
      this.requests = []; // Reset history when closing
      if (this.onClose) {
        this.onClose();
      }
    }

    // Notify state change
    if (this.onStateChange) {
      this.onStateChange(oldState, newState);
    }

    // Log state change
    console.warn(
      `[CircuitBreaker:${this.name}] State changed: ${oldState} -> ${newState}`
    );
  }

  /**
   * Get current statistics
   */
  getStats(): CircuitBreakerStats {
    this.cleanupOldRequests();

    const totalRequests = this.requests.length;
    const successCount = this.requests.filter(req => req.success).length;
    const failureCount = totalRequests - successCount;
    const failureRate = totalRequests > 0 ? failureCount / totalRequests : 0;

    return {
      state: this.state,
      totalRequests,
      successCount,
      failureCount,
      failureRate,
      lastFailureTime: this.lastFailureTime,
      lastSuccessTime: this.lastSuccessTime,
    };
  }

  /**
   * Get current state
   */
  getState(): CircuitState {
    return this.state;
  }

  /**
   * Manually reset the circuit breaker
   */
  reset(): void {
    this.transitionTo(CircuitState.CLOSED);
    this.requests = [];
    this.consecutiveSuccesses = 0;
    this.openedAt = undefined;
    this.lastFailureTime = undefined;
    this.lastSuccessTime = undefined;
  }

  /**
   * Check if circuit is currently allowing requests
   */
  isAvailable(): boolean {
    if (this.state === CircuitState.CLOSED || this.state === CircuitState.HALF_OPEN) {
      return true;
    }

    // Check if enough time has passed to try half-open
    if (this.state === CircuitState.OPEN && this.openedAt) {
      const timeSinceOpen = Date.now() - this.openedAt;
      return timeSinceOpen >= this.options.resetTimeoutMs;
    }

    return false;
  }
}

/**
 * Circuit Breaker Manager for multiple endpoints
 */
export class CircuitBreakerManager {
  private breakers = new Map<string, CircuitBreaker>();
  private defaultOptions: CircuitBreakerOptions;

  constructor(defaultOptions: CircuitBreakerOptions = {}) {
    this.defaultOptions = defaultOptions;
  }

  /**
   * Get or create a circuit breaker for an endpoint
   */
  getBreaker(name: string, options?: CircuitBreakerOptions): CircuitBreaker {
    if (!this.breakers.has(name)) {
      const breakerOptions = { ...this.defaultOptions, ...options };
      this.breakers.set(name, new CircuitBreaker(name, breakerOptions));
    }
    return this.breakers.get(name)!;
  }

  /**
   * Execute a function with circuit breaker protection
   */
  async execute<T>(
    name: string,
    fn: () => Promise<T>,
    options?: CircuitBreakerOptions
  ): Promise<T> {
    const breaker = this.getBreaker(name, options);
    return breaker.execute(fn);
  }

  /**
   * Get statistics for all circuit breakers
   */
  getAllStats(): Map<string, CircuitBreakerStats> {
    const stats = new Map<string, CircuitBreakerStats>();
    this.breakers.forEach((breaker, name) => {
      stats.set(name, breaker.getStats());
    });
    return stats;
  }

  /**
   * Reset all circuit breakers
   */
  resetAll(): void {
    this.breakers.forEach(breaker => breaker.reset());
  }

  /**
   * Remove a circuit breaker
   */
  remove(name: string): void {
    this.breakers.delete(name);
  }

  /**
   * Clear all circuit breakers
   */
  clear(): void {
    this.breakers.clear();
  }
}

/**
 * Create a function wrapped with circuit breaker protection
 */
export function withCircuitBreaker<TArgs extends any[], TResult>(
  name: string,
  fn: (...args: TArgs) => Promise<TResult>,
  options: CircuitBreakerOptions = {}
): (...args: TArgs) => Promise<TResult> {
  const breaker = new CircuitBreaker(name, options);

  return async (...args: TArgs): Promise<TResult> => {
    return breaker.execute(() => fn(...args));
  };
}

/**
 * Global circuit breaker manager instance
 */
export const globalCircuitBreaker = new CircuitBreakerManager({
  failureThreshold: 0.5,
  minimumRequests: 5,
  windowMs: 60000,
  resetTimeoutMs: 30000,
  successThreshold: 2,
  onStateChange: (from, to) => {
    console.log(`[Global Circuit Breaker] State changed: ${from} -> ${to}`);
  },
});

/**
 * Export default
 */
export default {
  CircuitBreaker,
  CircuitBreakerManager,
  CircuitBreakerError,
  CircuitState,
  withCircuitBreaker,
  globalCircuitBreaker,
};
