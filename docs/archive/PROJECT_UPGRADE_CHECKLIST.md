# ✅ PROJECT UPGRADE CHECKLIST

**Track Your Progress Through All 10 Sessions**

Use this checklist to track completion of the platform upgrade project.

---

## 📦 WAVE 1: CRITICAL BACKEND FIXES

### **SESSION 1: GraphQL Resolvers**
**Branch**: `fix/graphql-resolvers`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Fix Keyword Resolver**
  - [ ] Import KeywordService
  - [ ] Inject in constructor
  - [ ] Fix `keywords` query (line 32-40) - connect to real service
  - [ ] Fix `keyword` by ID (line 45-51) - return actual data
  - [ ] Fix `clusters` query (line 56-62) - real clustering
  - [ ] Fix `metrics` (line 67-80) - real calculations
  - [ ] Fix `suggestions` (line 85-100) - connect to APIs
  - [ ] Add error handling with GraphQLError
  - [ ] Add helper method `mapKeywordToType`

- [ ] **Fix Content Resolver**
  - [ ] Import ContentAnalysisService
  - [ ] Fix `analyzeContent` (line 36-54) - real analysis
  - [ ] Fix `contentGaps` (line 59-71) - real gap analysis
  - [ ] Add error handling
  - [ ] Add input validation

- [ ] **Add DataLoader**
  - [ ] Create `keyword.dataloader.ts`
  - [ ] Implement `createLoader()` method
  - [ ] Update resolvers to use DataLoader
  - [ ] Add DataLoader to GraphQL context
  - [ ] Test N+1 query fix

- [ ] **Tests**
  - [ ] Create `__tests__/keyword.resolver.spec.ts`
  - [ ] Test successful keyword fetch
  - [ ] Test error handling
  - [ ] Test null for non-existent keyword
  - [ ] Achieve 80%+ coverage

- [ ] **Verification**
  - [ ] All queries return real data (not [])
  - [ ] No console errors
  - [ ] GraphQL playground works
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add backend/src/modules/graphql-api/`
  - [ ] `git commit -m "fix(graphql): Complete all resolvers with real data"`
  - [ ] `git push origin fix/graphql-resolvers`

---

### **SESSION 2: Integrations**
**Branch**: `fix/integrations`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Fix GA4 Advanced Service**
  - [ ] Fix `extractUserPaths` (line 80-107) - parse real data
  - [ ] Fix `extractConversionFunnels` (line 113-140) - real funnels
  - [ ] Implement `extractMetricValue` helper (line 164)
  - [ ] Fix `extractFunnelSteps` - real step data
  - [ ] Fix `identifyDropoffPoints` - real dropoff analysis
  - [ ] Fix `extractCohortMetrics` - real cohorts
  - [ ] Fix `extractUserSegments` - real segments
  - [ ] Fix `extractPredictiveMetrics` - real predictions
  - [ ] Add error handling throughout
  - [ ] Add input validation

- [ ] **Fix OAuth Token Refresh**
  - [ ] Add `refreshAccessToken` method to GSC service
  - [ ] Add `ensureValidToken` method
  - [ ] Update all API methods to use token refresh
  - [ ] Apply same pattern to GA4 service
  - [ ] Apply same pattern to Google Ads service
  - [ ] Add error handling for expired refresh tokens

- [ ] **Fix Rate Limiting**
  - [ ] Update Ahrefs client with exponential backoff
  - [ ] Add max retries (5 attempts)
  - [ ] Implement circuit breaker pattern
  - [ ] Add `checkCircuitBreaker` method
  - [ ] Add `recordFailure` and `recordSuccess` methods
  - [ ] Apply same fixes to SEMrush client
  - [ ] Apply same fixes to Moz client

- [ ] **Fix Stripe Webhook Verification**
  - [ ] Implement `handleWebhookEvent` with signature verification
  - [ ] Extract `processWebhookEvent` private method
  - [ ] Update webhook controller to pass raw body
  - [ ] Configure NestJS to preserve raw body
  - [ ] Add error handling for invalid signatures
  - [ ] Add logging for webhook events

- [ ] **Tests**
  - [ ] Test GA4 data extraction
  - [ ] Test OAuth token refresh
  - [ ] Test rate limit retry logic
  - [ ] Test circuit breaker
  - [ ] Test webhook signature verification
  - [ ] Achieve 70%+ coverage

- [ ] **Verification**
  - [ ] GA4 returns real analytics data
  - [ ] Tokens refresh automatically
  - [ ] No infinite retry loops
  - [ ] Webhooks reject invalid signatures
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add backend/src/modules/integrations/`
  - [ ] `git commit -m "fix(integrations): Complete GA4, OAuth refresh, rate limiting"`
  - [ ] `git push origin fix/integrations`

