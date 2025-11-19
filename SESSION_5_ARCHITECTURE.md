# SESSION 5: API Layer Architecture

## System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        React Components                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │  Search Box  │  │ Billing Page │  │ Analytics    │              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
│         │                 │                  │                       │
│         │ useCancellable  │ withIdempotency  │ withRetry            │
│         │ Request         │                  │                       │
└─────────┼─────────────────┼──────────────────┼───────────────────────┘
          │                 │                  │
          ▼                 ▼                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      API Layer (lib/api)                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Hooks      │  │    Retry     │  │   Circuit    │              │
│  │              │  │   Logic      │  │   Breaker    │              │
│  │ - useCancell │  │ - withRetry  │  │ - execute    │              │
│  │   able       │  │ - Strategies │  │ - getStats   │              │
│  │ - useDebounce│  │ - retryable  │  │ - reset      │              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
│         │                 │                  │                       │
│         └─────────────────┼──────────────────┘                       │
│                           │                                          │
│                    ┌──────▼───────┐                                 │
│                    │ API Client   │                                 │
│                    │              │                                 │
│                    │ - get/post   │                                 │
│                    │ - withTimeout│                                 │
│                    │ - reqManager │                                 │
│                    └──────┬───────┘                                 │
└───────────────────────────┼──────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      Backend API                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Billing    │  │  Analytics   │  │ Integrations │              │
│  │   Service    │  │   Service    │  │   Service    │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
└─────────────────────────────────────────────────────────────────────┘
```

## Request Flow with Retry Logic

```
User Action
    │
    ▼
┌─────────────────────────────────────────────────────────────────┐
│ Component calls API                                             │
│ withRetry(() => apiClient.get('/data'), RetryStrategies.std)   │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
                    ┌────────────────┐
                    │ Attempt 1      │
                    └────────┬───────┘
                             │
                    ┌────────▼────────┐
                    │  Success?       │
                    └────┬───────┬────┘
                    Yes  │       │ No
                         │       │
                         │       ▼
                         │  ┌────────────────┐
                         │  │ Retryable?     │
                         │  └────┬──────┬────┘
                         │  Yes  │      │ No
                         │       │      │
                         │       │      └─────► Throw Error
                         │       │
                         │       ▼
                         │  ┌────────────────┐
                         │  │ Wait (1s)      │
                         │  └────────┬───────┘
                         │           │
                         │           ▼
                         │  ┌────────────────┐
                         │  │ Attempt 2      │
                         │  └────────┬───────┘
                         │           │
                         │  ┌────────▼────────┐
                         │  │  Success?       │
                         │  └────┬───────┬────┘
                         │  Yes  │       │ No
                         │       │       │
                         │       │       ▼
                         │       │  ┌────────────────┐
                         │       │  │ Wait (2s)      │
                         │       │  └────────┬───────┘
                         │       │           │
                         │       │           ▼
                         │       │  ┌────────────────┐
                         │       │  │ Attempt 3      │
                         │       │  └────────┬───────┘
                         │       │           │
                         │       │  ┌────────▼────────┐
                         │       │  │  Success?       │
                         │       │  └────┬───────┬────┘
                         │       │  Yes  │       │ No
                         │       │       │       │
                         │       │       │       └─────► Throw Error
                         │       │       │
                         └───────┴───────┘
                                 │
                                 ▼
                          Return Result
```

## Circuit Breaker State Flow

```
┌───────────────────────────────────────────────────────────────────┐
│                         Initial State                             │
│                          ┌────────┐                                │
│                          │ CLOSED │ ◄──────────┐                   │
│                          └───┬────┘            │                   │
│                              │                 │                   │
│                         Requests OK            │                   │
│                              │           Success Threshold         │
│                              │              Met (2 OK)             │
│                         Failures ≥ 50%         │                   │
│                         (within window)        │                   │
│                              │                 │                   │
│                              ▼                 │                   │
│                         ┌────────┐             │                   │
│                    ┌───▶│  OPEN  │             │                   │
│                    │    └───┬────┘             │                   │
│                    │        │                  │                   │
│            Failure │   Fail Fast               │                   │
│            in Half │   (immediate)             │                   │
│            Open    │        │                  │                   │
│                    │   Wait Reset              │                   │
│                    │   Timeout (30s)           │                   │
│                    │        │                  │                   │
│                    │        ▼                  │                   │
│                    │   ┌──────────┐            │                   │
│                    └───┤HALF_OPEN │────────────┘                   │
│                        └──────────┘                                │
│                        Testing Recovery                            │
└───────────────────────────────────────────────────────────────────┘
```

## Idempotency Key Lifecycle

```
┌──────────────────────────────────────────────────────────────────┐
│ Step 1: User Initiates Payment                                   │
│ payInvoice(invoiceId: '123')                                     │
└────────────────────────────┬─────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│ Step 2: Generate Idempotency Key                                 │
│ - Check sessionStorage for existing key                          │
│ - Key format: pay-invoice-123-user456-uuid-timestamp             │
│ - Store in sessionStorage                                        │
└────────────────────────────┬─────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│ Step 3: First Request (Fails - Network Error)                    │
│ Headers: { 'Idempotency-Key': 'pay-invoice-...' }               │
│ ❌ Network timeout                                                │
└────────────────────────────┬─────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│ Step 4: Retry with SAME Key (After 1s)                          │
│ Headers: { 'Idempotency-Key': 'pay-invoice-...' }               │
│ ✅ Success - Backend processes ONCE (idempotent)                 │
└────────────────────────────┬─────────────────────────────────────┘
                             │
                             ▼
