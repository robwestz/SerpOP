# AKUT HANDLINGSPLAN - Kritiska Säkerhets- och Prestandaproblem

**Deadline: Vecka 1 (5 arbetsdagar)**
**Status: 🔴 BRÅDSKANDE**

---

## DAG 1 - SÄKERHETSHOT (Prioritet 1)

### ✅ Task 1.1: SQL Injection Fix
**Tid:** 30 minuter
**Fil:** `backend/src/modules/keywords/dto/keyword-query.dto.ts`

```typescript
// BEFORE (FARLIGT):
@IsString()
sortBy?: string = 'createdAt';

// AFTER (SÄKERT):
@IsEnum(['keyword', 'searchVolume', 'difficulty', 'createdAt', 'currentPosition'])
sortBy?: string = 'createdAt';
```

**Teststrategi:** Försök SQL injection attack efter fix
```bash
curl "http://localhost:3000/api/v1/keywords?sortBy=(SELECT+password+FROM+users)"
# Ska returnera 400 Bad Request
```

---

### ✅ Task 1.2: WebSocket Authorization Bypass Fix
**Tid:** 2 timmar
**Fil:** `backend/src/websocket/realtime.gateway.ts`

```typescript
@SubscribeMessage('subscribe:project')
async handleSubscribeProject(
  @ConnectedSocket() client: Socket,
  @MessageBody() data: { projectId: string },
) {
  const user = client.data.user;

  // ADD THIS CHECK:
  const hasAccess = await this.projectService.userHasAccess(
    user.id,
    user.tenantId,
    data.projectId
  );

  if (!hasAccess) {
    throw new WsException('Unauthorized access to project');
  }

  client.join(`project:${data.projectId}`);
  this.logger.log(`User ${user.id} subscribed to project ${data.projectId}`);
}
```

**Teststrategi:** Test med user från tenant A som försöker prenumerera på projekt från tenant B

---

### ✅ Task 1.3: Admin Guard Role Mismatch Fix
**Tid:** 1 timme
**Filer:**
- `backend/src/modules/auth/strategies/jwt.strategy.ts`
- `backend/src/common/guards/admin.guard.ts`

**Steg 1:** Fix JWT strategy
```typescript
// backend/src/modules/auth/strategies/jwt.strategy.ts:63
return {
  userId: user.id,
  email: user.email,
  tenantId: userTenant.tenantId,
  roles: [userTenant.role], // CHANGED: Array instead of single value
  permissions: userTenant.permissions,
};
```

**Steg 2:** Fix admin guard
```typescript
// backend/src/common/guards/admin.guard.ts:21
const user = request.user;

if (!user || !user.roles || !Array.isArray(user.roles)) {
  throw new ForbiddenException('Invalid user context');
}

if (!user.roles.includes(UserRole.ADMIN) && !user.roles.includes(UserRole.OWNER)) {
  throw new ForbiddenException('Admin access required');
}
```

**Teststrategi:**
```bash
# Test som regular user
curl -H "Authorization: Bearer <regular-token>" http://localhost:3000/api/v1/admin/tenants
# Ska returnera 403 Forbidden

# Test som admin
curl -H "Authorization: Bearer <admin-token>" http://localhost:3000/api/v1/admin/tenants
# Ska returnera 200 OK med tenant lista
```

---

### ✅ Task 1.4: Tenant ID Hijacking Fix
**Tid:** 30 minuter
**Fil:** `backend/src/common/middleware/tenant-context.middleware.ts`

```typescript
// BEFORE (FARLIGT):
const tenantId = tenantIdFromUser || tenantIdFromHeader;

// AFTER (SÄKERT):
const tenantId = tenantIdFromUser; // JWT är alltid sanningskälla

if (!tenantId) {
  throw new UnauthorizedException('Tenant context required');
}

// Ignore X-Tenant-Id header completely for authenticated requests
// Only use it for public/unauthenticated endpoints if needed
```

