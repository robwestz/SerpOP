# Chat B Test Prompt: Repository Layer - TypeORM Data Access

## Overview
This test prompt validates the Repository Layer built for the SEO Intelligence Platform backend. The implementation includes 9 repositories with TypeORM for database access, complex queries, and analytics capabilities.

## Test Environment Setup

```bash
# Navigate to backend directory
cd /home/user/seo-intelligence-platform/backend

# Install dependencies (if not already done)
npm install

# Ensure database is running
docker-compose up -d postgres

# Run migrations (when available)
npm run migration:run
```

## Components to Test

### 1. User Repository (`/backend/src/repositories/user.repository.ts`)

**Features:**
- Basic CRUD operations
- Email-based lookups with password selection
- Role and status filtering
- Tenant isolation
- 2FA management
- Refresh token handling
- Password reset tokens
- Soft delete support

**Test Cases:**

```typescript
import { UserRepository } from './repositories/user.repository';

// Test 1: Create User
const user = await userRepository.create({
  email: 'test@example.com',
  password: 'hashedPassword123',
  firstName: 'Test',
  lastName: 'User',
  role: 'admin',
  tenantId: 'tenant-123',
  status: 'active',
});
console.log('User created:', user.id);

// Test 2: Find by Email
const foundUser = await userRepository.findByEmail('test@example.com');
console.log('Found user:', foundUser.email);

// Test 3: Find by Email with Password (for login)
const userWithPassword = await userRepository.findByEmailWithPassword('test@example.com');
console.log('User has password:', !!userWithPassword.password);

// Test 4: Update Last Login
await userRepository.updateLastLogin(user.id);
const updated = await userRepository.findById(user.id);
console.log('Last login updated:', !!updated.lastLoginAt);

// Test 5: Enable 2FA
await userRepository.enable2FA(user.id, 'secret-key-123');
const user2FA = await userRepository.findById(user.id);
console.log('2FA enabled:', user2FA.twoFactorEnabled);

// Test 6: Find by Tenant
const tenantUsers = await userRepository.findByTenant('tenant-123');
console.log('Users in tenant:', tenantUsers.length);

// Test 7: Find by Role
const admins = await userRepository.findByRole('admin');
console.log('Admin users:', admins.length);

// Test 8: Count by Tenant
const userCount = await userRepository.countByTenant('tenant-123');
console.log('User count:', userCount);

// Test 9: Set Reset Token
const resetToken = 'reset-token-123';
const expiresAt = new Date(Date.now() + 3600000);
await userRepository.setResetToken(user.id, resetToken, expiresAt);
const userWithToken = await userRepository.findByResetToken(resetToken);
console.log('Reset token set:', !!userWithToken);

// Test 10: Soft Delete
await userRepository.delete(user.id);
const deletedUser = await userRepository.findById(user.id);
console.log('User soft deleted:', !!deletedUser.deletedAt);
```

**Expected Results:**
- ✅ Users can be created with all required fields
- ✅ Email lookups work with and without password
- ✅ Tenant filtering returns correct users
- ✅ Role-based queries work
- ✅ 2FA can be enabled/disabled
- ✅ Refresh tokens can be stored and retrieved
- ✅ Password reset tokens work
- ✅ Soft delete preserves data

---

### 2. Project Repository (`/backend/src/repositories/project.repository.ts`)

**Features:**
- CRUD with relations (tenant, createdBy, keywords, competitors)
- Status filtering (active/paused/archived)
- Full-text search
- Health score tracking
- Last crawl tracking
- Projects needing crawl identification
- Health score range queries
- Keyword count incrementing

**Test Cases:**

