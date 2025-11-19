# Chat B Test Prompt: Frontend API Client & React Query Hooks

## Overview
This test prompt validates the Frontend API Client layer built for the SEO Intelligence Platform. The implementation includes a base API client with JWT authentication, 7 API clients for different resources, and 7 sets of React Query hooks for state management.

## Test Environment Setup

```bash
# Navigate to frontend directory
cd /home/user/seo-intelligence-platform/frontend

# Install dependencies (if not already done)
npm install

# Ensure all required packages are installed
# - axios
# - @tanstack/react-query
# - next
# - react
# - sonner (for toasts)
```

## Components to Test

### 1. Base API Client (`/frontend/src/lib/api-client.ts`)

**Features:**
- Axios instance with base URL configuration
- JWT token management (localStorage)
- Request interceptor (adds Bearer token)
- Response interceptor (handles 401, auto-refresh)
- Token refresh flow
- Helper methods (get, post, put, patch, delete)

**Test Cases:**

```typescript
// Test 1: API Client Initialization
import { apiClient } from '@/lib/api-client';

// Verify client is properly initialized
console.log('API Client initialized:', !!apiClient);

// Test 2: Token Management
apiClient.setAccessToken('test-token-123');
const token = localStorage.getItem('accessToken');
console.log('Token stored:', token === 'test-token-123');

// Test 3: Clear Token
apiClient.clearToken();
const clearedToken = localStorage.getItem('accessToken');
console.log('Token cleared:', clearedToken === null);

// Test 4: GET Request (mock)
// Should add Authorization header
// Should handle responses correctly
```

**Expected Results:**
- ✅ Client initializes with axios instance
- ✅ Tokens are stored/retrieved from localStorage
- ✅ Request interceptor adds Bearer token
- ✅ Response interceptor handles 401 errors
- ✅ Auto-refresh token flow works

---

### 2. Auth API Client (`/frontend/src/lib/api/auth.api.ts`)

**Endpoints Covered:**
- POST /auth/register
- POST /auth/login
- POST /auth/logout
- GET /auth/me
- POST /auth/password/request-reset
- POST /auth/password/reset
- POST /auth/password/change
- POST /auth/2fa/enable
- POST /auth/2fa/verify
- POST /auth/2fa/disable

**Test Cases:**

```typescript
import { authApi } from '@/lib/api/auth.api';

// Test 1: Register
const registerData = {
  email: 'test@example.com',
  password: 'SecurePass123!',
  firstName: 'Test',
  lastName: 'User',
  companyName: 'Test Company'
};
const registerResponse = await authApi.register(registerData);
console.log('Register response:', registerResponse);

// Test 2: Login
const loginData = {
  email: 'test@example.com',
  password: 'SecurePass123!'
};
const loginResponse = await authApi.login(loginData);
console.log('Login response:', loginResponse);

// Test 3: Get Current User
const currentUser = await authApi.getCurrentUser();
console.log('Current user:', currentUser);

// Test 4: Change Password
const passwordChanged = await authApi.changePassword('OldPass123!', 'NewPass123!');
console.log('Password changed:', passwordChanged);
```

**Expected Results:**
- ✅ Register creates new user account
- ✅ Login returns access and refresh tokens
- ✅ getCurrentUser returns user data
- ✅ Password reset flow works
- ✅ 2FA enable/verify/disable works

---

### 3. Projects API Client (`/frontend/src/lib/api/projects.api.ts`)

**Endpoints Covered:**
- GET /projects (with filters)
- GET /projects/:id
- POST /projects
- PATCH /projects/:id
- DELETE /projects/:id
- GET /projects/:id/overview
- GET /projects/:id/stats
- GET /projects/:id/health
- GET /projects/:id/top-pages
- POST /projects/:id/crawl
- POST /projects/:id/integrations
- POST /projects/:id/competitors
- GET /projects/:id/export

**Test Cases:**