---

### **SESSION 3: Billing & Analytics**
**Branch**: `fix/billing-services`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Complete Billing Service**
  - [ ] Remove "mock implementation" comment
  - [ ] Fix `createCustomer` - use real Stripe SDK
  - [ ] Fix `getPaymentMethods` - fetch from Stripe
  - [ ] Add `retryFailedPayment` method with 3 retries
  - [ ] Update all billing operations to use Stripe SDK
  - [ ] Add error handling
  - [ ] Add logging

- [ ] **Fix Analytics Calculations**
  - [ ] Implement real CAC calculation from billing records
  - [ ] Implement `calculateGrowthMetrics` with real data
  - [ ] Implement `calculatePercentageChange` helper
  - [ ] Implement real engagement metrics (DAU, WAU, MAU)
  - [ ] Connect to actual user activity tracking
  - [ ] Fix feature adoption tracking
  - [ ] Add error handling

- [ ] **Tests**
  - [ ] Test Stripe customer creation
  - [ ] Test payment methods fetching
  - [ ] Test payment retry logic
  - [ ] Test CAC calculation
  - [ ] Test growth metrics
  - [ ] Test engagement metrics
  - [ ] Achieve 75%+ coverage

- [ ] **Verification**
  - [ ] Billing uses real Stripe (no mock data)
  - [ ] Analytics show real calculations
  - [ ] Payment retries work
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add backend/src/modules/billing/ backend/src/modules/analytics/`
  - [ ] `git commit -m "fix(billing): Replace mock with real Stripe integration"`
  - [ ] `git push origin fix/billing-services`

---

## 📦 WAVE 2: FRONTEND FIXES

### **SESSION 4: Error Boundaries + Mock Data**
**Branch**: `fix/frontend-error-boundaries`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Create Error Boundary**
  - [ ] Create `frontend/components/ErrorBoundary.tsx`
  - [ ] Implement `getDerivedStateFromError`
  - [ ] Implement `componentDidCatch`
  - [ ] Add error logging to monitoring
  - [ ] Add reset functionality
  - [ ] Add development error details
  - [ ] Create `FeatureErrorBoundary.tsx`
  - [ ] Update `app/layout.tsx` to wrap with ErrorBoundary

- [ ] **Wrap All Features**
  - [ ] Wrap GA4Dashboard
  - [ ] Wrap GSCConnectionWizard
  - [ ] Wrap GoogleAdsConnect
  - [ ] Wrap InvoiceHistory
  - [ ] Wrap PlanSelector
  - [ ] Wrap TeamManager
  - [ ] Wrap ActivityFeed
  - [ ] Wrap CommentSystem
  - [ ] Wrap all dashboard components (10+)
  - [ ] Wrap all integration components (10+)

- [ ] **Remove Hardcoded Mock Data**
  - [ ] GA4Dashboard lines 417-424 (chart data)
  - [ ] GA4Dashboard lines 461-468 (engagement data)
  - [ ] GA4Dashboard line 341 (change value)
  - [ ] GA4Dashboard line 347 (change value)
  - [ ] ConversionFunnelBuilder lines 462-469
  - [ ] GSCConnectionWizard line 119-121 (setTimeout hack)
  - [ ] TeamManager lines 370, 382, 386 (dynamic Tailwind)
  - [ ] Fix all 8 locations

- [ ] **Tests**
  - [ ] Test ErrorBoundary catches errors
  - [ ] Test ErrorBoundary reset
  - [ ] Test all wrapped components
  - [ ] Achieve 60%+ coverage

- [ ] **Verification**
  - [ ] No hardcoded data remains
  - [ ] All features wrapped with error boundaries
  - [ ] Errors don't crash entire app
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add frontend/`
  - [ ] `git commit -m "fix(frontend): Add error boundaries and remove mock data"`
  - [ ] `git push origin fix/frontend-error-boundaries`