```typescript
import { ProjectRepository } from './repositories/project.repository';

// Test 1: Create Project
const project = await projectRepository.create({
  name: 'SEO Project 1',
  url: 'https://example.com',
  tenantId: 'tenant-123',
  createdById: user.id,
  status: 'active',
  healthScore: 85,
});
console.log('Project created:', project.id);

// Test 2: Find with Relations
const projectWithRelations = await projectRepository.findByIdWithRelations(project.id);
console.log('Relations loaded:', {
  hasTenant: !!projectWithRelations.tenant,
  hasCreatedBy: !!projectWithRelations.createdBy,
});

// Test 3: Find by Status
const activeProjects = await projectRepository.findByTenantAndStatus('tenant-123', 'active');
console.log('Active projects:', activeProjects.length);

// Test 4: Search Projects
const searchResults = await projectRepository.searchProjects('SEO', 'tenant-123');
console.log('Search results:', searchResults.length);

// Test 5: Update Health Score
await projectRepository.updateHealthScore(project.id, 90);
const updated = await projectRepository.findById(project.id);
console.log('Health score updated:', updated.healthScore === 90);

// Test 6: Update Last Crawl
await projectRepository.updateLastCrawl(project.id);
const crawled = await projectRepository.findById(project.id);
console.log('Last crawl updated:', !!crawled.lastCrawledAt);

// Test 7: Get Projects Needing Crawl
const needCrawl = await projectRepository.getProjectsNeedingCrawl(24);
console.log('Projects needing crawl:', needCrawl.length);

// Test 8: Get by Health Score Range
const lowHealthProjects = await projectRepository.getProjectsByHealthScore(0, 50, 'tenant-123');
console.log('Low health projects:', lowHealthProjects.length);

// Test 9: Get Project Stats
const stats = await projectRepository.getProjectStats(project.id);
console.log('Project stats:', stats);

// Test 10: Check Exists
const exists = await projectRepository.exists('https://example.com', 'tenant-123');
console.log('Project exists:', exists);
```

**Expected Results:**
- ✅ Projects created with all relations
- ✅ Status filtering works
- ✅ Full-text search finds projects
- ✅ Health score can be updated and queried
- ✅ Last crawl timestamp tracked
- ✅ Projects needing crawl identified
- ✅ Stats aggregation works

---

### 3. Keyword Repository (`/backend/src/repositories/keyword.repository.ts`)

**Features:**
- Bulk create/delete
- Advanced filtering (volume, difficulty, intent, tags, group)
- Tag management
- Group management
- Position tracking
- Top keywords by volume/position
- Intent-based queries
- Opportunities (positions 11-20)
- Keywords needing check
- Keyword stats aggregation

**Test Cases:**

```typescript
import { KeywordRepository } from './repositories/keyword.repository';

// Test 1: Create Keyword
const keyword = await keywordRepository.create({
  keyword: 'seo tools',
  projectId: project.id,
  tenantId: 'tenant-123',
  searchVolume: 12000,
  difficulty: 65,
  intent: 'informational',
  currentPosition: 15,
});
console.log('Keyword created:', keyword.id);

// Test 2: Bulk Create
const bulkKeywords = await keywordRepository.bulkCreate([
  { keyword: 'keyword research', projectId: project.id, tenantId: 'tenant-123', searchVolume: 5000 },
  { keyword: 'rank tracking', projectId: project.id, tenantId: 'tenant-123', searchVolume: 3000 },
]);
console.log('Bulk created:', bulkKeywords.length);

// Test 3: Filter by Volume Range
const highVolumeKeywords = await keywordRepository.findAll(project.id, 'tenant-123', {
  minVolume: 10000,
});
console.log('High volume keywords:', highVolumeKeywords.length);

// Test 4: Filter by Difficulty
const easyKeywords = await keywordRepository.findAll(project.id, 'tenant-123', {
  maxDifficulty: 40,
});
console.log('Easy keywords:', easyKeywords.length);

// Test 5: Add Tags
await keywordRepository.addTags(keyword.id, ['important', 'priority']);
const withTags = await keywordRepository.findById(keyword.id);
console.log('Tags added:', withTags.tags);

// Test 6: Set Group
await keywordRepository.setGroup(keyword.id, 'product-keywords');
const withGroup = await keywordRepository.findById(keyword.id);
console.log('Group set:', withGroup.group);

// Test 7: Update Position
await keywordRepository.updatePosition(keyword.id, 12, 3);
const updated = await keywordRepository.findById(keyword.id);
console.log('Position updated:', updated.currentPosition, 'change:', updated.positionChange);

// Test 8: Get Top Keywords by Volume
const topKeywords = await keywordRepository.getTopKeywordsByVolume(project.id, 5);
console.log('Top 5 keywords:', topKeywords.length);

// Test 9: Get by Intent
const infoKeywords = await keywordRepository.getKeywordsByIntent(project.id, 'informational');
console.log('Informational keywords:', infoKeywords.length);

// Test 10: Get Opportunities (positions 11-20)
const opportunities = await keywordRepository.getOpportunities(project.id, 11, 20);
console.log('Quick win opportunities:', opportunities.length);

// Test 11: Get Keywords Stats
const keywordStats = await keywordRepository.getKeywordStats(project.id);
console.log('Keyword stats:', keywordStats);

// Test 12: Search Keywords
const searchResults = await keywordRepository.searchKeywords('seo', project.id);
console.log('Keyword search results:', searchResults.length);
```

