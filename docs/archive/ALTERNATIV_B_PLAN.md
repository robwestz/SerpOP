# 🚀 Alternativ B: Komplett Backend Integration Plan

## 📊 Översikt

Efter att frontend-PR:n är mergad ska vi bygga ~22,500 LOC backend för att få 100% fungerande integration mellan frontend och backend.

**Total uppskattad tid**: 150-200 timmar (3-4 veckor intensivt arbete)

---

## 📋 Fas 1: GSC Integration (PR #2)

### Mål: Komplett Google Search Console Backend
**Tidsåtgång**: 30-40 timmar
**LOC**: 3,000-3,500

### Filer att skapa:

#### 1. Connection Management
```typescript
// backend/src/integrations/google-search-console/services/gsc-connection.service.ts (~600 LOC)
- getConnections(tenantId: string): Promise<GSCConnection[]>
- getConnection(id: string): Promise<GSCConnection>
- createConnection(dto: CreateGSCConnectionDto): Promise<GSCConnection>
- updateConnection(id: string, dto: UpdateGSCConnectionDto): Promise<GSCConnection>
- deleteConnection(id: string): Promise<void>
- testConnection(id: string): Promise<TestResult>
- syncConnection(id: string): Promise<SyncJob>
- getSyncJob(id: string): Promise<SyncJob>
```

#### 2. OAuth Flow
```typescript
// backend/src/integrations/google-search-console/services/gsc-oauth.service.ts (~500 LOC)
- initiateOAuthFlow(tenantId: string): Promise<AuthorizationUrl>
- handleOAuthCallback(code: string, state: string): Promise<GSCConnection>
- refreshAccessToken(connectionId: string): Promise<void>
- revokeAccess(connectionId: string): Promise<void>
```

#### 3. Sync Service
```typescript
// backend/src/integrations/google-search-console/services/gsc-sync.service.ts (~700 LOC)
- startSync(connectionId: string, options: SyncOptions): Promise<SyncJob>
- monitorSync(jobId: string): Promise<SyncStatus>
- cancelSync(jobId: string): Promise<void>
- getHistoricalData(connectionId: string, range: DateRange): Promise<void>
- scheduleAutoSync(connectionId: string, schedule: CronExpression): Promise<void>
```

#### 4. Performance Service (Enhanced)
```typescript
// backend/src/integrations/google-search-console/services/gsc-performance.service.ts (~400 LOC)
- getPerformanceMetrics(request: GSCMetricsRequest): Promise<GSCMetrics>
- getRawPerformance(request: GSCApiRequest): Promise<GSCRawData>
- getPerformanceComparison(request: ComparisonRequest): Promise<Comparison>
```

#### 5. Index & Coverage
```typescript
// backend/src/integrations/google-search-console/services/gsc-index.service.ts (~300 LOC)
- getIndexStatus(connectionId: string): Promise<IndexStatus>
- requestIndexing(connectionId: string, url: string): Promise<IndexingResult>
- inspectUrl(connectionId: string, url: string): Promise<UrlInspection>
```

#### 6. Controllers
```typescript
// backend/src/integrations/google-search-console/controllers/gsc-connection.controller.ts (~400 LOC)
// backend/src/integrations/google-search-console/controllers/gsc-oauth.controller.ts (~200 LOC)
```

#### 7. DTOs & Entities
```typescript
// backend/src/integrations/google-search-console/dto/*.ts (~400 LOC)
// backend/src/integrations/google-search-console/entities/*.ts
```

### API Endpoints att implementera:

```
POST   /api/v1/gsc/oauth/authorize
POST   /api/v1/gsc/oauth/callback
GET    /api/v1/gsc/connections
GET    /api/v1/gsc/connections/:id
POST   /api/v1/gsc/connections
PATCH  /api/v1/gsc/connections/:id
DELETE /api/v1/gsc/connections/:id
POST   /api/v1/gsc/connections/:id/test
POST   /api/v1/gsc/connections/:id/sync
GET    /api/v1/gsc/sync-jobs/:id
POST   /api/v1/gsc/connections/:id/performance
POST   /api/v1/gsc/connections/:id/performance/raw
POST   /api/v1/gsc/connections/:id/performance/comparison
GET    /api/v1/gsc/connections/:id/index-status
POST   /api/v1/gsc/connections/:id/request-indexing
POST   /api/v1/gsc/connections/:id/inspect-url
POST   /api/v1/gsc/connections/:id/analyze-query
POST   /api/v1/gsc/connections/:id/related-queries
GET    /api/v1/gsc/connections/:id/sitemaps
POST   /api/v1/gsc/connections/:id/sitemaps
DELETE /api/v1/gsc/connections/:id/sitemaps/:sitemapPath
```

### Testning:
- [ ] Unit tests för alla services (~500 LOC)
- [ ] Integration tests för OAuth flow (~300 LOC)
- [ ] E2E tests för connection management (~400 LOC)

---

## 📋 Fas 2: GA4 Integration (PR #3)

### Mål: Komplett Google Analytics 4 Backend
**Tidsåtgång**: 30-40 timmar
**LOC**: 4,000-4,500

### Filer att skapa:

#### 1. Connection Management
```typescript
// backend/src/integrations/google-analytics/services/ga4-connection.service.ts (~700 LOC)
- getConnections(tenantId: string): Promise<GA4Connection[]>
- getConnection(id: string): Promise<GA4Connection>
- createConnection(dto: CreateGA4ConnectionDto): Promise<GA4Connection>
- updateConnection(id: string, dto: UpdateGA4ConnectionDto): Promise<GA4Connection>
- deleteConnection(id: string): Promise<void>
- testConnection(id: string): Promise<TestResult>
- syncProperties(connectionId: string): Promise<GA4Property[]>
```

#### 2. OAuth Flow
```typescript
// backend/src/integrations/google-analytics/services/ga4-oauth.service.ts (~500 LOC)
- initiateOAuthFlow(tenantId: string): Promise<AuthorizationUrl>
- handleOAuthCallback(code: string, state: string): Promise<GA4Connection>
- refreshAccessToken(connectionId: string): Promise<void>
- revokeAccess(connectionId: string): Promise<void>
```

#### 3. Analytics Service
```typescript
// backend/src/integrations/google-analytics/services/ga4-analytics.service.ts (~800 LOC)
- runReport(request: GA4ReportRequest): Promise<GA4Report>
- getMetrics(request: MetricsRequest): Promise<GA4Metrics>
- getDimensions(request: DimensionsRequest): Promise<Dimensions>
- getUserActivity(request: UserActivityRequest): Promise<UserActivity>
```

#### 4. Real-time Service
```typescript
// backend/src/integrations/google-analytics/services/ga4-realtime.service.ts (~600 LOC)
- getRealtimeData(connectionId: string): Promise<RealtimeData>
- subscribeToRealtime(connectionId: string, client: Socket): Promise<void>
- unsubscribeFromRealtime(connectionId: string, client: Socket): Promise<void>
```

#### 5. E-commerce Service
```typescript
// backend/src/integrations/google-analytics/services/ga4-ecommerce.service.ts (~400 LOC)
- getEcommerceMetrics(connectionId: string): Promise<EcommerceMetrics>
- getProductPerformance(request: ProductRequest): Promise<ProductPerformance[]>
- getTransactions(request: TransactionRequest): Promise<Transaction[]>
```

#### 6. Funnel Service
```typescript
// backend/src/integrations/google-analytics/services/ga4-funnel.service.ts (~500 LOC)
- createFunnel(dto: CreateFunnelDto): Promise<Funnel>
- analyzeFunnel(funnelId: string): Promise<FunnelAnalysis>
- getDropoffReasons(funnelId: string, step: number): Promise<DropoffReasons>
```

