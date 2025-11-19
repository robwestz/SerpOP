import { Job } from 'bullmq';
import { Logger } from '../../utils/logger';

export type RetryStrategy =
  | 'exponential'
  | 'linear'
  | 'fixed'
  | 'fibonacci'
  | 'custom';

export interface RetryConfig {
  strategy: RetryStrategy;
  maxAttempts: number;
  baseDelay?: number; // milliseconds
  maxDelay?: number; // milliseconds
  multiplier?: number; // for exponential/linear
  jitter?: boolean; // add randomness to delays
  customDelays?: number[]; // for custom strategy
  backoffFunction?: (attempt: number) => number;
  shouldRetry?: (error: Error, attempt: number) => boolean;
}

export interface RetryResult {
  shouldRetry: boolean;
  delay: number;
  reason?: string;
}

export class JobRetryStrategies {
  private static instance: JobRetryStrategies;
  private logger: Logger;
  private retryConfigs: Map<string, RetryConfig> = new Map();

  // Default retry configurations by queue/job type
  private defaults: Record<string, RetryConfig> = {
    default: {
      strategy: 'exponential',
      maxAttempts: 3,
      baseDelay: 1000,
      maxDelay: 60000,
      multiplier: 2,
      jitter: true,
    },
    email: {
      strategy: 'exponential',
      maxAttempts: 5,
      baseDelay: 2000,
      maxDelay: 300000, // 5 minutes
      multiplier: 2,
      jitter: true,
    },
    sync: {
      strategy: 'fibonacci',
      maxAttempts: 4,
      baseDelay: 5000,
      maxDelay: 600000, // 10 minutes
      jitter: false,
    },
    rankings: {
      strategy: 'linear',
      maxAttempts: 3,
      baseDelay: 10000,
      maxDelay: 180000, // 3 minutes
      multiplier: 1.5,
      jitter: true,
    },
    backlinks: {
      strategy: 'linear',
      maxAttempts: 3,
      baseDelay: 15000,
      maxDelay: 300000, // 5 minutes
      multiplier: 1.5,
      jitter: true,
    },
    reports: {
      strategy: 'exponential',
      maxAttempts: 2,
      baseDelay: 30000,
      maxDelay: 600000, // 10 minutes
      multiplier: 3,
      jitter: false,
    },
  };

  private constructor() {
    this.logger = new Logger('JobRetryStrategies');
  }

  public static getInstance(): JobRetryStrategies {
    if (!JobRetryStrategies.instance) {
      JobRetryStrategies.instance = new JobRetryStrategies();
    }
    return JobRetryStrategies.instance;
  }

  public calculateRetryDelay(
    queueName: string,
    attemptNumber: number,
    error?: Error
  ): RetryResult {
    const config = this.retryConfigs.get(queueName) || this.defaults[queueName] || this.defaults.default;

    // Check if we should retry at all
    if (attemptNumber >= config.maxAttempts) {
      return {
        shouldRetry: false,
        delay: 0,
        reason: 'Maximum retry attempts reached',
      };
    }

    // Check custom shouldRetry function
    if (config.shouldRetry && error) {
      const shouldRetry = config.shouldRetry(error, attemptNumber);
      if (!shouldRetry) {
        return {
          shouldRetry: false,
          delay: 0,
          reason: 'Custom retry condition not met',
        };
      }
    }

    // Calculate delay based on strategy
    let delay = this.calculateDelay(config, attemptNumber);

    // Apply max delay cap
    if (config.maxDelay) {
      delay = Math.min(delay, config.maxDelay);
    }

    // Apply jitter if enabled
    if (config.jitter) {
      delay = this.applyJitter(delay);
    }

    return {
      shouldRetry: true,
      delay,
    };
  }

  private calculateDelay(config: RetryConfig, attemptNumber: number): number {
    const baseDelay = config.baseDelay || 1000;

    switch (config.strategy) {
      case 'exponential':
        return this.exponentialBackoff(baseDelay, attemptNumber, config.multiplier || 2);

      case 'linear':
        return this.linearBackoff(baseDelay, attemptNumber, config.multiplier || 1);

      case 'fixed':
        return baseDelay;

      case 'fibonacci':
        return this.fibonacciBackoff(baseDelay, attemptNumber);

      case 'custom':
        if (config.customDelays && config.customDelays[attemptNumber]) {
          return config.customDelays[attemptNumber];
        }
        if (config.backoffFunction) {
          return config.backoffFunction(attemptNumber);
        }
        return baseDelay;

      default:
        return this.exponentialBackoff(baseDelay, attemptNumber, 2);
    }
  }

  private exponentialBackoff(baseDelay: number, attempt: number, multiplier: number): number {
    return baseDelay * Math.pow(multiplier, attempt);
  }

  private linearBackoff(baseDelay: number, attempt: number, multiplier: number): number {
    return baseDelay + (baseDelay * multiplier * attempt);
  }

  private fibonacciBackoff(baseDelay: number, attempt: number): number {
    const fib = this.fibonacci(attempt + 1);
    return baseDelay * fib;
  }

  private fibonacci(n: number): number {
    if (n <= 1) return 1;
    if (n === 2) return 2;

    let a = 1, b = 2;
    for (let i = 3; i <= n; i++) {
      const temp = a + b;
      a = b;
      b = temp;
    }
    return b;
  }

  private applyJitter(delay: number, jitterFactor: number = 0.1): number {
    const jitter = delay * jitterFactor * (Math.random() * 2 - 1); // +/- jitterFactor
    return Math.max(0, delay + jitter);
  }

  // ============================================================================
  // Configuration Management
  // ============================================================================