```typescript
import { projectsApi } from '@/lib/api/projects.api';

// Test 1: Get All Projects
const projects = await projectsApi.getAll({ status: 'active' });
console.log('Projects:', projects);

// Test 2: Create Project
const newProject = await projectsApi.create({
  name: 'Test SEO Project',
  url: 'https://example.com',
  targetKeywords: ['seo', 'marketing'],
  country: 'US',
  language: 'en'
});
console.log('Created project:', newProject);

// Test 3: Get Project Overview
const overview = await projectsApi.getOverview(newProject.id);
console.log('Project overview:', overview);

// Test 4: Trigger Crawl
const crawl = await projectsApi.triggerCrawl(newProject.id);
console.log('Crawl triggered:', crawl);

// Test 5: Delete Project
const deleted = await projectsApi.delete(newProject.id);
console.log('Project deleted:', deleted);
```

**Expected Results:**
- ✅ Get all projects with filtering
- ✅ Create project with validation
- ✅ Get project details and stats
- ✅ Update project settings
- ✅ Trigger crawls and integrations
- ✅ Export project data

---

### 4. Keywords API Client (`/frontend/src/lib/api/keywords.api.ts`)

**Endpoints Covered:**
- GET /keywords (with filters)
- GET /keywords/:id
- POST /keywords
- POST /keywords/bulk-import
- PATCH /keywords/:id
- DELETE /keywords/:id
- DELETE /keywords/bulk
- GET /keywords/:id/rankings
- POST /keywords/:id/check
- GET /keywords/suggestions
- GET /keywords/difficulty
- GET /keywords/intent
- POST /keywords/research
- POST /keywords/groups
- POST /keywords/:id/tags

**Test Cases:**

```typescript
import { keywordsApi } from '@/lib/api/keywords.api';

// Test 1: Create Keyword
const keyword = await keywordsApi.create({
  projectId: 'project-123',
  keyword: 'best seo tools',
  searchVolume: 1200,
  difficulty: 65
});
console.log('Keyword created:', keyword);

// Test 2: Bulk Import
const imported = await keywordsApi.bulkImport('project-123', [
  'seo tools',
  'keyword research',
  'rank tracking'
]);
console.log('Bulk import:', imported);

// Test 3: Get Suggestions
const suggestions = await keywordsApi.getSuggestions('seo', 10);
console.log('Keyword suggestions:', suggestions);

// Test 4: Check Difficulty
const difficulty = await keywordsApi.getDifficulty('best seo tools');
console.log('Keyword difficulty:', difficulty);

// Test 5: Research
const research = await keywordsApi.research('seo tools', 'US', 'en');
console.log('Keyword research:', research);
```

**Expected Results:**
- ✅ Create and manage keywords
- ✅ Bulk import keywords
- ✅ Get ranking history
- ✅ Get keyword suggestions
- ✅ Calculate difficulty and intent
- ✅ Perform keyword research
- ✅ Manage keyword groups and tags

---

### 5. Rankings API Client (`/frontend/src/lib/api/rankings.api.ts`)

**Endpoints Covered:**
- GET /rankings (with filters)
- GET /rankings/history
- GET /rankings/trends
- GET /rankings/distribution
- GET /rankings/volatility
- POST /rankings/check
- GET /rankings/compare
- GET /rankings/competitors
- GET /rankings/serp-features
- POST /rankings/analyze-serp
- GET /rankings/forecast
- GET /rankings/opportunities
- GET /rankings/cannibalization
- GET /rankings/share-of-voice
- GET /rankings/visibility

**Test Cases:**

```typescript
import { rankingsApi } from '@/lib/api/rankings.api';

// Test 1: Get Ranking History
const history = await rankingsApi.getHistory('project-123', 'keyword-456', '30d');
console.log('Ranking history:', history);

// Test 2: Get Trends
const trends = await rankingsApi.getTrends('project-123', '30d');
console.log('Ranking trends:', trends);

// Test 3: Check Rankings
const check = await rankingsApi.checkRankings('project-123', ['kw-1', 'kw-2']);
console.log('Ranking check:', check);

// Test 4: Get Opportunities
const opportunities = await rankingsApi.getOpportunities('project-123', 11, 20);
console.log('Quick win opportunities:', opportunities);

// Test 5: Keyword Cannibalization
const cannibalization = await rankingsApi.getCannibalization('project-123');
console.log('Cannibalization issues:', cannibalization);
```

