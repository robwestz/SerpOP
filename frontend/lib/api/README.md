# API Layer - Quick Reference Guide

## 🚀 Quick Start

### Retry Logic
```typescript
import { withRetry, RetryStrategies } from '@/lib/api/retry';

// Simple retry
const data = await withRetry(
  () => apiClient.get('/data'),
  RetryStrategies.standard
);

// Custom retry
const data = await withRetry(
  () => apiClient.get('/data'),
  {
    maxAttempts: 5,
    delayMs: 2000,
    exponentialBackoff: true,
    onRetry: (error, attempt, delay) => {
      console.log(`Retry ${attempt} in ${delay}ms`);
    }
  }
);
```

### Request Cancellation
```typescript
import { useCancellableRequest } from '@/lib/api/hooks';

function MyComponent() {
  const requestManager = useCancellableRequest();

  const fetchData = async () => {
    const controller = requestManager.createController('fetch');
    const data = await apiClient.get('/data', {
      signal: controller.signal
    });
    return data;
  };

  // Auto-cancels on unmount!
}
```

### Circuit Breaker
```typescript
import { globalCircuitBreaker } from '@/lib/api/circuit-breaker';

const data = await globalCircuitBreaker.execute(
  'external-api',
  () => apiClient.get('/external')
);
```

### Timeout Configuration
```typescript
// Custom timeout for long operations
const data = await apiClient
  .withTimeout(60000)
  .get('/long-operation');

// Per-request timeout
const data = await apiClient.get('/data', {
  timeout: 5000
});
```

## 📋 Retry Strategies

| Strategy | Attempts | Base Delay | Backoff | Use Case |
|----------|----------|------------|---------|----------|
| `standard` | 3 | 1s | Yes | General API calls |
| `aggressive` | 5 | 1s | Yes | Critical operations |
| `conservative` | 2 | 2s | No | Expensive operations |
| `quick` | 3 | 500ms | Yes | Fast operations |
| `rateLimit` | 5 | 2s | Yes (60s max) | Rate-limited APIs |
| `networkOnly` | 3 | 1s | Yes | Network errors only |

## 🎯 When to Use What

### Use Retry Logic When:
- Making external API calls
- Fetching data that might fail temporarily
- Dealing with rate-limited APIs
- Network conditions are unreliable

### Use Request Cancellation When:
- Search/autocomplete functionality
- User can navigate away before response
- Polling that needs cleanup
- Any long-running request

### Use Circuit Breaker When:
- Calling external services
- Service is known to be unstable
- Want to prevent cascading failures
- Need fail-fast behavior

### Use Idempotency When:
- Processing payments
- Creating resources
- Any state-changing operation
- Operations that must not duplicate

## ⚠️ Important Rules

### DO:
✅ Always use retry for network operations
✅ Add idempotency to billing operations
✅ Cancel requests on component unmount
✅ Use appropriate retry strategies
✅ Configure timeouts for long operations

### DON'T:
❌ Retry non-retryable errors (400, 401, 403, 404)
❌ Remove idempotency keys from billing
❌ Ignore AbortErrors in catch blocks
❌ Use infinite retry attempts
❌ Retry without exponential backoff

## 🔍 Debugging

### Check Retry Attempts
```typescript
await withRetry(
  () => apiClient.get('/data'),
  {
    onRetry: (error, attempt, delay) => {
      console.log(`[RETRY] Attempt ${attempt} failed:`, error.message);
      console.log(`[RETRY] Waiting ${delay}ms before retry`);
    }
  }
);
```

### Monitor Circuit Breaker
```typescript
const stats = globalCircuitBreaker.getAllStats();
stats.forEach((stat, name) => {
  console.log(`[CIRCUIT] ${name}:`, {
    state: stat.state,
    failureRate: `${(stat.failureRate * 100).toFixed(1)}%`,
    total: stat.totalRequests
  });
});
```

### Check Active Requests
```typescript
const count = apiClient.requestManager.getActiveCount();
console.log(`Active requests: ${count}`);

const isActive = apiClient.requestManager.isActive('my-request');
console.log(`Request active: ${isActive}`);
```

## 📊 Status Codes

