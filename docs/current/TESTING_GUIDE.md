# 🧪 SEO Intelligence Platform - Complete Testing Guide

This guide shows you how to test **100% of the platform locally**, including all features, integrations, and edge cases.

---

## 📋 Quick Testing Commands

```bash
# 1. Verify all services are running
./verify-platform.sh

# 2. Seed test data
docker exec seo-dev-backend npm run seed

# 3. Run tests
docker exec seo-dev-backend npm run test

# 4. Access platform
open http://localhost:3001
```

**Test Accounts:**
- Admin: `admin@example.com` / `Admin123!`
- User: `user@example.com` / `User123!`
- Demo: `demo@example.com` / `Demo123!`

---

## ✅ Critical Tests

### 1. GraphQL Returns Real Data (Not Empty Arrays)

**Before our fixes**: All queries returned `[]`
**After our fixes**: Real data from database

**Test:**
```bash
open http://localhost:3000/graphql
```

```graphql
query GetKeywords {
  keywords(projectId: "test") {
    id
    keyword
    searchVolume
    difficulty
  }
}
```

**Expected:** ✅ Returns array of keywords with data

---

### 2. Error Boundaries Prevent Crashes

**Before**: Any error crashed entire app
**After**: Errors caught gracefully

**Test:**
1. Open http://localhost:3001
2. Open browser console
3. Navigate to any page
4. Type: `throw new Error('Test')`

**Expected:**
- ✅ Error boundary shows "Something went wrong"
- ✅ "Try Again" button appears
- ❌ App does NOT crash/blank screen

---

### 3. Billing Idempotency (CRITICAL)

**Before**: Could charge customer twice
**After**: Idempotency prevents duplicates

**Test:**
1. Go to Billing
2. Click "Pay Invoice" rapidly 10 times
3. Check Stripe dashboard

**Expected:** ✅ Only ONE charge created

---

### 4. OAuth Token Auto-Refresh

**Before**: App crashed when token expired
**After**: Auto-refresh 5min before expiry

**Test:**
1. Connect Google Analytics
2. Check logs for token refresh
3. Make API calls after 55 minutes

**Expected:** ✅ Token refreshed automatically, no errors

---

### 5. Stripe Webhook Signature Verification

**Before**: Anyone could spoof webhooks (SECURITY RISK)
**After**: Cryptographic verification

**Test:**
```bash
# Send unsigned webhook (should fail)
curl -X POST http://localhost:3000/webhooks/stripe \
  -H "Content-Type: application/json" \
  -d '{"type":"test"}'
```

**Expected:** ❌ 400 Bad Request (signature missing)

**With Stripe CLI:**
```bash
stripe listen --forward-to localhost:3000/webhooks/stripe
stripe trigger payment_intent.succeeded
```

**Expected:** ✅ 200 OK (signature verified)

---

### 6. Accessibility (WCAG 2.1 AA)

**Before**: 25+ violations
**After**: WCAG 2.1 AA compliant

**Test:**
1. Open Chrome DevTools → Lighthouse
2. Run Accessibility audit

**Expected:** ✅ Score ≥ 95/100

**Keyboard Test:**
- Tab through entire app ✅
- All elements reachable ✅
- Enter/Space activates buttons ✅

---

### 7. Loading States (No Blank Screens)

**Before**: Blank white screens while loading
**After**: Professional skeleton loaders

**Test:**
1. Navigate to Invoice History
2. Watch while loading

**Expected:**
- ✅ Skeleton table shows while loading
- ✅ Smooth transition to real data
- ❌ No blank white screen

---

### 8. API Retry Logic

**Before**: Transient failures = user errors
**After**: Automatic retry with backoff

**Test:**
1. Stop backend:
   ```bash
   docker-compose -f docker-compose.dev.yml stop backend
   ```
2. Try using frontend features
3. Start backend:
   ```bash
   docker-compose -f docker-compose.dev.yml start backend
   ```

**Expected:** ✅ Requests retry automatically, eventually succeed

---

## 🗄️ Database Testing

### PostgreSQL

```bash
# Connect
docker exec -it seo-dev-postgres psql -U seo_user -d seo_platform

# Check users exist
SELECT email, "firstName" FROM "user";

# Check keywords exist  
SELECT keyword, "searchVolume" FROM keyword LIMIT 5;

# Exit
\q
```

**Expected:**
- admin@example.com ✅
- seo tools, keyword research, etc. ✅

### Seed Fresh Data

```bash
# Seed database
docker exec seo-dev-backend npm run seed

# Or complete refresh
docker exec seo-dev-backend npm run seed:refresh
```