**Expected Results:**
- ✅ Get ranking history and trends
- ✅ Track ranking volatility
- ✅ Check current rankings
- ✅ Compare with competitors
- ✅ Analyze SERP features
- ✅ Forecast ranking changes
- ✅ Identify opportunities
- ✅ Detect cannibalization

---

### 6. Backlinks API Client (`/frontend/src/lib/api/backlinks.api.ts`)

**Endpoints Covered:**
- GET /backlinks (with filters)
- GET /backlinks/:id
- GET /backlinks/projects/:id/stats
- GET /backlinks/projects/:id/profile
- GET /backlinks/projects/:id/new
- GET /backlinks/projects/:id/lost
- GET /backlinks/projects/:id/top
- GET /backlinks/projects/:id/toxic
- GET /backlinks/projects/:id/anchor-text
- GET /backlinks/projects/:id/ref-domains
- POST /backlinks/:id/check
- POST /backlinks/projects/:id/disavow
- GET /backlinks/projects/:id/export

**Test Cases:**

```typescript
import { backlinksApi } from '@/lib/api/backlinks.api';

// Test 1: Get Backlink Stats
const stats = await backlinksApi.getStats('project-123', '30d');
console.log('Backlink stats:', stats);

// Test 2: Get Backlink Profile
const profile = await backlinksApi.getProfile('project-123');
console.log('Backlink profile:', profile);

// Test 3: Get New Backlinks
const newBacklinks = await backlinksApi.getNewBacklinks('project-123', 7);
console.log('New backlinks (7 days):', newBacklinks);

// Test 4: Get Toxic Backlinks
const toxic = await backlinksApi.getToxicBacklinks('project-123');
console.log('Toxic backlinks:', toxic);

// Test 5: Disavow Backlinks
const disavow = await backlinksApi.disavow('project-123', ['bl-1', 'bl-2']);
console.log('Disavowed:', disavow);
```

**Expected Results:**
- ✅ Get backlink statistics
- ✅ View backlink profile
- ✅ Track new and lost backlinks
- ✅ Identify toxic backlinks
- ✅ Analyze anchor text distribution
- ✅ Manage disavow list
- ✅ Export backlink data

---

### 7. Reports API Client (`/frontend/src/lib/api/reports.api.ts`)

**Endpoints Covered:**
- GET /reports (with filters)
- GET /reports/:id
- POST /reports
- PATCH /reports/:id
- DELETE /reports/:id
- POST /reports/:id/generate
- POST /reports/:id/schedule
- GET /reports/templates
- POST /reports/preview
- GET /reports/:id/download
- POST /reports/:id/email
- GET /reports/scheduled/:projectId
- DELETE /reports/:id/schedule
- POST /reports/:id/duplicate

**Test Cases:**

```typescript
import { reportsApi } from '@/lib/api/reports.api';

// Test 1: Get Templates
const templates = await reportsApi.getTemplates();
console.log('Report templates:', templates);

// Test 2: Create Report
const report = await reportsApi.create({
  projectId: 'project-123',
  name: 'Monthly SEO Report',
  templateId: 'overview',
  config: { period: '30d' }
});
console.log('Report created:', report);

// Test 3: Generate Report
const generated = await reportsApi.generate(report.id);
console.log('Report generated:', generated);

// Test 4: Schedule Report
const scheduled = await reportsApi.schedule(report.id, {
  frequency: 'monthly',
  dayOfMonth: 1,
  time: '09:00',
  recipients: ['team@example.com'],
  isActive: true
});
console.log('Report scheduled:', scheduled);

// Test 5: Download Report
const blob = await reportsApi.download(report.id);
console.log('Report downloaded:', blob.size);
```