---

### **SESSION 5: API Layer**
**Branch**: `fix/api-layer`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Add Retry Logic**
  - [ ] Create `frontend/lib/api/retry.ts`
  - [ ] Implement `withRetry` function
  - [ ] Add exponential backoff support
  - [ ] Add retryable status codes config
  - [ ] Add custom retry condition support

- [ ] **Add Request Cancellation**
  - [ ] Update `frontend/lib/api/client.ts`
  - [ ] Create `RequestManager` class
  - [ ] Add `createController` method
  - [ ] Add `cancelRequest` method
  - [ ] Add `cancelAll` method
  - [ ] Create `useCancellableRequest` hook
  - [ ] Add AbortController support to apiClient

- [ ] **Add Idempotency**
  - [ ] Update billing-api.service.ts
  - [ ] Add `generateIdempotencyKey` function
  - [ ] Add `getOrCreateIdempotencyKey` function
  - [ ] Update `createSubscription` with idempotency
  - [ ] Update `updatePaymentMethod` with idempotency
  - [ ] Update `processPayment` with idempotency
  - [ ] Update `createInvoice` with idempotency

- [ ] **Tests**
  - [ ] Test retry logic
  - [ ] Test request cancellation
  - [ ] Test idempotency keys
  - [ ] Achieve 70%+ coverage

- [ ] **Verification**
  - [ ] API calls retry on failure
  - [ ] Long requests can be cancelled
  - [ ] Billing operations are idempotent
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add frontend/lib/ frontend/features/`
  - [ ] `git commit -m "fix(api): Add retry logic, cancellation, and idempotency"`
  - [ ] `git push origin fix/api-layer`

---

### **SESSION 6: Accessibility**
**Branch**: `fix/accessibility-loading`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Create Loading Infrastructure**
  - [ ] Create `frontend/components/ui/skeleton.tsx`
  - [ ] Add `Skeleton` component
  - [ ] Add `TableSkeleton` component
  - [ ] Add `CardSkeleton` component
  - [ ] Add `ChartSkeleton` component
  - [ ] Use skeletons in 18+ locations

- [ ] **Fix Accessibility**
  - [ ] Fix TeamManager checkbox labels
  - [ ] Fix color-only status badges (add icons + text)
  - [ ] Add table ARIA attributes
  - [ ] Add keyboard navigation support
  - [ ] Fix GA4Dashboard ARIA labels
  - [ ] Fix GSCConnectionWizard form labels
  - [ ] Fix InvoiceHistory table accessibility
  - [ ] Add screen reader announcements
  - [ ] Fix all 25+ violations

- [ ] **Tests**
  - [ ] Test keyboard navigation
  - [ ] Test screen reader compatibility
  - [ ] Test color contrast (WCAG AA)
  - [ ] Run accessibility audit

- [ ] **Verification**
  - [ ] All components have loading states
  - [ ] WCAG 2.1 AA compliant
  - [ ] Keyboard navigation works
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add frontend/`
  - [ ] `git commit -m "fix(accessibility): Add loading states and fix WCAG violations"`
  - [ ] `git push origin fix/accessibility-loading`