**Expected Results:**
- ✅ Bulk operations work
- ✅ Volume/difficulty filtering accurate
- ✅ Tags can be added/removed
- ✅ Groups can be set
- ✅ Position tracking works
- ✅ Top keywords identified
- ✅ Intent filtering works
- ✅ Opportunities identified correctly
- ✅ Stats aggregation accurate

---

### 4. Ranking Repository (`/backend/src/repositories/ranking.repository.ts`)

**Features:**
- Bulk create rankings
- Date range queries
- Latest ranking per keyword
- Position distribution calculation
- Trending keywords analysis
- Volatility score calculation
- Improved/declined keyword detection
- Visibility score calculation
- SERP features tracking

**Test Cases:**

```typescript
import { RankingRepository } from './repositories/ranking.repository';

// Test 1: Create Ranking
const ranking = await rankingRepository.create({
  keywordId: keyword.id,
  projectId: project.id,
  tenantId: 'tenant-123',
  position: 15,
  positionChange: -3,
  url: 'https://example.com/page',
  checkedAt: new Date(),
});
console.log('Ranking created:', ranking.id);

// Test 2: Bulk Create
const bulkRankings = await rankingRepository.bulkCreate([
  { keywordId: 'kw-1', projectId: project.id, tenantId: 'tenant-123', position: 5, checkedAt: new Date() },
  { keywordId: 'kw-2', projectId: project.id, tenantId: 'tenant-123', position: 12, checkedAt: new Date() },
]);
console.log('Bulk rankings created:', bulkRankings.length);

// Test 3: Find by Date Range
const startDate = new Date('2024-01-01');
const endDate = new Date('2024-01-31');
const rangeRankings = await rankingRepository.findByDateRange(project.id, startDate, endDate);
console.log('Rankings in range:', rangeRankings.length);

// Test 4: Get Latest by Keyword
const latestRanking = await rankingRepository.findLatestByKeyword(keyword.id);
console.log('Latest ranking:', latestRanking.position);

// Test 5: Get Latest by Project
const latestRankings = await rankingRepository.findLatestByProject(project.id);
console.log('Latest rankings for project:', latestRankings.length);

// Test 6: Get Average Position
const avgPosition = await rankingRepository.getAveragePosition(project.id);
console.log('Average position:', avgPosition);

// Test 7: Get Position Distribution
const distribution = await rankingRepository.getPositionDistribution(project.id);
console.log('Position distribution:', distribution);

// Test 8: Get Trending Keywords
const trending = await rankingRepository.getTrendingKeywords(project.id, 7);
console.log('Trending keywords:', trending.length);

// Test 9: Get Volatility Score
const volatility = await rankingRepository.getVolatilityScore(project.id, 30);
console.log('Volatility score:', volatility);

// Test 10: Get Improved Keywords
const improved = await rankingRepository.getImprovedKeywords(project.id, 7);
console.log('Improved keywords:', improved.length);

// Test 11: Get Declined Keywords
const declined = await rankingRepository.getDeclinedKeywords(project.id, 7);
console.log('Declined keywords:', declined.length);

// Test 12: Get Ranking History
const history = await rankingRepository.getRankingHistory(keyword.id, 30);
console.log('Ranking history:', history.length);

// Test 13: Get Visibility Score
const visibility = await rankingRepository.getVisibilityScore(project.id);
console.log('Visibility score:', visibility);
```

**Expected Results:**
- ✅ Rankings tracked over time
- ✅ Latest rankings retrievable
- ✅ Position distribution calculated
- ✅ Trending analysis works
- ✅ Volatility measured accurately
- ✅ Improved/declined detection works
- ✅ Visibility score calculated

---

### 5. Backlink Repository (`/backend/src/repositories/backlink.repository.ts`)