**Teststrategi:**
```bash
# Försök överskriva tenant med header
curl -H "Authorization: Bearer <tenant-a-token>" \
     -H "X-Tenant-Id: tenant-b-id" \
     http://localhost:3000/api/v1/projects
# Ska bara returnera tenant A:s projekt
```

---

### ✅ Task 1.5: Rate Limiting - Replace Mock Redis
**Tid:** 3 timmar
**Fil:** `backend/src/common/guards/rate-limit.guard.ts`

**Steg 1:** Add Redis dependency
```bash
npm install ioredis
npm install -D @types/ioredis
```

**Steg 2:** Configure Redis in app.module.ts
```typescript
import { RedisModule } from '@nestjs-modules/ioredis';

@Module({
  imports: [
    RedisModule.forRoot({
      config: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT) || 6379,
        password: process.env.REDIS_PASSWORD,
      },
    }),
  ],
})
export class AppModule {}
```

**Steg 3:** Update rate-limit.guard.ts
```typescript
import { InjectRedis } from '@nestjs-modules/ioredis';
import Redis from 'ioredis';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Get rate limit config from decorator or use defaults
    const maxRequests = this.reflector.get<number>('rateLimit', context.getHandler()) || 100;
    const windowMs = 60000; // 1 minute window

    // Create identifier from user ID or IP address
    const identifier = user?.id || request.ip || 'anonymous';
    const key = `rate-limit:${identifier}`;

    const current = await this.redis.incr(key);

    if (current === 1) {
      await this.redis.expire(key, windowMs / 1000);
    }

    if (current > maxRequests) {
      throw new HttpException(
        'Too many requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
```

**Teststrategi:**
```bash
# Skicka 100 requests i rad
for i in {1..100}; do
  curl http://localhost:3000/api/v1/auth/login
done
# Ska börja returnera 429 efter X requests
```

---

## DAG 2-3 - PERFORMANCE KRITISKA FIXES

### ✅ Task 2.1: Fix Sequential Async Loops (24 filer)
**Tid:** 2 dagar
**Prioritet:** Börja med de mest använda endpoints

**Högst prioritet (6h):**
1. `backend/src/modules/rankings/rank-tracker.service.ts` - bulkTrackKeywords
2. `backend/src/modules/keywords/keyword.service.ts` - bulkImport
3. `backend/src/modules/webhooks/webhook-handler.service.ts` - deliveries

**Mönster för fix:**
```typescript
// BEFORE:
for (const item of items) {
  const result = await processItem(item);
  results.push(result);
}

// AFTER:
const results = await Promise.allSettled(
  items.map(item => processItem(item))
);

const successful = results
  .filter((r): r is PromiseFulfilledResult<T> => r.status === 'fulfilled')
  .map(r => r.value);

const failed = results
  .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
  .map((r, i) => ({ item: items[i], error: r.reason.message }));

return { successful, failed };
```

**Filer att fixa:**
- [ ] `backend/src/modules/rankings/rank-tracker.service.ts`
- [ ] `backend/src/modules/keywords/keyword.service.ts`
- [ ] `backend/src/modules/webhooks/webhook-handler.service.ts`
- [ ] `backend/src/modules/admin/admin.service.ts`
- [ ] `backend/src/modules/backlinks/backlink.service.ts`
- [ ] + 19 andra filer (se CODE_REVIEW_REPORT.md)

---

### ✅ Task 2.2: Fix N+1 Query - Admin Service
**Tid:** 4 timmar
**Fil:** `backend/src/modules/admin/admin.service.ts`