---

## 📦 WAVE 3: ML SERVICE & CRAWLER

### **SESSION 7: ML Service**
**Branch**: `fix/ml-service`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Create Real Datasets**
  - [ ] Create `ml-service/app/training/prepare_real_datasets.py`
  - [ ] Implement `RealDatasetPreparer` class
  - [ ] Add `prepare_intent_dataset` method
  - [ ] Add `prepare_content_scoring_dataset` method
  - [ ] Add `prepare_traffic_prediction_dataset` method
  - [ ] Add `_fetch_search_queries` method
  - [ ] Add `_fetch_analyzed_content` method
  - [ ] Add `_fetch_traffic_data` method

- [ ] **Train Models**
  - [ ] Update `train_intent_model.py` to use real data
  - [ ] Update `train_content_scorer.py` to use real data
  - [ ] Update `train_traffic_predictor.py` to use real data
  - [ ] Update `train_keyword_clusterer.py` to use real data
  - [ ] Train all models
  - [ ] Evaluate models
  - [ ] Save trained models

- [ ] **Enable Caching**
  - [ ] Update `intent_classifier.py` with Redis caching
  - [ ] Add `_get_cache_key` method
  - [ ] Add `_get_from_cache` method
  - [ ] Add `_save_to_cache` method
  - [ ] Apply caching to all models
  - [ ] Configure Redis connection

- [ ] **Tests**
  - [ ] Test dataset preparation
  - [ ] Test model training
  - [ ] Test model predictions
  - [ ] Test caching
  - [ ] Achieve 70%+ coverage

- [ ] **Verification**
  - [ ] All models trained on real data
  - [ ] Caching works
  - [ ] Predictions are accurate
  - [ ] Tests pass

- [ ] **Commit & Push**
  - [ ] `git add ml-service/`
  - [ ] `git commit -m "fix(ml): Train models on real data and enable caching"`
  - [ ] `git push origin fix/ml-service`

---

### **SESSION 8: Crawler**
**Branch**: `fix/crawler`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Fix Memory Leaks**
  - [ ] Update `crawler/pkg/bloom/filter.go`
  - [ ] Replace bloom filter with LRU cache
  - [ ] Add `hashicorp/golang-lru` dependency
  - [ ] Implement `NewURLDeduplicator` with max size
  - [ ] Test memory is bounded

- [ ] **Add Transactions**
  - [ ] Update `crawler/internal/queue/kafka.go`
  - [ ] Create `CrawlTransaction` struct
  - [ ] Implement `Execute` method with saga pattern
  - [ ] Implement `rollback` method
  - [ ] Add savepoint management
  - [ ] Test transaction consistency

- [ ] **Add Tests**
  - [ ] Create `crawler_test.go`
  - [ ] Test `HTTPClient.Fetch`
  - [ ] Test `URLDeduplicator` memory bounds
  - [ ] Test rate limiting
  - [ ] Test robots.txt parsing
  - [ ] Test transaction rollback
  - [ ] Achieve 75%+ coverage

- [ ] **Verification**
  - [ ] No memory leaks
  - [ ] Transactions work
  - [ ] Tests pass
  - [ ] Coverage > 75%

- [ ] **Commit & Push**
  - [ ] `git add crawler/`
  - [ ] `git commit -m "fix(crawler): Fix memory leaks and add transaction support"`
  - [ ] `git push origin fix/crawler`

---

## 📦 WAVE 4: COMPREHENSIVE TESTING

### **SESSION 9: Backend Tests**
**Branch**: `test/backend`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **GraphQL Integration Tests**
  - [ ] Create `keywords.integration.spec.ts`
  - [ ] Test keywords query
  - [ ] Test keyword by ID query
  - [ ] Test clusters query
  - [ ] Test error handling
  - [ ] Create 10+ integration test files