### Retryable (Will Retry)
- 408 Request Timeout
- 429 Too Many Requests
- 500 Internal Server Error
- 502 Bad Gateway
- 503 Service Unavailable
- 504 Gateway Timeout

### Non-Retryable (Will Fail Immediately)
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- All other 4xx errors

## 🎨 React Hooks

### `useCancellableRequest()`
Returns a RequestManager that auto-cancels on unmount.

```typescript
const manager = useCancellableRequest();
const controller = manager.createController('key');
```

### `useCancellableRequestKey(key)`
Returns an AbortController for a specific key.

```typescript
const controller = useCancellableRequestKey('search');
```

### `useAbortSignal()`
Returns an AbortSignal that cancels on unmount.

```typescript
const signal = useAbortSignal();
const data = await apiClient.get('/data', { signal });
```

### `useDebouncedRequest(callback, delay, deps)`
Debounces requests with auto-cancellation.

```typescript
useDebouncedRequest(
  async (signal) => {
    const data = await apiClient.get('/search', { signal });
    setResults(data);
  },
  500,
  [query]
);
```

## 🔧 Advanced Usage

### Combine Retry + Circuit Breaker
```typescript
const data = await globalCircuitBreaker.execute(
  'unstable-api',
  () => withRetry(
    () => apiClient.get('/unstable'),
    RetryStrategies.aggressive
  )
);
```

### Custom Retry Condition
```typescript
const data = await withRetry(
  () => apiClient.post('/data'),
  {
    shouldRetry: (error) => {
      // Only retry server errors
      return error.response?.status >= 500;
    }
  }
);
```

### Idempotency for Custom Operations
```typescript
import { withIdempotency, onIdempotentSuccess } from './billing-helpers';

const operation = 'create-resource';
const response = await withRetry(
  () => apiClient.post('/resource', data, withIdempotency(operation)),
  RetryStrategies.standard
);
onIdempotentSuccess(operation);
```

## 🐛 Common Issues

### Issue: "AbortError: The operation was aborted"
**Cause:** Request was cancelled (expected behavior)
**Fix:** Check for AbortError in catch block:
```typescript
try {
  await apiClient.get('/data', { signal });
} catch (error) {
  if (error.name === 'AbortError') {
    console.log('Request cancelled (OK)');
    return;
  }
  console.error('Real error:', error);
}
```

### Issue: Circuit breaker stays OPEN
**Cause:** Too many failures, threshold exceeded
**Fix:** Wait for reset timeout or manually reset:
```typescript
const breaker = globalCircuitBreaker.getBreaker('my-service');
breaker.reset();
```

### Issue: Duplicate billing charges
**Cause:** Missing idempotency key
**Fix:** Always use `withIdempotency()` for billing:
```typescript
await apiClient.post('/pay', data, withIdempotency('pay-invoice-123'));
```

### Issue: Requests not being retried
**Cause:** Status code not in retryableStatuses
**Fix:** Add status to retryableStatuses or use custom shouldRetry:
```typescript
await withRetry(fn, {
  retryableStatuses: [408, 429, 500, 502, 503, 504, 520] // Added 520
});
```

## 📚 Further Reading

- [retry.ts](./retry.ts) - Full retry implementation
- [circuit-breaker.ts](./circuit-breaker.ts) - Circuit breaker pattern
- [hooks.ts](./hooks.ts) - React hooks for request management
- [client.ts](./client.ts) - Enhanced API client

## 🎓 Best Practices

1. **Always handle AbortError** - It's not a real error
2. **Use appropriate retry strategies** - Don't over-retry
3. **Add idempotency to payments** - Critical for billing
4. **Cancel requests on unmount** - Prevent memory leaks
5. **Monitor circuit breaker stats** - Track service health
6. **Configure timeouts** - Don't let requests hang forever
7. **Log retry attempts** - Use onRetry callback
8. **Test with failures** - Ensure retry logic works

## ⚡ Performance Tips

- Use `RetryStrategies.quick` for fast APIs
- Use `RetryStrategies.conservative` for expensive operations
- Debounce search/autocomplete with `useDebouncedRequest`
- Cancel previous requests when starting new ones
- Monitor circuit breaker to catch issues early

---

**Need Help?** Check the full implementation report: `/SESSION_5_IMPLEMENTATION_REPORT.md`