**Features:**
- Bulk create backlinks
- Link type filtering (dofollow/nofollow)
- Active/toxic backlink filtering
- Domain authority filtering
- Spam score filtering
- New/lost backlink tracking
- Top backlinks by authority
- Anchor text distribution
- Referring domains analysis
- Backlink stats aggregation

**Test Cases:**

```typescript
import { BacklinkRepository } from './repositories/backlink.repository';

// Test 1: Create Backlink
const backlink = await backlinkRepository.create({
  projectId: project.id,
  tenantId: 'tenant-123',
  sourceUrl: 'https://authority-site.com/article',
  targetUrl: 'https://example.com',
  sourceDomain: 'authority-site.com',
  anchorText: 'best seo tools',
  linkType: 'dofollow',
  domainAuthority: 75,
  pageAuthority: 65,
  spamScore: 2,
  isActive: true,
  isToxic: false,
  firstSeen: new Date(),
  lastSeen: new Date(),
});
console.log('Backlink created:', backlink.id);

// Test 2: Find Active Backlinks
const activeBacklinks = await backlinkRepository.findActiveBacklinks(project.id);
console.log('Active backlinks:', activeBacklinks.length);

// Test 3: Find by Link Type
const dofollow = await backlinkRepository.findByLinkType(project.id, 'dofollow');
console.log('Dofollow backlinks:', dofollow.length);

// Test 4: Find Toxic Backlinks
const toxic = await backlinkRepository.findToxicBacklinks(project.id);
console.log('Toxic backlinks:', toxic.length);

// Test 5: Find New Backlinks (last 7 days)
const newBacklinks = await backlinkRepository.findNewBacklinks(project.id, 7);
console.log('New backlinks:', newBacklinks.length);

// Test 6: Find Lost Backlinks
const lostBacklinks = await backlinkRepository.findLostBacklinks(project.id, 7);
console.log('Lost backlinks:', lostBacklinks.length);

// Test 7: Find Top Backlinks
const topBacklinks = await backlinkRepository.findTopBacklinks(project.id, 10);
console.log('Top 10 backlinks by DA:', topBacklinks.length);

// Test 8: Mark as Toxic
await backlinkRepository.markAsToxic(backlink.id);
const markedToxic = await backlinkRepository.findById(backlink.id);
console.log('Marked as toxic:', markedToxic.isToxic);

// Test 9: Get Backlink Stats
const stats = await backlinkRepository.getBacklinkStats(project.id);
console.log('Backlink stats:', stats);

// Test 10: Get Anchor Text Distribution
const anchorDistribution = await backlinkRepository.getAnchorTextDistribution(project.id);
console.log('Anchor text distribution:', anchorDistribution);

// Test 11: Get Referring Domains
const refDomains = await backlinkRepository.getReferringDomains(project.id);
console.log('Referring domains:', refDomains.length);

// Test 12: Count by Link Type
const dofollowCount = await backlinkRepository.countByLinkType(project.id, 'dofollow');
console.log('Dofollow count:', dofollowCount);
```

**Expected Results:**
- ✅ Backlinks tracked with all metrics
- ✅ Active/inactive status tracked
- ✅ Toxic backlinks identified
- ✅ New/lost backlinks detected
- ✅ Link type filtering works
- ✅ Anchor text analysis accurate
- ✅ Referring domains aggregated
- ✅ Stats calculation correct

---

### 6. Report Repository (`/backend/src/repositories/report.repository.ts`)

**Features:**
- Status tracking (draft/generating/ready/failed)
- Schedule management
- File URL storage
- Template association
- Duplicate functionality
- Recent reports queries

**Test Cases:**