- [ ] **Service Unit Tests**
  - [ ] Create tests for all 35 modules
  - [ ] Test backlink-analysis service
  - [ ] Test integrations services
  - [ ] Test billing service
  - [ ] Test analytics service
  - [ ] Achieve 80%+ coverage per module

- [ ] **Verification**
  - [ ] All tests pass
  - [ ] Coverage > 80%
  - [ ] No flaky tests

- [ ] **Commit & Push**
  - [ ] `git add backend/test/`
  - [ ] `git commit -m "test(backend): Add comprehensive test suite"`
  - [ ] `git push origin test/backend`

---

### **SESSION 10: Frontend Tests**
**Branch**: `test/frontend-e2e`
**Status**: ⬜ Not Started | 🟡 In Progress | ✅ Complete

- [ ] **Setup**
  - [ ] Create and checkout branch
  - [ ] Push branch to remote

- [ ] **Component Tests**
  - [ ] Test all UI components
  - [ ] Test all feature components
  - [ ] Test error boundaries
  - [ ] Test loading states
  - [ ] Achieve 80%+ coverage

- [ ] **E2E Tests**
  - [ ] Set up Playwright
  - [ ] Test user login flow
  - [ ] Test project creation
  - [ ] Test keyword research
  - [ ] Test backlink analysis
  - [ ] Test billing flow
  - [ ] Create 20+ E2E scenarios

- [ ] **Verification**
  - [ ] All tests pass
  - [ ] Coverage > 80%
  - [ ] E2E tests stable

- [ ] **Commit & Push**
  - [ ] `git add frontend/`
  - [ ] `git commit -m "test(frontend): Add comprehensive test suite and E2E tests"`
  - [ ] `git push origin test/frontend-e2e`

---

## 🔄 FINAL INTEGRATION

- [ ] **Merge All Branches**
  - [ ] Merge fix/graphql-resolvers
  - [ ] Merge fix/integrations
  - [ ] Merge fix/billing-services
  - [ ] Merge fix/frontend-error-boundaries
  - [ ] Merge fix/api-layer
  - [ ] Merge fix/accessibility-loading
  - [ ] Merge fix/ml-service
  - [ ] Merge fix/crawler
  - [ ] Merge test/backend
  - [ ] Merge test/frontend-e2e

- [ ] **Final Testing**
  - [ ] Run full backend test suite
  - [ ] Run full frontend test suite
  - [ ] Run E2E test suite
  - [ ] Run load tests
  - [ ] Run security audit

- [ ] **Deployment**
  - [ ] Deploy to staging
  - [ ] Smoke tests in staging
  - [ ] Performance tests in staging
  - [ ] Deploy to production
  - [ ] Smoke tests in production
  - [ ] Monitor for 24 hours

---

## 📊 METRICS SUMMARY

| Metric | Before | After | Status |
|--------|--------|-------|--------|
| Backend Test Coverage | 3% | ___% | ⬜ |
| Frontend Test Coverage | 5% | ___% | ⬜ |
| ML Service Coverage | 0% | ___% | ⬜ |
| Crawler Coverage | 0% | ___% | ⬜ |
| GraphQL Resolvers Working | 0% | ___% | ⬜ |
| Mock Data Locations | 30+ | ___  | ⬜ |
| Error Boundaries | 0 | ___  | ⬜ |
| Accessibility Violations | 25+ | ___  | ⬜ |
| Memory Leaks | 2 | ___  | ⬜ |

---

## 🎉 COMPLETION

When all checkboxes are ✅, you have:

✅ **Production-Ready Backend**
✅ **Stable Frontend with Error Handling**
✅ **Real ML Models (Not Mock)**
✅ **Scalable Crawler**
✅ **80%+ Test Coverage**
✅ **WCAG 2.1 AA Compliant**
✅ **No Mock Data**
✅ **No Memory Leaks**

**Congratulations! Platform is production-ready! 🚀**

---

**Use this checklist during your upgrade to track progress!**