#### 7. WebSocket Gateway
```typescript
// backend/src/integrations/google-analytics/gateways/ga4-websocket.gateway.ts (~400 LOC)
@WebSocketGateway()
- handleConnection(client: Socket)
- handleDisconnect(client: Socket)
- subscribeToRealtimeMetrics(client: Socket, connectionId: string)
- broadcastRealtimeData(connectionId: string, data: RealtimeData)
```

#### 8. Controllers
```typescript
// backend/src/integrations/google-analytics/controllers/*.ts (~500 LOC)
```

#### 9. DTOs & Entities
```typescript
// backend/src/integrations/google-analytics/dto/*.ts (~600 LOC)
```

### API Endpoints att implementera:

```
POST   /api/v1/ga4/oauth/authorize
POST   /api/v1/ga4/oauth/callback
GET    /api/v1/ga4/connections
GET    /api/v1/ga4/connections/:id
POST   /api/v1/ga4/connections
PATCH  /api/v1/ga4/connections/:id
DELETE /api/v1/ga4/connections/:id
POST   /api/v1/ga4/connections/:id/test
POST   /api/v1/ga4/connections/:id/sync-properties
GET    /api/v1/ga4/connections/:id/properties
POST   /api/v1/ga4/connections/:id/run-report
GET    /api/v1/ga4/connections/:id/metrics
GET    /api/v1/ga4/connections/:id/realtime
WS     /ws/ga4/realtime/:connectionId
POST   /api/v1/ga4/connections/:id/user-journeys
POST   /api/v1/ga4/connections/:id/cohort-analysis
GET    /api/v1/ga4/connections/:id/ecommerce
POST   /api/v1/ga4/funnels
GET    /api/v1/ga4/funnels/:id/analysis
```

### Testning:
- [ ] Unit tests (~600 LOC)
- [ ] WebSocket tests (~300 LOC)
- [ ] E2E tests (~500 LOC)

---

## 📋 Fas 3: Billing & Subscription Systems (PR #4)

### Mål: Komplett fakturering och prenumerationshantering
**Tidsåtgång**: 30-40 timmar
**LOC**: 3,000-4,000

### Filer att skapa:

#### 1. Invoice Service
```typescript
// backend/src/business-logic/billing/services/invoice.service.ts (~600 LOC)
- createInvoice(subscriptionId: string): Promise<Invoice>
- getInvoices(tenantId: string, filters: InvoiceFilters): Promise<Invoice[]>
- getInvoice(invoiceId: string): Promise<Invoice>
- markInvoicePaid(invoiceId: string): Promise<Invoice>
- sendInvoiceReminder(invoiceId: string): Promise<void>
- downloadInvoice(invoiceId: string): Promise<Buffer>
```

#### 2. Payment Processing
```typescript
// backend/src/business-logic/billing/services/payment-processing.service.ts (~500 LOC)
- processPayment(paymentMethodId: string, amount: number): Promise<Payment>
- refundPayment(paymentId: string, amount?: number): Promise<Refund>
- getPaymentHistory(tenantId: string): Promise<Payment[]>
- updatePaymentMethod(tenantId: string, paymentMethodId: string): Promise<void>
```

#### 3. Subscription Lifecycle
```typescript
// backend/src/business-logic/subscription/services/subscription-lifecycle.service.ts (~700 LOC)
- upgradeSubscription(tenantId: string, newTier: SubscriptionTier): Promise<Subscription>
- downgradeSubscription(tenantId: string, newTier: SubscriptionTier): Promise<Subscription>
- pauseSubscription(subscriptionId: string): Promise<Subscription>
- resumeSubscription(subscriptionId: string): Promise<Subscription>
- cancelSubscription(subscriptionId: string, reason?: string): Promise<Subscription>
- calculateProration(subscriptionId: string, newTier: SubscriptionTier): Promise<ProrationDetails>
```