```typescript
import { ReportRepository } from './repositories/report.repository';

// Test 1: Create Report
const report = await reportRepository.create({
  projectId: project.id,
  tenantId: 'tenant-123',
  createdById: user.id,
  name: 'Monthly SEO Report',
  description: 'January 2024 report',
  templateId: 'overview',
  status: 'draft',
  config: { period: '30d' },
});
console.log('Report created:', report.id);

// Test 2: Update Status to Generating
await reportRepository.updateStatus(report.id, 'generating');
const generating = await reportRepository.findById(report.id);
console.log('Status updated:', generating.status);

// Test 3: Set File URL (marks as ready)
await reportRepository.setFileUrl(report.id, 'https://storage.com/reports/report.pdf');
const ready = await reportRepository.findById(report.id);
console.log('Report ready:', ready.status === 'ready', ready.fileUrl);

// Test 4: Find by Status
const readyReports = await reportRepository.findByStatus('ready', 'tenant-123');
console.log('Ready reports:', readyReports.length);

// Test 5: Update Schedule
const schedule = {
  frequency: 'monthly',
  dayOfMonth: 1,
  time: '09:00',
  recipients: ['team@example.com'],
  isActive: true,
};
await reportRepository.updateSchedule(report.id, schedule);
const scheduled = await reportRepository.findById(report.id);
console.log('Report scheduled:', !!scheduled.schedule);

// Test 6: Find Scheduled Reports
const scheduledReports = await reportRepository.findScheduled(project.id);
console.log('Scheduled reports:', scheduledReports.length);

// Test 7: Cancel Schedule
await reportRepository.cancelSchedule(report.id);
const cancelled = await reportRepository.findById(report.id);
console.log('Schedule cancelled:', !cancelled.schedule?.isActive);

// Test 8: Duplicate Report
const duplicate = await reportRepository.duplicate(report.id, user.id);
console.log('Report duplicated:', duplicate.name.includes('Copy'));

// Test 9: Get Recent Reports
const recentReports = await reportRepository.getRecentReports(5, 'tenant-123');
console.log('Recent reports:', recentReports.length);

// Test 10: Count by Status
const draftCount = await reportRepository.countByStatus('draft', 'tenant-123');
console.log('Draft reports:', draftCount);
```

**Expected Results:**
- ✅ Report lifecycle tracked
- ✅ Status transitions work
- ✅ File URLs stored
- ✅ Schedules managed
- ✅ Duplication works
- ✅ Filtering by status works

---

### 7. Competitor Repository (`/backend/src/repositories/competitor.repository.ts`)

**Features:**
- Status tracking (active/inactive)
- Domain uniqueness per project
- Metrics storage
- Last update tracking
- Bulk create support

**Test Cases:**

```typescript
import { CompetitorRepository } from './repositories/competitor.repository';

// Test 1: Create Competitor
const competitor = await competitorRepository.create({
  projectId: project.id,
  tenantId: 'tenant-123',
  domain: 'competitor.com',
  name: 'Main Competitor',
  status: 'active',
  addedAt: new Date(),
});
console.log('Competitor created:', competitor.id);

// Test 2: Find by Domain
const found = await competitorRepository.findByDomain('competitor.com', project.id);
console.log('Found by domain:', found.domain);

// Test 3: Find Active Competitors
const activeCompetitors = await competitorRepository.findActiveCompetitors(project.id);
console.log('Active competitors:', activeCompetitors.length);

// Test 4: Update Metrics
await competitorRepository.updateMetrics(competitor.id, {
  domainAuthority: 80,
  organicTraffic: 150000,
  organicKeywords: 12000,
});
const withMetrics = await competitorRepository.findById(competitor.id);
console.log('Metrics updated:', !!withMetrics.metrics);

// Test 5: Update Last Update
await competitorRepository.updateLastUpdate(competitor.id);
const updated = await competitorRepository.findById(competitor.id);
console.log('Last update set:', !!updated.lastUpdated);

// Test 6: Update Status
await competitorRepository.updateStatus(competitor.id, 'inactive');
const inactive = await competitorRepository.findById(competitor.id);
console.log('Status changed:', inactive.status);

// Test 7: Check Exists
const exists = await competitorRepository.exists('competitor.com', project.id);
console.log('Competitor exists:', exists);

// Test 8: Count Competitors
const count = await competitorRepository.countByProject(project.id);
console.log('Total competitors:', count);
```

**Expected Results:**
- ✅ Competitors tracked per project
- ✅ Domain uniqueness enforced
- ✅ Metrics storage works
- ✅ Status management works
- ✅ Last update tracked

---

### 8. Analytics Repository (`/backend/src/repositories/analytics.repository.ts`)

**Features:**
- Date-based queries
- Traffic trend analysis
- Average metrics calculation
- Conversion rate calculation
- Top pages aggregation
- Date range filtering

**Test Cases:**