```typescript
// BEFORE (N+1 problem):
const enriched = await Promise.all(
  tenants.map(async (tenant) => {
    const userCount = await this.userRepository.count({
      where: { tenantId: tenant.id }
    });
    const revenue = await this.calculateTenantRevenue(tenant.id);
  }),
);

// AFTER (Optimized):
async listTenants(options: ListTenantsOptions) {
  // Extract pagination and query params
  const { page = 1, limit = 20, search, plan, status, sortBy, sortOrder } = options;
  const offset = (page - 1) * limit;

  // Build query
  const qb = this.tenantRepository.createQueryBuilder('tenant');

  if (search) {
    qb.andWhere('(tenant.name ILIKE :search OR tenant.email ILIKE :search)', {
      search: `%${search}%`,
    });
  }
  if (plan) qb.andWhere('tenant.plan = :plan', { plan });
  if (status) qb.andWhere('tenant.status = :status', { status });

  qb.skip(offset).take(limit);

  const [tenants, total] = await qb.getManyAndCount();
  const tenantIds = tenants.map(t => t.id);

  // Single aggregation query for user counts
  const userCounts = await this.userRepository
    .createQueryBuilder('user')
    .select('user.tenantId', 'tenantId')
    .addSelect('COUNT(*)', 'count')
    .where('user.tenantId IN (:...tenantIds)', { tenantIds })
    .groupBy('user.tenantId')
    .getRawMany();

  // Single aggregation query for project counts
  const projectCounts = await this.projectRepository
    .createQueryBuilder('project')
    .select('project.tenantId', 'tenantId')
    .addSelect('COUNT(*)', 'count')
    .where('project.tenantId IN (:...tenantIds)', { tenantIds })
    .andWhere('project.deletedAt IS NULL')
    .groupBy('project.tenantId')
    .getRawMany();

  // Single aggregation query for revenue
  const revenues = await this.invoiceRepository
    .createQueryBuilder('invoice')
    .select('invoice.tenantId', 'tenantId')
    .addSelect('SUM(invoice.amountPaid)', 'total')
    .where('invoice.tenantId IN (:...tenantIds)', { tenantIds })
    .andWhere('invoice.status = :status', { status: 'paid' })
    .groupBy('invoice.tenantId')
    .getRawMany();

  // Map results
  const userCountMap = new Map(userCounts.map(r => [r.tenantId, parseInt(r.count)]));
  const projectCountMap = new Map(projectCounts.map(r => [r.tenantId, parseInt(r.count)]));
  const revenueMap = new Map(revenues.map(r => [r.tenantId, parseFloat(r.total) || 0]));

  const enriched = tenants.map(tenant => ({
    ...tenant,
    userCount: userCountMap.get(tenant.id) || 0,
    projectCount: projectCountMap.get(tenant.id) || 0,
    totalRevenue: revenueMap.get(tenant.id) || 0,
  }));

  return {
    tenants: enriched,
    total,
    page,
    limit,
  };
}
```

**Före/Efter:**
- **Före:** 100 tenants = 300+ queries
- **Efter:** 100 tenants = 4 queries
- **Speedup:** ~75x snabbare

---

## DAG 4-5 - TRANSACTION SUPPORT

### ✅ Task 3.1: Add Transactions - Auth Service
**Tid:** 6 timmar
**Fil:** `backend/src/modules/auth/auth.service.ts`

```typescript
// Inject DataSource
constructor(
  private dataSource: DataSource,
  // ... other dependencies
) {}

async register(registerDto: RegisterDto) {
  return await this.dataSource.transaction(async (manager) => {
    // Generate slug
    const tenantSlug = this.generateSlug(registerDto.tenantName);

    // Create tenant
    const tenant = manager.create(Tenant, {
      name: registerDto.tenantName,
      slug: tenantSlug,
      active: true,
    });
    await manager.save(tenant);

    // Create user
    const user = manager.create(User, {
      email: registerDto.email,
      password: await this.hashPassword(registerDto.password),
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      active: true,
      emailVerified: false,
    });
    await manager.save(user);

    // Create user-tenant relationship
    const userTenant = manager.create(UserTenant, {
      userId: user.id,
      tenantId: tenant.id,
      role: UserRole.OWNER,
      active: true,
      joinedAt: new Date(),
    });
    await manager.save(userTenant);

    // Generate tokens (outside transaction, doesn't need rollback)
    const tokens = await this.generateTokens(user, tenant.id, UserRole.OWNER);

    this.logger.log(`User registered successfully: ${user.id} in tenant ${tenant.id}`);

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      },
      ...tokens,
    };
  });
}
```