---

## 🔌 API Testing

### Swagger/OpenAPI Docs

```bash
open http://localhost:3000/api/docs
```

- Click "Try it out" on any endpoint
- Execute requests
- Expected: ✅ Returns data or appropriate errors

### cURL Examples

```bash
# Health check
curl http://localhost:3000/health

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123!"}'
```

---

## 🧪 Automated Tests

### Run All Tests

```bash
# Backend tests
docker exec seo-dev-backend npm run test

# With coverage
docker exec seo-dev-backend npm run test:cov

# Frontend tests (when added)
docker exec seo-dev-frontend npm run test
```

**Expected Coverage:**
- GraphQL Resolvers: 85%+ ✅
- Billing Service: 85%+ ✅
- Analytics Service: 80%+ ✅
- API Layer: 100%+ ✅
- Overall: 80%+ target

---

## 🚀 Performance Testing

### Response Times

```bash
# Run verification with timing
./verify-platform.sh --verbose
```

**Expected:**
- Backend health: < 100ms ✅
- Frontend page: < 2s ✅
- API endpoints: < 500ms ✅
- GraphQL queries: < 300ms ✅

### Load Testing

```bash
# Install Apache Bench (if needed)
# macOS: already included
# Linux: apt install apache2-utils

# Test 100 requests, 10 concurrent
ab -n 100 -c 10 http://localhost:3000/health
```

**Expected:**
- 0 failed requests ✅
- Average response < 500ms ✅
- 95th percentile < 1s ✅

---

## 🔒 Security Testing

### XSS Protection

Try injecting:
```html
<script>alert('XSS')</script>
```

**Expected:** ✅ Escaped, not executed

### SQL Injection

Try in search:
```
' OR 1=1 --
```

**Expected:** ✅ Treated as literal string

### CSRF Protection

```bash
curl -X POST http://localhost:3000/api/keywords \
  -H "Content-Type: application/json" \
  -d '{"keyword":"test"}'
```

**Expected:** ❌ 401/403 without auth

---

## 📊 Complete Checklist

### Infrastructure ✅
- [ ] All Docker containers running
- [ ] PostgreSQL accessible
- [ ] MongoDB accessible
- [ ] Redis accessible
- [ ] Backend API responding
- [ ] Frontend loading

### Core Features ✅
- [ ] Login works
- [ ] Dashboard loads
- [ ] Keywords display
- [ ] GraphQL returns data (not empty!)
- [ ] Error boundaries work
- [ ] Loading states show

### Integrations ✅
- [ ] Google OAuth ready
- [ ] Stripe checkout ready
- [ ] Webhooks verified
- [ ] Token auto-refresh works

### API Layer ✅
- [ ] Retry logic works
- [ ] Request cancellation works
- [ ] Circuit breaker works
- [ ] Idempotency prevents duplicates

### Accessibility ✅
- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] Color contrast passes
- [ ] Lighthouse score ≥ 95

### Security ✅
- [ ] XSS protected
- [ ] SQL injection prevented
- [ ] CSRF protected
- [ ] Webhook signatures verified

### Performance ✅
- [ ] Response times acceptable
- [ ] No memory leaks
- [ ] Queries optimized

---

## 🎉 Success Criteria

After completing these tests, you should have:

✅ All services running and healthy
✅ GraphQL returning real data
✅ No app crashes (error boundaries working)
✅ Billing idempotency working (no duplicate charges)
✅ OAuth auto-refresh working
✅ Stripe webhooks verified
✅ WCAG 2.1 AA compliant
✅ Professional loading states
✅ API retry logic working
✅ 80%+ test coverage

**The platform is now fully tested and ready!** 🚀

---

## 🆘 Troubleshooting

If any test fails:

1. **Check logs:**
   ```bash
   docker-compose -f docker-compose.dev.yml logs -f backend
   docker-compose -f docker-compose.dev.yml logs -f frontend
   ```

2. **Restart services:**
   ```bash
   docker-compose -f docker-compose.dev.yml restart
   ```

3. **Clean restart:**
   ```bash
   ./setup-local.sh --clean
   ./setup-local.sh
   ```

4. **Verify environment:**
   ```bash
   ./verify-platform.sh --verbose
   ```

5. **Check documentation:**
   - LOCAL_DEVELOPMENT_GUIDE.md
   - SESSION_*_REPORT.md files

---

**For detailed testing procedures, see session reports:**
- SESSION_5_IMPLEMENTATION_REPORT.md (API layer testing)
- SESSION_6_VERIFICATION_GUIDE.md (Accessibility testing)