```typescript
import { AnalyticsRepository } from './repositories/analytics.repository';

// Test 1: Create Analytics Entry
const analytics = await analyticsRepository.create({
  projectId: project.id,
  tenantId: 'tenant-123',
  date: new Date(),
  sessions: 5000,
  pageviews: 15000,
  bounceRate: 45.5,
  avgSessionDuration: 180,
  conversions: 150,
  topPages: [
    { path: '/products', pageviews: 5000 },
    { path: '/blog', pageviews: 3000 },
  ],
});
console.log('Analytics created:', analytics.id);

// Test 2: Find by Date
const byDate = await analyticsRepository.findByDate(project.id, new Date());
console.log('Analytics for date:', !!byDate);

// Test 3: Find by Date Range
const startDate = new Date('2024-01-01');
const endDate = new Date('2024-01-31');
const rangeData = await analyticsRepository.findByDateRange(project.id, startDate, endDate);
console.log('Analytics in range:', rangeData.length);

// Test 4: Find Latest
const latest = await analyticsRepository.findLatest(project.id);
console.log('Latest analytics:', latest.date);

// Test 5: Get Total Traffic (30 days)
const totalTraffic = await analyticsRepository.getTotalTraffic(project.id, 30);
console.log('Total traffic (30d):', totalTraffic);

// Test 6: Get Average Metrics
const avgMetrics = await analyticsRepository.getAverageMetrics(project.id, 30);
console.log('Average metrics:', avgMetrics);

// Test 7: Get Traffic Trend
const trend = await analyticsRepository.getTrafficTrend(project.id, 30);
console.log('Traffic trend:', trend.length);

// Test 8: Get Conversion Rate
const conversionRate = await analyticsRepository.getConversionRate(project.id, 30);
console.log('Conversion rate:', conversionRate);

// Test 9: Get Top Pages
const topPages = await analyticsRepository.getTopPages(project.id, 30, 10);
console.log('Top pages:', topPages.length);

// Test 10: Check Exists
const exists = await analyticsRepository.exists(project.id, new Date());
console.log('Analytics exists for date:', exists);
```

**Expected Results:**
- ✅ Analytics tracked by date
- ✅ Date range queries work
- ✅ Traffic aggregation accurate
- ✅ Average calculations correct
- ✅ Trends identified
- ✅ Conversion rates calculated
- ✅ Top pages aggregated

---

### 9. Integration Repository (`/backend/src/repositories/integration.repository.ts`)

**Features:**
- Provider-based queries (GSC, GA, Ahrefs, SEMrush, Moz)
- Status tracking (active/inactive/error)
- Config management
- Last sync tracking
- Error handling

**Test Cases:**

```typescript
import { IntegrationRepository } from './repositories/integration.repository';

// Test 1: Create Integration
const integration = await integrationRepository.create({
  projectId: project.id,
  tenantId: 'tenant-123',
  provider: 'gsc',
  status: 'active',
  config: {
    siteUrl: 'https://example.com',
    apiKey: 'encrypted-key',
  },
  connectedAt: new Date(),
});
console.log('Integration created:', integration.id);

// Test 2: Find by Provider
const gscIntegrations = await integrationRepository.findByProvider('gsc');
console.log('GSC integrations:', gscIntegrations.length);

// Test 3: Find by Project and Provider
const projectGSC = await integrationRepository.findByProjectAndProvider(project.id, 'gsc');
console.log('Project GSC integration:', !!projectGSC);

// Test 4: Find Active Integrations
const activeIntegrations = await integrationRepository.findActiveIntegrations(project.id);
console.log('Active integrations:', activeIntegrations.length);

// Test 5: Update Last Sync
await integrationRepository.updateLastSync(integration.id);
const synced = await integrationRepository.findById(integration.id);
console.log('Last sync updated:', !!synced.lastSyncedAt);

// Test 6: Update Config
await integrationRepository.updateConfig(integration.id, {
  siteUrl: 'https://new-example.com',
});
const updatedConfig = await integrationRepository.findById(integration.id);
console.log('Config updated:', updatedConfig.config.siteUrl);

// Test 7: Set Error
await integrationRepository.setError(integration.id, 'API quota exceeded');
const withError = await integrationRepository.findById(integration.id);
console.log('Error set:', withError.status === 'error', withError.lastError);

// Test 8: Clear Error
await integrationRepository.clearError(integration.id);
const cleared = await integrationRepository.findById(integration.id);
console.log('Error cleared:', cleared.status === 'active', !cleared.lastError);

// Test 9: Get Integration Stats
const stats = await integrationRepository.getIntegrationStats(project.id);
console.log('Integration stats:', stats);

// Test 10: Check Exists
const exists = await integrationRepository.exists(project.id, 'gsc');
console.log('Integration exists:', exists);
```

