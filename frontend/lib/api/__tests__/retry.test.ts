/**
 * Tests for Retry Logic
 */

import { withRetry, retryable, RetryStrategies, RetryError, withRetryError } from '../retry';

describe('Retry Logic', () => {
  describe('withRetry', () => {
    it('should succeed on first attempt', async () => {
      const fn = jest.fn().mockResolvedValue('success');
      const result = await withRetry(fn);

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on failure and eventually succeed', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const result = await withRetry(fn, { maxAttempts: 3, delayMs: 10 });

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should throw after max attempts', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('persistent failure'));

      await expect(
        withRetry(fn, { maxAttempts: 3, delayMs: 10 })
      ).rejects.toThrow('persistent failure');

      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should use exponential backoff', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await withRetry(fn, {
        maxAttempts: 3,
        delayMs: 100,
        exponentialBackoff: true,
      });
      const endTime = Date.now();

      // First retry: 100ms, Second retry: 200ms
      // Total should be at least 300ms
      expect(endTime - startTime).toBeGreaterThanOrEqual(300);
    });

    it('should respect retryableStatuses', async () => {
      const error429 = { response: { status: 429 } };
      const error400 = { response: { status: 400 } };

      const fn = jest.fn().mockRejectedValue(error429);

      await expect(
        withRetry(fn, { maxAttempts: 3, delayMs: 10, retryableStatuses: [429] })
      ).rejects.toEqual(error429);

      expect(fn).toHaveBeenCalledTimes(3); // Should retry 429
    });

    it('should not retry non-retryable statuses', async () => {
      const error400 = { response: { status: 400 } };
      const fn = jest.fn().mockRejectedValue(error400);

      await expect(
        withRetry(fn, { maxAttempts: 3, delayMs: 10, retryableStatuses: [429, 500] })
      ).rejects.toEqual(error400);

      expect(fn).toHaveBeenCalledTimes(1); // Should not retry 400
    });

    it('should use custom shouldRetry function', async () => {
      const error = { code: 'CUSTOM_ERROR' };
      const fn = jest
        .fn()
        .mockRejectedValueOnce(error)
        .mockRejectedValueOnce(error)
        .mockResolvedValue('success');

      const shouldRetry = jest.fn((err: any) => err.code === 'CUSTOM_ERROR');

      const result = await withRetry(fn, {
        maxAttempts: 3,
        delayMs: 10,
        shouldRetry,
      });

      expect(result).toBe('success');
      expect(shouldRetry).toHaveBeenCalledWith(error);
      expect(fn).toHaveBeenCalledTimes(3);
    });

    it('should call onRetry callback', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValue('success');

      const onRetry = jest.fn();

      await withRetry(fn, {
        maxAttempts: 2,
        delayMs: 10,
        onRetry,
      });

      expect(onRetry).toHaveBeenCalledWith(expect.any(Error), 1, 10);
    });

    it('should retry network errors', async () => {
      const networkError = { request: {}, message: 'Network Error' };
      const fn = jest
        .fn()
        .mockRejectedValueOnce(networkError)
        .mockResolvedValue('success');

      const result = await withRetry(fn, { maxAttempts: 2, delayMs: 10 });

      expect(result).toBe('success');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should respect maxDelayMs cap', async () => {
      const fn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail 1'))
        .mockRejectedValueOnce(new Error('fail 2'))
        .mockResolvedValue('success');

      const startTime = Date.now();
      await withRetry(fn, {
        maxAttempts: 3,
        delayMs: 10000, // Very large delay
        exponentialBackoff: true,
        maxDelayMs: 100, // But capped at 100ms
      });
      const endTime = Date.now();

      // Should not wait more than 200ms (2 retries * 100ms cap)
      expect(endTime - startTime).toBeLessThan(300);
    });
  });

  describe('retryable', () => {
    it('should create a retryable function', async () => {
      const originalFn = jest
        .fn()
        .mockRejectedValueOnce(new Error('fail'))
        .mockResolvedValue('success');

      const retryableFn = retryable(originalFn, { maxAttempts: 2, delayMs: 10 });
      const result = await retryableFn();

      expect(result).toBe('success');
      expect(originalFn).toHaveBeenCalledTimes(2);
    });

    it('should pass arguments correctly', async () => {
      const originalFn = jest.fn().mockResolvedValue('success');
      const retryableFn = retryable(originalFn, { maxAttempts: 2, delayMs: 10 });

      await retryableFn('arg1', 'arg2');

      expect(originalFn).toHaveBeenCalledWith('arg1', 'arg2');
    });
  });

  describe('withRetryError', () => {
    it('should throw RetryError with attempt info', async () => {
      const fn = jest.fn().mockRejectedValue(new Error('persistent failure'));

      try {
        await withRetryError(fn, { maxAttempts: 3, delayMs: 10 });
        fail('Should have thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(RetryError);
        expect((error as RetryError).attempts).toBe(3);
        expect((error as RetryError).message).toContain('Failed after 3 attempts');
      }
    });
  });

  describe('RetryStrategies', () => {
    it('standard strategy should have correct config', () => {
      expect(RetryStrategies.standard).toEqual({
        maxAttempts: 3,
        delayMs: 1000,
        exponentialBackoff: true,
      });
    });

    it('aggressive strategy should have correct config', () => {
      expect(RetryStrategies.aggressive).toEqual({
        maxAttempts: 5,
        delayMs: 1000,
        exponentialBackoff: true,
      });
    });

    it('conservative strategy should have correct config', () => {
      expect(RetryStrategies.conservative).toEqual({
        maxAttempts: 2,
        delayMs: 2000,
        exponentialBackoff: false,
      });
    });

    it('quick strategy should have correct config', () => {
      expect(RetryStrategies.quick).toEqual({
        maxAttempts: 3,
        delayMs: 500,
        exponentialBackoff: true,
      });
    });

    it('rateLimit strategy should have correct config', () => {
      expect(RetryStrategies.rateLimit).toEqual({
        maxAttempts: 5,
        delayMs: 2000,
        exponentialBackoff: true,
        retryableStatuses: [429],
        maxDelayMs: 60000,
      });
    });

    it('networkOnly strategy should only retry network errors', () => {
      const shouldRetry = RetryStrategies.networkOnly.shouldRetry!;

      expect(shouldRetry({ request: {}, response: null })).toBe(true);
      expect(shouldRetry({ request: {}, response: { status: 500 } })).toBe(false);
    });
  });
});