---

### ✅ Task 3.2: Add Transactions - Project Service
**Tid:** 4 timmar
**Fil:** `backend/src/modules/project/project.service.ts`

**Metoder att uppdatera:**
- `create()` - project + initial settings
- `remove()` - soft delete project + cascade to related data
- `bulkDelete()` - multiple projects

---

### ✅ Task 3.3: Add Transactions - Billing Service
**Tid:** 6 timmar
**Fil:** `backend/src/modules/billing/billing.service.ts`

**Kritiska metoder:**
- `createInvoice()` - invoice + invoice items
- `processPayment()` - payment + subscription update + invoice update
- `processRefund()` - refund + invoice reversal + credit note

---

## FRONTEND - KRITISKA FIXES

### ✅ Task 4.1: Add Error Boundaries
**Tid:** 3 timmar
**Filer:**
- Skapa `frontend/src/components/ErrorBoundary.tsx`
- Uppdatera `frontend/app/layout.tsx`

Se CODE_REVIEW_REPORT.md för full implementation.

---

### ✅ Task 4.2: Fix Critical 'any' Types
**Tid:** 8 timmar (första batch)
**Prioriterade filer:**
1. `frontend/lib/api/client.ts` (2h)
2. `frontend/src/stores/uiStore.ts` (1h)
3. `frontend/src/stores/projectStore.ts` (1h)
4. `frontend/src/stores/keywordStore.ts` (1h)
5. `frontend/src/services/websocket/WebSocketService.ts` (2h)
6. `frontend/src/hooks/useQueries.ts` (1h)

---

## CHECKLIST - Vecka 1

### Dag 1 - Säkerhet
- [ ] SQL injection fix (30 min)
- [ ] WebSocket authorization (2h)
- [ ] Admin guard fix (1h)
- [ ] Tenant hijacking fix (30 min)
- [ ] Rate limiting setup (3h)

**Total: ~7 timmar**

### Dag 2-3 - Performance
- [ ] Fix 6 högprioriterade sequential loops (12h)
- [ ] Fix N+1 query (4h)

**Total: ~16 timmar**

### Dag 4-5 - Transactions & Frontend
- [ ] Auth service transactions (6h)
- [ ] Project service transactions (4h)
- [ ] Billing service transactions (6h)
- [ ] Error boundaries (3h)
- [ ] Fix critical 'any' types (8h)

**Total: ~27 timmar**

---

## SUCCESS METRICS

Efter vecka 1 ska följande vara sant:

### Säkerhet
- [ ] Inga SQL injection vulnerabilities
- [ ] WebSocket authorization enforced
- [ ] Admin endpoints korrekt skyddade
- [ ] Tenant isolation garanterad
- [ ] Rate limiting aktivt

### Performance
- [ ] Bulk operations 10-100x snabbare
- [ ] Admin tenant list <500ms (istället för >5s)
- [ ] Inga N+1 queries i kritiska endpoints

### Stability
- [ ] Transactions förhindrar data corruption
- [ ] Frontend error boundaries fångar crashes
- [ ] Type safety förbättrad i högtrafikkomponenter

---

## DEPLOYMENT PLAN

**Pre-deployment checklist:**
1. [ ] Alla tester gröna
2. [ ] Manual security testing genomfört
3. [ ] Performance testing med K6
4. [ ] Database migrations testade
5. [ ] Rollback plan redo

**Deployment order:**
1. Database migrations (om några)
2. Backend deployment
3. Frontend deployment
4. Smoke tests
5. Monitor logs och metrics

**Rollback triggers:**
- Error rate >1%
- Response time >2s p95
- Säkerhetsbrist upptäckt
- Data corruption

---

## NOTES

- Kör alla ändringar på branch: `claude/commit-orchestration-011CV5SivQgwVwqq31DT9C7h`
- Committa ofta med descriptive messages
- Testa efter varje fix
- Document any blockers immediately

---

**Skapad:** 2025-11-13
**Owner:** Development Team
**Review:** Daily standup + end of week retrospective