**Expected Results:**
- ✅ Integrations tracked per provider
- ✅ Status management works
- ✅ Config stored securely
- ✅ Last sync tracked
- ✅ Error handling works
- ✅ Provider filtering accurate

---

## Integration Tests

### Test 1: Complete Project Setup Flow

```typescript
// 1. Create User
const user = await userRepository.create({...});

// 2. Create Project
const project = await projectRepository.create({...});

// 3. Add Keywords
const keywords = await keywordRepository.bulkCreate([...]);

// 4. Add Competitors
const competitors = await competitorRepository.bulkCreate([...]);

// 5. Track Rankings
const rankings = await rankingRepository.bulkCreate([...]);

// 6. Add Backlinks
const backlinks = await backlinkRepository.bulkCreate([...]);

// 7. Connect Integration
const integration = await integrationRepository.create({...});

// 8. Add Analytics
const analytics = await analyticsRepository.create({...});

// 9. Generate Report
const report = await reportRepository.create({...});

console.log('Complete project setup successful!');
```

### Test 2: Analytics Dashboard Query

```typescript
// Aggregate all data for dashboard
const dashboardData = {
  project: await projectRepository.findByIdWithRelations(projectId),
  stats: {
    keywords: await keywordRepository.countByProject(projectId),
    backlinks: await backlinkRepository.countByProject(projectId),
    competitors: await competitorRepository.countByProject(projectId),
  },
  rankings: {
    average: await rankingRepository.getAveragePosition(projectId),
    distribution: await rankingRepository.getPositionDistribution(projectId),
    visibility: await rankingRepository.getVisibilityScore(projectId),
  },
  backlinks: await backlinkRepository.getBacklinkStats(projectId),
  analytics: await analyticsRepository.getAverageMetrics(projectId, 30),
  traffic: await analyticsRepository.getTrafficTrend(projectId, 30),
};

console.log('Dashboard data:', dashboardData);
```

### Test 3: Performance Monitoring

```typescript
// Get all projects needing attention
const needsAttention = {
  projectsNeedingCrawl: await projectRepository.getProjectsNeedingCrawl(24),
  keywordsNeedingCheck: await keywordRepository.getKeywordsNeedingCheck(24),
  backlinksNeedingCheck: await backlinkRepository.getBacklinksNeedingCheck(24),
  lowHealthProjects: await projectRepository.getProjectsByHealthScore(0, 50),
};

console.log('Items needing attention:', needsAttention);
```

---

## Performance Tests

### Test 1: Bulk Operations Performance
- Create 1000 keywords in bulk
- Verify completion time < 5 seconds
- Verify all keywords created

### Test 2: Complex Query Performance
- Query with multiple joins and filters
- Verify completion time < 1 second
- Verify correct results

### Test 3: Aggregation Performance
- Calculate stats for large dataset
- Verify completion time < 2 seconds
- Verify accuracy

---

## Summary Checklist

**Repositories (9 files, 2,133 LOC):**
- ✅ User Repository (195 LOC) - 23 methods
- ✅ Project Repository (245 LOC) - 23 methods
- ✅ Keyword Repository (314 LOC) - 29 methods
- ✅ Ranking Repository (333 LOC) - 26 methods
- ✅ Backlink Repository (298 LOC) - 27 methods
- ✅ Report Repository (189 LOC) - 16 methods
- ✅ Competitor Repository (129 LOC) - 12 methods
- ✅ Analytics Repository (220 LOC) - 16 methods
- ✅ Integration Repository (210 LOC) - 18 methods

**Total: 190 repository methods**

**Features Tested:**
- ✅ CRUD operations
- ✅ Complex filtering
- ✅ Aggregations and stats
- ✅ Date range queries
- ✅ Bulk operations
- ✅ Soft deletes
- ✅ Relations loading
- ✅ Full-text search
- ✅ Analytics calculations

---

**Test Execution Date**: _____________

**Tester Name**: _____________

**Database**: PostgreSQL / MySQL / SQLite

**Results**: _____________

**Issues Found**: _____________