**Expected Results:**
- ✅ Get available templates
- ✅ Create custom reports
- ✅ Generate PDF reports
- ✅ Schedule automated reports
- ✅ Preview reports
- ✅ Download and email reports
- ✅ Duplicate reports

---

### 8. Competitors API Client (`/frontend/src/lib/api/competitors.api.ts`)

**Endpoints Covered:**
- GET /competitors/projects/:id
- GET /competitors/:id
- POST /competitors
- DELETE /competitors/:id
- PATCH /competitors/:id
- GET /competitors/:id/metrics
- GET /competitors/projects/:id/overlap/:competitorId
- GET /competitors/projects/:id/gap/:competitorId
- GET /competitors/projects/:id/backlinks/:competitorId
- GET /competitors/projects/:id/content-gap/:competitorId
- GET /competitors/projects/:id/rankings/:competitorId
- GET /competitors/projects/:id/market-share
- GET /competitors/projects/:id/benchmark
- POST /competitors/:id/refresh
- POST /competitors/projects/:id/bulk

**Test Cases:**

```typescript
import { competitorsApi } from '@/lib/api/competitors.api';

// Test 1: Add Competitor
const competitor = await competitorsApi.add({
  projectId: 'project-123',
  domain: 'competitor.com',
  name: 'Main Competitor'
});
console.log('Competitor added:', competitor);

// Test 2: Get Competitor Metrics
const metrics = await competitorsApi.getMetrics(competitor.id, '30d');
console.log('Competitor metrics:', metrics);

// Test 3: Keyword Overlap
const overlap = await competitorsApi.getOverlap('project-123', competitor.id);
console.log('Keyword overlap:', overlap);

// Test 4: Gap Analysis
const gap = await competitorsApi.getGapAnalysis('project-123', competitor.id);
console.log('Keyword gap:', gap);

// Test 5: Market Share
const marketShare = await competitorsApi.getMarketShare('project-123');
console.log('Market share:', marketShare);
```

**Expected Results:**
- ✅ Add and manage competitors
- ✅ Get competitor metrics
- ✅ Analyze keyword overlap
- ✅ Find keyword gaps
- ✅ Compare backlinks
- ✅ Identify content gaps
- ✅ Compare rankings
- ✅ Calculate market share

---

## React Query Hooks Testing

### 9. Auth Hooks (`/frontend/src/hooks/use-auth.ts`)

**Test Cases:**

```typescript
import { useLogin, useCurrentUser, useLogout } from '@/hooks/use-auth';

// In a React component
function LoginTest() {
  const loginMutation = useLogin();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();

  const handleLogin = () => {
    loginMutation.mutate({
      email: 'test@example.com',
      password: 'SecurePass123!'
    });
  };

  // Test loading states
  console.log('Loading:', loginMutation.isPending);
  console.log('Error:', loginMutation.error);
  console.log('Success:', loginMutation.isSuccess);
}
```

**Expected Results:**
- ✅ Login mutation stores tokens
- ✅ Current user query fetches data
- ✅ Logout clears tokens and cache
- ✅ Password reset flow works
- ✅ 2FA hooks work correctly
- ✅ Loading and error states are tracked
- ✅ Toast notifications appear

---

### 10. Projects Hooks (`/frontend/src/hooks/use-projects.ts`)

**Test Cases:**

```typescript
import { useProjects, useCreateProject, useTriggerCrawl } from '@/hooks/use-projects';

function ProjectsTest() {
  const { data: projects, isLoading } = useProjects({ status: 'active' });
  const createProject = useCreateProject();
  const triggerCrawl = useTriggerCrawl();

  const handleCreate = () => {
    createProject.mutate({
      name: 'New Project',
      url: 'https://example.com',
      targetKeywords: ['test'],
      country: 'US',
      language: 'en'
    });
  };

  // Verify cache invalidation
  // After mutation, projects should refetch
}
```

**Expected Results:**
- ✅ Query hooks fetch and cache data
- ✅ Mutations invalidate related queries
- ✅ Optimistic updates work
- ✅ Toast notifications appear

---

### 11-15. Additional Hooks Testing