  public setRetryConfig(queueName: string, config: RetryConfig): void {
    this.retryConfigs.set(queueName, config);
    this.logger.info(`Retry config set for queue: ${queueName}`, config);
  }

  public getRetryConfig(queueName: string): RetryConfig {
    return this.retryConfigs.get(queueName) || this.defaults[queueName] || this.defaults.default;
  }

  public removeRetryConfig(queueName: string): void {
    this.retryConfigs.delete(queueName);
    this.logger.info(`Retry config removed for queue: ${queueName}`);
  }

  // ============================================================================
  // Predefined Strategies
  // ============================================================================

  public static createExponentialBackoff(
    maxAttempts: number = 3,
    baseDelay: number = 1000,
    multiplier: number = 2,
    maxDelay: number = 60000
  ): RetryConfig {
    return {
      strategy: 'exponential',
      maxAttempts,
      baseDelay,
      multiplier,
      maxDelay,
      jitter: true,
    };
  }

  public static createLinearBackoff(
    maxAttempts: number = 3,
    baseDelay: number = 5000,
    multiplier: number = 1,
    maxDelay: number = 60000
  ): RetryConfig {
    return {
      strategy: 'linear',
      maxAttempts,
      baseDelay,
      multiplier,
      maxDelay,
      jitter: true,
    };
  }

  public static createFixedDelay(
    maxAttempts: number = 3,
    delay: number = 5000
  ): RetryConfig {
    return {
      strategy: 'fixed',
      maxAttempts,
      baseDelay: delay,
      jitter: false,
    };
  }

  public static createFibonacciBackoff(
    maxAttempts: number = 5,
    baseDelay: number = 1000,
    maxDelay: number = 300000
  ): RetryConfig {
    return {
      strategy: 'fibonacci',
      maxAttempts,
      baseDelay,
      maxDelay,
      jitter: false,
    };
  }

  public static createCustomBackoff(
    maxAttempts: number,
    delays: number[]
  ): RetryConfig {
    return {
      strategy: 'custom',
      maxAttempts,
      customDelays: delays,
      jitter: false,
    };
  }

  // ============================================================================
  // Error-Based Retry Logic
  // ============================================================================

  public static shouldRetryOnError(error: Error): boolean {
    const retryableErrors = [
      'ECONNRESET',
      'ETIMEDOUT',
      'ECONNREFUSED',
      'ENETUNREACH',
      'EAI_AGAIN',
      'ENOTFOUND',
    ];

    const errorMessage = error.message.toUpperCase();

    // Retry on network errors
    for (const retryableError of retryableErrors) {
      if (errorMessage.includes(retryableError)) {
        return true;
      }
    }

    // Retry on specific HTTP status codes (if axios error)
    if ('response' in error && typeof error.response === 'object' && error.response !== null) {
      const status = (error.response as any).status;
      const retryableStatuses = [408, 429, 500, 502, 503, 504];

      if (retryableStatuses.includes(status)) {
        return true;
      }
    }

    // Don't retry on validation errors, auth errors, etc.
    const nonRetryableKeywords = [
      'VALIDATION',
      'UNAUTHORIZED',
      'FORBIDDEN',
      'NOT FOUND',
      'BAD REQUEST',
      'INVALID',
    ];

    for (const keyword of nonRetryableKeywords) {
      if (errorMessage.includes(keyword)) {
        return false;
      }
    }

    // Default: retry
    return true;
  }

  public static createSmartRetryConfig(queueName: string): RetryConfig {
    return {
      strategy: 'exponential',
      maxAttempts: 3,
      baseDelay: 2000,
      maxDelay: 120000,
      multiplier: 2,
      jitter: true,
      shouldRetry: (error: Error, attempt: number) => {
        return JobRetryStrategies.shouldRetryOnError(error);
      },
    };
  }

  // ============================================================================
  // BullMQ Integration
  // ============================================================================

  public toBullMQOptions(queueName: string): {
    attempts: number;
    backoff: {
      type: string;
      delay: number;
    } | ((attemptsMade: number, err: Error) => number);
  } {
    const config = this.getRetryConfig(queueName);

    // BullMQ native backoff types
    if (config.strategy === 'exponential' || config.strategy === 'fixed') {
      return {
        attempts: config.maxAttempts,
        backoff: {
          type: config.strategy,
          delay: config.baseDelay || 1000,
        },
      };
    }

    // Custom backoff function for other strategies
    return {
      attempts: config.maxAttempts,
      backoff: (attemptsMade: number, err: Error) => {
        const result = this.calculateRetryDelay(queueName, attemptsMade, err);
        return result.shouldRetry ? result.delay : -1; // -1 means don't retry
      },
    };
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  public getRetrySchedule(queueName: string, maxAttempts?: number): number[] {
    const config = this.getRetryConfig(queueName);
    const attempts = maxAttempts || config.maxAttempts;
    const schedule: number[] = [];

    for (let i = 0; i < attempts; i++) {
      const result = this.calculateRetryDelay(queueName, i);
      schedule.push(result.delay);
    }

    return schedule;
  }

  public estimateTotalRetryTime(queueName: string): number {
    const schedule = this.getRetrySchedule(queueName);
    return schedule.reduce((sum, delay) => sum + delay, 0);
  }

  public formatRetrySchedule(queueName: string): string {
    const schedule = this.getRetrySchedule(queueName);

    return schedule
      .map((delay, index) => {
        const seconds = (delay / 1000).toFixed(1);
        return `Attempt ${index + 1}: ${seconds}s`;
      })
      .join(', ');
  }
}

export default JobRetryStrategies;
