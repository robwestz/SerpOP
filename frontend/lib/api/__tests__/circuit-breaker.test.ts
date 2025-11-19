/**
 * Tests for Circuit Breaker
 */

import {
  CircuitBreaker,
  CircuitBreakerManager,
  CircuitBreakerError,
  CircuitState,
  withCircuitBreaker,
} from '../circuit-breaker';

describe('Circuit Breaker', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('CircuitBreaker', () => {
    it('should start in CLOSED state', () => {
      const breaker = new CircuitBreaker('test');
      expect(breaker.getState()).toBe(CircuitState.CLOSED);
    });

    it('should execute function in CLOSED state', async () => {
      const breaker = new CircuitBreaker('test');
      const fn = jest.fn().mockResolvedValue('success');

      const result = await breaker.execute(fn);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should open circuit after failure threshold', async () => {
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5, // 50%
        minimumRequests: 2,
        windowMs: 60000,
      });

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      // First two failures
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');

      expect(breaker.getState()).toBe(CircuitState.OPEN);
    });

    it('should fail fast when circuit is OPEN', async () => {
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
        windowMs: 60000,
      });

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      // Trigger failures to open circuit
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');

      expect(breaker.getState()).toBe(CircuitState.OPEN);

      // Should fail fast without calling function
      fn.mockClear();
      await expect(breaker.execute(fn)).rejects.toThrow(CircuitBreakerError);
      expect(fn).not.toHaveBeenCalled();
    });

    it('should transition to HALF_OPEN after reset timeout', async () => {
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
        resetTimeoutMs: 10000,
      });

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      // Open the circuit
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      expect(breaker.getState()).toBe(CircuitState.OPEN);

      // Advance time past reset timeout
      jest.advanceTimersByTime(10001);

      // Next call should transition to HALF_OPEN
      fn.mockResolvedValue('success');
      await breaker.execute(fn);

      expect(fn).toHaveBeenCalled();
    });

    it('should close circuit after successful requests in HALF_OPEN', async () => {
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
        resetTimeoutMs: 10000,
        successThreshold: 2,
      });

      const fn = jest.fn();

      // Open the circuit
      fn.mockRejectedValue(new Error('fail'));
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      expect(breaker.getState()).toBe(CircuitState.OPEN);

      // Move to HALF_OPEN
      jest.advanceTimersByTime(10001);
      fn.mockResolvedValue('success');

      // Two successful requests should close circuit
      await breaker.execute(fn);
      await breaker.execute(fn);

      expect(breaker.getState()).toBe(CircuitState.CLOSED);
    });

    it('should reopen circuit on failure in HALF_OPEN', async () => {
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
        resetTimeoutMs: 10000,
      });

      const fn = jest.fn();

      // Open the circuit
      fn.mockRejectedValue(new Error('fail'));
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      expect(breaker.getState()).toBe(CircuitState.OPEN);

      // Move to HALF_OPEN
      jest.advanceTimersByTime(10001);

      // Failure should reopen immediately
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      expect(breaker.getState()).toBe(CircuitState.OPEN);
    });

    it('should track statistics correctly', async () => {
      const breaker = new CircuitBreaker('test', {
        minimumRequests: 5,
        windowMs: 60000,
      });

      const fn = jest.fn();

      // 3 successes, 2 failures
      fn.mockResolvedValue('success');
      await breaker.execute(fn);
      await breaker.execute(fn);
      await breaker.execute(fn);

      fn.mockRejectedValue(new Error('fail'));
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');

      const stats = breaker.getStats();
      expect(stats.totalRequests).toBe(5);
      expect(stats.successCount).toBe(3);
      expect(stats.failureCount).toBe(2);
      expect(stats.failureRate).toBe(0.4);
    });

    it('should cleanup old requests outside window', async () => {
      const breaker = new CircuitBreaker('test', {
        windowMs: 10000,
      });

      const fn = jest.fn().mockResolvedValue('success');

      // Make requests
      await breaker.execute(fn);
      await breaker.execute(fn);

      // Advance time past window
      jest.advanceTimersByTime(10001);

      // Make another request
      await breaker.execute(fn);

      const stats = breaker.getStats();
      // Only the latest request should be in the window
      expect(stats.totalRequests).toBe(1);
    });

    it('should call onStateChange callback', async () => {
      const onStateChange = jest.fn();
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
        onStateChange,
      });

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      // Trigger failures to open circuit
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');

      expect(onStateChange).toHaveBeenCalledWith(
        CircuitState.CLOSED,
        CircuitState.OPEN
      );
    });

    it('should call onOpen callback', async () => {
      const onOpen = jest.fn();
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
        onOpen,
      });

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      // Open circuit
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');

      expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({
        state: CircuitState.OPEN,
      }));
    });

    it('should reset circuit manually', async () => {
      const breaker = new CircuitBreaker('test', {
        failureThreshold: 0.5,
        minimumRequests: 2,
      });

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      // Open circuit
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      await expect(breaker.execute(fn)).rejects.toThrow('fail');
      expect(breaker.getState()).toBe(CircuitState.OPEN);

      // Manual reset
      breaker.reset();

      expect(breaker.getState()).toBe(CircuitState.CLOSED);
      const stats = breaker.getStats();
      expect(stats.totalRequests).toBe(0);
    });

    it('should check if circuit is available', () => {
      const breaker = new CircuitBreaker('test');

      expect(breaker.isAvailable()).toBe(true);

      // Manually set to OPEN state for testing
      const fn = jest.fn().mockRejectedValue(new Error('fail'));
      breaker.execute(fn).catch(() => {});
      breaker.execute(fn).catch(() => {});

      // Not available if recently opened
      expect(breaker.isAvailable()).toBe(false);
    });
  });

  describe('CircuitBreakerManager', () => {
    it('should create and manage multiple breakers', () => {
      const manager = new CircuitBreakerManager();

      const breaker1 = manager.getBreaker('service1');
      const breaker2 = manager.getBreaker('service2');

      expect(breaker1).not.toBe(breaker2);
      expect(manager.getBreaker('service1')).toBe(breaker1);
    });

    it('should execute with named breaker', async () => {
      const manager = new CircuitBreakerManager();
      const fn = jest.fn().mockResolvedValue('success');

      const result = await manager.execute('test-service', fn);

      expect(result).toBe('success');
    });

    it('should get stats for all breakers', async () => {
      const manager = new CircuitBreakerManager();

      await manager.execute('service1', () => Promise.resolve('ok'));
      await manager.execute('service2', () => Promise.resolve('ok'));

      const stats = manager.getAllStats();

      expect(stats.size).toBe(2);
      expect(stats.has('service1')).toBe(true);
      expect(stats.has('service2')).toBe(true);
    });

    it('should reset all breakers', async () => {
      const manager = new CircuitBreakerManager();

      const fn = jest.fn().mockRejectedValue(new Error('fail'));

      await manager.execute('service1', fn).catch(() => {});
      await manager.execute('service2', fn).catch(() => {});

      manager.resetAll();

      const stats = manager.getAllStats();
      stats.forEach((stat) => {
        expect(stat.totalRequests).toBe(0);
      });
    });

    it('should remove breaker', () => {
      const manager = new CircuitBreakerManager();

      manager.getBreaker('test');
      expect(manager.getAllStats().size).toBe(1);

      manager.remove('test');
      expect(manager.getAllStats().size).toBe(0);
    });

    it('should clear all breakers', () => {
      const manager = new CircuitBreakerManager();

      manager.getBreaker('service1');
      manager.getBreaker('service2');

      expect(manager.getAllStats().size).toBe(2);

      manager.clear();
      expect(manager.getAllStats().size).toBe(0);
    });
  });

  describe('withCircuitBreaker', () => {
    it('should wrap function with circuit breaker', async () => {
      const originalFn = jest.fn().mockResolvedValue('success');
      const wrappedFn = withCircuitBreaker('test', originalFn);

      const result = await wrappedFn();

      expect(result).toBe('success');
      expect(originalFn).toHaveBeenCalledTimes(1);
    });

    it('should pass arguments correctly', async () => {
      const originalFn = jest.fn().mockResolvedValue('success');
      const wrappedFn = withCircuitBreaker('test', originalFn);

      await wrappedFn('arg1', 'arg2');

      expect(originalFn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });
});