Test all remaining hooks following the same pattern:
- use-keywords.ts
- use-rankings.ts
- use-backlinks.ts
- use-reports.ts
- use-competitors.ts

**Common Test Scenarios:**
1. Query hooks fetch data correctly
2. Mutations trigger API calls
3. Cache invalidation works
4. Loading states are accurate
5. Error handling works
6. Toast notifications appear
7. Optimistic updates (if applicable)

---

## Integration Tests

### Test 1: Complete Authentication Flow

```typescript
// 1. Register new user
// 2. Login with credentials
// 3. Access protected resource
// 4. Logout
// 5. Verify token cleared
```

### Test 2: Project Management Flow

```typescript
// 1. Create new project
// 2. Add keywords to project
// 3. Trigger ranking check
// 4. View ranking history
// 5. Generate report
// 6. Delete project
```

### Test 3: Competitor Analysis Flow

```typescript
// 1. Add competitor
// 2. Get keyword overlap
// 3. Perform gap analysis
// 4. Compare backlinks
// 5. View market share
```

### Test 4: Token Refresh Flow

```typescript
// 1. Login and get tokens
// 2. Wait for access token to expire
// 3. Make API call
// 4. Verify automatic token refresh
// 5. Verify request succeeds
```

---

## Error Handling Tests

### Test 1: 401 Unauthorized
- Access protected route without token
- Verify redirect to login
- Verify token cleared

### Test 2: Network Errors
- Simulate network failure
- Verify error toast appears
- Verify retry logic (if applicable)

### Test 3: Validation Errors
- Submit invalid form data
- Verify validation errors displayed
- Verify toast error message

### Test 4: 404 Not Found
- Request non-existent resource
- Verify error handling
- Verify user feedback

---

## Performance Tests

### Test 1: Query Deduplication
- Make multiple identical requests
- Verify only one network call
- Verify all components get same data

### Test 2: Cache Invalidation
- Create/update/delete resource
- Verify related queries invalidate
- Verify fresh data fetched

### Test 3: Stale-While-Revalidate
- Load data from cache
- Verify background refetch
- Verify UI updates when fresh data arrives

---

## Summary Checklist

**API Clients (8 files):**
- ✅ Base API Client with JWT token management
- ✅ Auth API Client (10 endpoints)
- ✅ Projects API Client (13 endpoints)
- ✅ Keywords API Client (15 endpoints)
- ✅ Rankings API Client (16 endpoints)
- ✅ Backlinks API Client (13 endpoints)
- ✅ Reports API Client (14 endpoints)
- ✅ Competitors API Client (15 endpoints)

**React Query Hooks (7 files):**
- ✅ Auth Hooks (10 hooks)
- ✅ Projects Hooks (6 hooks)
- ✅ Keywords Hooks (13 hooks)
- ✅ Rankings Hooks (15 hooks)
- ✅ Backlinks Hooks (13 hooks)
- ✅ Reports Hooks (13 hooks)
- ✅ Competitors Hooks (15 hooks)

**Total Deliverables:**
- 15 files
- 2,041 lines of code
- 96 endpoints covered
- 85 React Query hooks

---

## Notes for Tester

1. **Environment**: All tests should run in the Next.js frontend application
2. **Backend**: Ensure backend API is running and accessible
3. **Authentication**: Use valid credentials for protected endpoints
4. **Data Persistence**: Some tests create/modify/delete data
5. **Network**: Tests assume stable network connection
6. **Browser**: Test in modern browsers (Chrome, Firefox, Safari)

## Success Criteria

All tests should pass with:
- ✅ API clients make correct HTTP requests
- ✅ Response data is properly typed
- ✅ Errors are handled gracefully
- ✅ React Query hooks fetch and cache data
- ✅ Mutations invalidate related queries
- ✅ Loading states are tracked
- ✅ Toast notifications appear
- ✅ Token management works correctly
- ✅ Auto-refresh token flow works
- ✅ Protected routes require authentication

---

**Test Execution Date**: _____________

**Tester Name**: _____________

**Results**: _____________

**Issues Found**: _____________