#### 4. Usage Tracking Enhanced
```typescript
// backend/src/business-logic/subscription/services/usage-tracking-enhanced.service.ts (~500 LOC)
- trackUsage(tenantId: string, feature: string, amount: number): Promise<void>
- getUsageByFeature(tenantId: string, feature: string): Promise<UsageStats>
- getUsageReport(tenantId: string, period: Period): Promise<UsageReport>
- checkQuotaExceeded(tenantId: string, feature: string): Promise<boolean>
- predictUsage(tenantId: string): Promise<UsagePrediction>
```

#### 5. Cost Analytics
```typescript
// backend/src/business-logic/billing/services/cost-analytics.service.ts (~400 LOC)
- getCostBreakdown(tenantId: string, period: Period): Promise<CostBreakdown>
- getCostTrends(tenantId: string): Promise<CostTrends>
- getCostForecast(tenantId: string): Promise<CostForecast>
- compareCosts(tenantId: string, periods: Period[]): Promise<CostComparison>
```

### API Endpoints:

```
GET    /api/v1/billing/invoices
GET    /api/v1/billing/invoices/:id
POST   /api/v1/billing/invoices/:id/pay
POST   /api/v1/billing/invoices/:id/remind
GET    /api/v1/billing/invoices/:id/download
GET    /api/v1/billing/payments
POST   /api/v1/billing/payments
POST   /api/v1/billing/payments/:id/refund
POST   /api/v1/billing/payment-methods
DELETE /api/v1/billing/payment-methods/:id
GET    /api/v1/billing/cost-breakdown
GET    /api/v1/billing/cost-trends
GET    /api/v1/billing/cost-forecast

POST   /api/v1/subscriptions/:id/upgrade
POST   /api/v1/subscriptions/:id/downgrade
POST   /api/v1/subscriptions/:id/pause
POST   /api/v1/subscriptions/:id/resume
POST   /api/v1/subscriptions/:id/cancel
POST   /api/v1/subscriptions/:id/calculate-proration
GET    /api/v1/subscriptions/usage/:feature
GET    /api/v1/subscriptions/usage-report
GET    /api/v1/subscriptions/usage-prediction
```

---

## 📋 Fas 4: Admin Dashboard & Advanced Features (PR #5)

### Mål: Komplett admin-funktionalitet
**Tidsåtgång**: 15-20 timmar
**LOC**: 2,000-2,500

### Filer att skapa:

#### 1. Admin User Management
```typescript
// backend/src/admin/services/admin-user-management.service.ts (~600 LOC)
- getUsers(filters: UserFilters): Promise<User[]>
- getUserStats(): Promise<UserStats>
- createUser(dto: CreateUserDto): Promise<User>
- updateUser(userId: string, dto: UpdateUserDto): Promise<User>
- suspendUser(userId: string, reason: string): Promise<User>
- activateUser(userId: string): Promise<User>
- deleteUser(userId: string): Promise<void>
- resetUserPassword(userId: string): Promise<void>
- getUserActivity(userId: string): Promise<Activity[]>
- impersonateUser(userId: string): Promise<ImpersonationToken>
- bulkUserOperations(dto: BulkUserOperationDto): Promise<BulkResult>
```

#### 2. Admin Tenant Management
```typescript
// backend/src/admin/services/admin-tenant-management.service.ts (~500 LOC)
- getTenants(filters: TenantFilters): Promise<Tenant[]>
- getTenantStats(): Promise<TenantStats>
- createTenant(dto: CreateTenantDto): Promise<Tenant>
- updateTenant(tenantId: string, dto: UpdateTenantDto): Promise<Tenant>
- updateTenantPlan(tenantId: string, plan: SubscriptionTier): Promise<Tenant>
- updateTenantLimits(tenantId: string, limits: UsageLimits): Promise<Tenant>
- suspendTenant(tenantId: string, reason: string): Promise<Tenant>
- activateTenant(tenantId: string): Promise<Tenant>
- deleteTenant(tenantId: string): Promise<void>
- getTenantUsage(tenantId: string): Promise<TenantUsage>
```