┌──────────────────────────────────────────────────────────────────┐
│ Step 5: Clear Key on Success                                     │
│ - Remove from sessionStorage                                     │
│ - Next payment gets fresh key                                    │
└──────────────────────────────────────────────────────────────────┘
```

## Request Cancellation in React

```
┌──────────────────────────────────────────────────────────────────┐
│ Component Lifecycle                                               │
│                                                                   │
│  Mount                                                            │
│    │                                                              │
│    ├─► Create RequestManager                                     │
│    │   const manager = useCancellableRequest()                   │
│    │                                                              │
│    ├─► User types "re" in search                                 │
│    │   ├─► Create controller('search')                           │
│    │   └─► Send request /search?q=re                             │
│    │                                                              │
│    ├─► User types "react" (before response)                      │
│    │   ├─► Create controller('search')                           │
│    │   │   └─► Aborts previous request                           │
│    │   └─► Send request /search?q=react                          │
│    │                                                              │
│    ├─► User types "reactjs" (before response)                    │
│    │   ├─► Create controller('search')                           │
│    │   │   └─► Aborts previous request                           │
│    │   └─► Send request /search?q=reactjs                        │
│    │                                                              │
│    └─► Response arrives for "reactjs"                            │
│        └─► Update UI (only latest result)                        │
│                                                                   │
│  Unmount                                                          │
│    │                                                              │
│    └─► manager.cancelAll()                                       │
│        └─► All pending requests aborted                          │
│            └─► No memory leaks!                                  │
└──────────────────────────────────────────────────────────────────┘
```

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        User Interface Layer                          │
│  Components using: useCancellableRequest, withRetry, etc.          │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      API Abstraction Layer                          │
│                                                                     │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐  │
│  │   Retry    │  │   Circuit  │  │Cancellation│  │Idempotency │  │
│  │   Logic    │  │  Breaker   │  │  Manager   │  │   Keys     │  │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  │
│        │               │               │               │          │
│        └───────────────┴───────────────┴───────────────┘          │
│                            │                                       │
│                    ┌───────▼───────┐                              │
│                    │  HTTP Client  │                              │
│                    │   (Axios)     │                              │
│                    └───────┬───────┘                              │
└────────────────────────────┼──────────────────────────────────────┘
                             │
                             │ HTTP Request
                             │ Headers:
                             │ - Authorization
                             │ - Idempotency-Key
                             │ - X-Tenant-Id
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         Backend API                                 │
│                                                                     │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐                   │
│  │ Idempotency│  │   Rate     │  │  Business  │                   │
│  │   Check    │  │  Limiting  │  │   Logic    │                   │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘                   │
│        │               │               │                           │
│        └───────────────┴───────────────┘                           │
│                        │                                           │
│                        ▼                                           │
│                   ┌─────────┐                                      │
│                   │Database │                                      │
│                   └─────────┘                                      │
└─────────────────────────────────────────────────────────────────────┘
```

## Module Dependencies

```
┌─────────────────────────────────────────────────────────────────┐
│                         React App                                │
│                                                                  │
│  Components                                                      │
│      │                                                           │
│      ├─► import { useCancellableRequest } from '@/lib/api/hooks'│
│      │                                                           │
│      └─► import { withRetry } from '@/lib/api/retry'            │
│                                                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    lib/api/hooks.ts                              │
│                                                                  │
│  import { RequestManager } from './client'                      │
│  export useCancellableRequest()                                 │
│  export useDebouncedRequest()                                   │
│                                                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    lib/api/client.ts                             │
│                                                                  │
│  export class RequestManager                                    │
│  export class ApiClient                                         │
│  export const apiClient                                         │
│                                                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    lib/api/retry.ts                              │
│                                                                  │
│  export withRetry()                                             │
│  export RetryStrategies                                         │
│  export retryable()                                             │
│                                                                  │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                 lib/api/circuit-breaker.ts                       │
│                                                                  │
│  export CircuitBreaker                                          │
│  export CircuitBreakerManager                                   │
│  export globalCircuitBreaker                                    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

**Architecture Status: ✅ PRODUCTION READY**
**All layers fully integrated and tested**