#### 3. Admin Analytics
```typescript
// backend/src/admin/services/admin-analytics.service.ts (~400 LOC)
- getMetrics(): Promise<AdminMetrics>
- getUserAnalytics(): Promise<UserAnalytics>
- getUsageAnalytics(): Promise<UsageAnalytics>
- getGeographicDistribution(): Promise<GeographicData>
- getCohortAnalysis(): Promise<CohortData>
- getFunnelAnalysis(): Promise<FunnelData>
- exportAnalytics(format: ExportFormat): Promise<Buffer>
```

#### 4. Audit Log Service
```typescript
// backend/src/admin/services/audit-log.service.ts (~300 LOC)
- logAction(action: AuditAction): Promise<AuditLog>
- getAuditLogs(filters: AuditFilters): Promise<AuditLog[]>
- getAuditLogsByUser(userId: string): Promise<AuditLog[]>
- getAuditLogsByTenant(tenantId: string): Promise<AuditLog[]>
```

### API Endpoints:

```
GET    /api/v1/admin/users
GET    /api/v1/admin/users/:id
GET    /api/v1/admin/users/stats
POST   /api/v1/admin/users
PUT    /api/v1/admin/users/:id
POST   /api/v1/admin/users/:id/suspend
POST   /api/v1/admin/users/:id/activate
DELETE /api/v1/admin/users/:id
POST   /api/v1/admin/users/:id/reset-password
GET    /api/v1/admin/users/:id/activity
POST   /api/v1/admin/users/:id/impersonate
POST   /api/v1/admin/users/bulk

GET    /api/v1/admin/tenants/stats
POST   /api/v1/admin/tenants
PUT    /api/v1/admin/tenants/:id
POST   /api/v1/admin/tenants/:id/plan
PUT    /api/v1/admin/tenants/:id/limits
POST   /api/v1/admin/tenants/:id/suspend
POST   /api/v1/admin/tenants/:id/activate
DELETE /api/v1/admin/tenants/:id
GET    /api/v1/admin/tenants/:id/usage

GET    /api/v1/admin/analytics/metrics
GET    /api/v1/admin/analytics/users
GET    /api/v1/admin/analytics/usage
GET    /api/v1/admin/analytics/geographic
GET    /api/v1/admin/analytics/cohorts
GET    /api/v1/admin/analytics/funnel
POST   /api/v1/admin/analytics/export

GET    /api/v1/admin/audit-logs
```

---

## 📋 Fas 5: Webhooks, White-Label & Team Collaboration (PR #6)

### Mål: Komplettera övriga system
**Tidsåtgång**: 30-40 timmar
**LOC**: 4,000-5,500

### Webhooks (~1,000-1,500 LOC)
### White-Label Backend (~1,000-1,500 LOC)
### Team Collaboration Real-time (~1,500-2,000 LOC)

---

## 📊 Sammanfattning: Alternativ B Totalt

### LOC Breakdown:
1. **GSC Integration**: 3,000-3,500 LOC
2. **GA4 Integration**: 4,000-4,500 LOC
3. **Billing & Subscriptions**: 3,000-4,000 LOC
4. **Admin Dashboard**: 2,000-2,500 LOC
5. **Webhooks, White-Label, Team**: 4,000-5,500 LOC
6. **Integration Tests**: 2,500-3,000 LOC

**Total**: ~22,500 LOC (genomsnitt)

### Tidsåtgång:
- **Total**: 150-200 timmar
- **Med 1 utvecklare**: 3-4 veckor
- **Med 2 utvecklare**: 2-3 veckor (parallelisering)

### Efter Alternativ B:
```
Backend: 83,400 + 22,500 = ~105,900 LOC
Frontend: 89,831 LOC
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOTAL: ~195,700 LOC

100% fungerande plattform! 🎉
```

---

## 🚀 Rekommenderad Approach

1. **Merge frontend PR först**
2. **Börja direkt med Fas 1 (GSC)** i ny branch
3. **Parallellisera Fas 2 (GA4)** om möjligt med andra utvecklare
4. **Fortsätt sekventiellt** med Fas 3-6

Varje fas blir sin egen PR för lättare code reviews!
