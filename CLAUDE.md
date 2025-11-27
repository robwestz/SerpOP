# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SEO Intelligence Platform is an enterprise-grade, multi-tenant SaaS application for SEO analysis and content optimization. The platform consists of:

- **Backend**: NestJS 10.3 with 45+ modules (83,400+ LOC)
- **Frontend**: Next.js 14.2 with App Router (89,831+ LOC)
- **Database**: PostgreSQL 16 with multi-tenant Row-Level Security
- **Cache**: Redis 7 with Bull Queue
- **External Services**: BACOWR (AI content generation), SEI-X (semantic analysis)

**Platform Size**: 173,231+ LOC | **Status**: Production Ready

---

## ⚠️ CRITICAL: Production-Ready Standards

**Before implementing any feature, READ**: `DEVELOPMENT_STANDARDS.md`

**Core Principle**: "Everything we build must be at least as good as the market leader for that specific feature."

**Quality Requirements** (Non-Negotiable):
- ✅ Match or exceed competitors (SEMrush, Ahrefs, Screaming Frog)
- ✅ Test coverage >25% (unit + integration + E2E)
- ✅ Performance <500ms API response time (p95)
- ✅ No placeholders, no TODOs in production code
- ✅ TypeScript strict mode, no `any` types

**Available Production Projects** (can be developed in parallel):
1. **Keyword Research** - Match SEMrush Keyword Magic Tool (2-3 weeks)
2. **Backlink Analysis** - Match Ahrefs Site Explorer (2-3 weeks)
3. **Site Audit** - Match Screaming Frog + Sitebulb (2-3 weeks)
4. **Rank Tracking** - Match SEMrush Position Tracking (2 weeks)

See `docs/parallel-projects/` for detailed implementation plans.

---

## Development Commands

### Backend (NestJS)

```bash
cd backend

# Development
npm run start:dev          # Start with hot-reload
npm run start:debug        # Start with debugging

# Building
npm run build              # Production build
npm run start:prod         # Run production build

# Linting & Formatting
npm run lint               # Lint with auto-fix
npm run format             # Format with Prettier

# Testing
npm run test               # Unit tests
npm run test:watch         # Unit tests in watch mode
npm run test path/to/file.spec.ts  # Run single test file
npm run test:integration   # Integration tests
npm run test:e2e          # End-to-end tests
npm run test:security     # Security tests
npm run test:cov          # Coverage report

# Database
npm run migration:generate -- -n MigrationName   # Generate migration
npm run migration:run                            # Run pending migrations
npm run migration:revert                         # Revert last migration
npm run seed                                     # Seed database
npm run seed:clear                               # Clear seed data
npm run seed:refresh                             # Revert, migrate, and seed
```

### Frontend (Next.js)

```bash
cd frontend

# Development
npm run dev                # Start dev server (port 3001)
npm run build              # Production build
npm run start              # Start production server

# Linting & Formatting
npm run lint               # Lint with auto-fix
npm run type-check         # TypeScript type checking
npm run format             # Format with Prettier

# Testing
npm run test               # Component tests
npm run test:watch         # Tests in watch mode
npm run test path/to/test.test.tsx  # Run single test file
npm run test:coverage      # Coverage report
npm run test:e2e          # Playwright E2E tests
npm run test:e2e:ui       # Playwright UI mode
npm run test:e2e:debug    # Playwright debug mode
npm run test:e2e tests/specific-test.spec.ts  # Run single E2E test

# Analysis
npm run analyze            # Bundle size analysis
```

### Docker & Infrastructure

```bash
# Local Development (Docker Compose)
./setup-local.sh           # One-command setup
docker-compose -f docker-compose.local.yml up -d
docker-compose -f docker-compose.local.yml down

# Verify Platform
./verify-platform.sh       # Check all services

# Individual Services
docker exec seo-dev-backend npm run start:dev
docker exec seo-dev-frontend npm run dev
docker exec seo-dev-backend npm run seed
```

## Architecture Overview

### Multi-Tenant System

The platform uses **Row-Level Security (RLS)** for tenant isolation:

- Every request requires `X-Tenant-Id` header (except public routes)
- Tenant context is injected via `TenantContextMiddleware`
- Use `@CurrentTenant()` decorator to access tenant in controllers
- Entities extend base classes that include tenant relationships
- Database schema per tenant (optional: `databaseSchema` field in Tenant entity)

**Key Files**:
- `backend/src/common/middleware/tenant-context.middleware.ts`
- `backend/src/common/decorators/current-tenant.decorator.ts`
- `backend/src/modules/tenant/tenant.module.ts`
- `backend/src/database/entities/tenant.entity.ts`

### Backend Module Structure

All backend modules follow a consistent pattern:

```
backend/src/modules/{module-name}/
├── {module-name}.module.ts      # NestJS module definition
├── {module-name}.service.ts     # Business logic
├── {module-name}.controller.ts  # REST endpoints
├── entities/
│   └── {entity}.entity.ts       # TypeORM entities
├── dto/
│   ├── create-{entity}.dto.ts   # Request DTOs
│   └── update-{entity}.dto.ts
└── tests/
    └── {module-name}.service.spec.ts
```

**45 Backend Modules** including:
- Core: auth, user, tenant, project
- SEO Analysis: keywords, rankings, backlinks, competitors, content-analysis
- Integrations: integrations (GSC, GA4, Ads), api-integrations
- AI Services: bacowr, sei-x
- Business: subscription, billing, usage, white-label
- Infrastructure: sync, transform, caching, rate-limiting, webhooks
- Developer: graphql-api, api-gateway, api-versioning

### Frontend Architecture

Next.js 14 with **App Router**:

```
frontend/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Auth layout group (login, register, forgot-password)
│   ├── (dashboard)/       # Dashboard layout group (dashboard, projects)
│   ├── api/               # API routes
│   ├── error.tsx          # Global error boundary
│   ├── not-found.tsx      # 404 page
│   └── loading.tsx        # Loading state
├── src/
│   ├── components/        # React components
│   │   ├── ui/           # shadcn/ui components
│   │   └── features/     # Feature-specific components
│   ├── lib/               # Utilities
│   │   ├── api/          # API client methods
│   │   ├── api-client.ts # Axios instance
│   │   └── queryClient.ts # React Query config
│   ├── hooks/             # Custom React hooks
│   ├── stores/            # Zustand state stores
│   └── services/          # Business logic services
├── components/            # Additional components (legacy structure)
└── features/              # Feature modules (legacy structure)
```

**Key Patterns**:
- Use React Query (`@tanstack/react-query`) for server state
- Use Zustand for client state
- API calls go through `src/lib/api-client.ts` (auto-adds auth headers)
- Components use shadcn/ui + Radix UI primitives
- D3.js for custom visualizations (11 chart types)

### Authentication & Authorization

**Backend**:
- JWT-based authentication with refresh tokens
- Passport.js strategies (local, JWT, OAuth)
- Role-Based Access Control (RBAC) with 4 roles, 66 permissions
- Use `@Public()` decorator for public endpoints
- Use `@Roles('admin', 'user')` decorator for protected routes
- Use `@CurrentUser()` decorator to access authenticated user

**Frontend**:
- Auth state managed via React Query + localStorage
- Protected routes checked in middleware
- Automatic token refresh on 401 responses

**Key Files**:
- `backend/src/modules/auth/` - Authentication module
- `backend/src/common/guards/roles.guard.ts`
- `backend/src/common/decorators/current-user.decorator.ts`
- `frontend/src/lib/api-client.ts` - Auto token handling (Axios instance with interceptors)

### Database Patterns

**TypeORM Entities**:
- Base columns: `id` (UUID), `createdAt`, `updatedAt`, `deletedAt`
- Soft deletes enabled globally
- Use decorators: `@Entity()`, `@Column()`, `@ManyToOne()`, etc.
- Relationships use eager/lazy loading appropriately
- JSONB columns for flexible metadata storage

**Migrations**:
- Generated from entity changes: `npm run migration:generate -- -n Name`
- Manual migration creation in `backend/src/database/migrations/`
- Always run migrations before deployment
- Data source config: `backend/src/database/data-source.ts`

**Seeding**:
- Seed scripts in `backend/src/database/seeds/`
- Run via `npm run seed`
- Creates test accounts:
  - Admin: `admin@example.com` / `Admin123!`
  - User: `user@example.com` / `User123!`
  - Demo: `demo@example.com` / `Demo123!`

### External Services Integration

**BACOWR** (AI Content Generation):
- Python service at `services/bacowr/` (integrated via git subtree)
- FastAPI backend with Claude API integration
- Generates SEO-optimized backlink content
- NestJS module: `backend/src/modules/bacowr/`
- Docker service: `bacowr` (port 8002 → 8000)
- Environment: `BACOWR_SERVICE_URL=http://bacowr:8000`
- **Status**: ✅ Fully integrated in docker-compose

**SEI-X** (Semantic Intelligence):
- Python service at `services/sei-x/` (integrated via git subtree)
- Multi-language semantic analysis (Swedish, English, Spanish, German)
- Uses spaCy + Transformers for keyword extraction and clustering
- NestJS module: `backend/src/modules/sei-x/`
- Docker service: `sei-x` (port 8001 → 8000)
- Environment: `SEI_X_API_URL=http://sei-x:8000`
- **Status**: ✅ Fully integrated in docker-compose

**Neo4j** (Graph Database for Semantic Relationships):
- Graph database for keyword relationships and clustering
- NestJS service: `backend/src/modules/sei-x/neo4j.service.ts`
- Docker service: `neo4j` (ports 7474 HTTP, 7687 Bolt)
- Environment: `NEO4J_URI=bolt://neo4j:7687`
- **Status**: ✅ Fully integrated in docker-compose

**Starting AI Services**:
```bash
# Start all services including SEI-X, BACOWR, and Neo4j
docker compose -f docker-compose.local.yml up -d

# Start only AI services
docker compose -f docker-compose.local.yml up -d sei-x bacowr neo4j

# Check service health
curl http://localhost:8001/health  # SEI-X
curl http://localhost:8002/health  # BACOWR
curl http://localhost:7474         # Neo4j browser

# View logs
docker logs -f seo-seix-local
docker logs -f seo-bacowr-local
docker logs -f seo-neo4j-local
```

**Managing Subtrees**:
```bash
# Update from upstream repos
./scripts/manage-subtrees.sh pull all       # Update both services
./scripts/manage-subtrees.sh pull bacowr    # Update only BACOWR

# Push changes back to upstream
./scripts/manage-subtrees.sh push bacowr    # Push BACOWR changes
./scripts/manage-subtrees.sh push sei-x     # Push SEI-X changes
```

**Google Integrations**:
- Search Console (GSC): OAuth flow, performance data, index status
- Analytics 4 (GA4): User journeys, conversion funnels
- Google Ads: PPC vs Organic comparison
- Module: `backend/src/modules/integrations/`

**Third-Party SEO Tools**:
- Ahrefs, SEMrush, Moz connectors
- Unified interface with failover
- Module: `backend/src/modules/api-integrations/`

### Common Development Patterns

**Adding a New Backend Feature**:

1. Generate module: `nest g module modules/feature-name`
2. Generate service: `nest g service modules/feature-name`
3. Generate controller: `nest g controller modules/feature-name`
4. Create entity in `modules/feature-name/entities/`
5. Create DTOs in `modules/feature-name/dto/`
6. Add to `app.module.ts` imports
7. Add tenant relationship if needed
8. Generate migration: `npm run migration:generate -- -n AddFeature`
9. Run migration: `npm run migration:run`

**Adding a New Frontend Page**:

1. Create page in `frontend/app/(dashboard)/feature/page.tsx`
2. Create API methods in `frontend/src/lib/api/feature.api.ts`
3. Create components in `frontend/src/components/features/feature/`
4. Use React Query hooks for data fetching
5. Add to navigation if needed

**Error Handling**:
- Backend: Use `HttpExceptionFilter` (auto-applied globally)
- Frontend: Use error boundaries (see `frontend/app/error.tsx`)
- GraphQL: Errors transformed via interceptor
- All responses follow consistent format via `TransformInterceptor`

**Validation**:
- Backend: Use `class-validator` decorators in DTOs
- Frontend: Use Zod schemas + React Hook Form
- Global validation pipe enabled in `main.ts`

### Configuration & Environment

**Backend** (`.env`):
```bash
# Core
NODE_ENV=development
PORT=3000
API_PREFIX=api/v1

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=seo_platform
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=1h

# Multi-tenant
TENANT_HEADER_NAME=X-Tenant-Id

# Integrations
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
STRIPE_SECRET_KEY=sk_test_...
```

**Frontend** (`.env.local`):
```bash
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_WS_URL=ws://localhost:3000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Testing Strategy

**Backend Testing**:
- Unit tests: Mock dependencies, test services in isolation
- Integration tests: Test API endpoints with test database
- E2E tests: Full request-response cycle
- Security tests: Auth, authorization, input validation
- Target: 15-25% coverage minimum (currently <1%)

**Frontend Testing**:
- Component tests: Testing Library + Jest
- E2E tests: Playwright
- Visual regression: Playwright screenshots
- Target: 20-30% coverage

**Test Database**:
- Separate database for testing
- Docker Compose test config: `backend/test/docker-compose.test.yml`
- Automatically seeded with test data

### Important Conventions

**Code Style**:
- TypeScript strict mode enabled
- ESLint + Prettier configured
- Run `npm run lint` before committing
- Use explicit types, avoid `any`

**Naming Conventions**:
- Files: `kebab-case.ts`
- Classes: `PascalCase`
- Functions/variables: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- Interfaces: `IPascalCase` (optional, not enforced)

**Git Workflow**:
- Branch naming: `feature/description`, `fix/description`, `claude/session-id`
- Commit messages: Conventional commits format
- PR to `main` requires review (production) or direct push (development branches)

**API Versioning**:
- REST API: `/api/v1/...`
- GraphQL: Single endpoint `/graphql` with schema versioning
- WebSocket: Namespace-based versioning

### Performance Considerations

**Backend**:
- Redis caching enabled for expensive queries
- Bull queue for async jobs (rankings, crawling, exports)
- Database indexes on frequently queried columns
- Pagination required for list endpoints (default: 20 items)
- Rate limiting: 100 req/min per IP (configurable)

**Frontend**:
- React Query caching (staleTime: 5min)
- Code splitting via Next.js dynamic imports
- Image optimization via Next.js Image component
- Bundle size monitored via `npm run analyze`

### Common Issues & Solutions

**Backend won't start**:
- Check database connection (`.env` credentials)
- Ensure all migrations ran: `npm run migration:run`
- Verify Redis is running: `docker ps`
- Check for missing module imports in `app.module.ts`

**Frontend build errors**:
- Clear `.next` folder: `rm -rf .next`
- Type errors: Run `npm run type-check` to see all issues
- Module not found: Check import paths (use absolute imports with `@/`)

**Database migration issues**:
- Failed migration: Manually revert in database then fix code
- Conflicts: Ensure no concurrent migrations being developed
- Schema out of sync: Drop database and re-run all migrations (dev only)

**Multi-tenant issues**:
- Missing `X-Tenant-Id` header: Check middleware order
- Data leaking across tenants: Verify RLS policies
- Tenant context not available: Ensure `TenantContextMiddleware` runs first

### Production Deployment

**Prerequisites**:
- PostgreSQL 16+ (with RLS support)
- Redis 7+
- Node.js 20+
- Docker + Docker Compose (recommended)

**Deployment Steps**:
1. Configure `.env.production` (see `.env.production.example`)
2. Build: `docker-compose -f docker-compose.yml build`
3. Run migrations: `docker exec backend npm run migration:run`
4. Start: `docker-compose -f docker-compose.yml up -d`
5. Verify: `./verify-platform.sh`

**Monitoring**:
- Health check: `GET /api/v1/health`
- Metrics: Winston logs + custom metrics endpoints
- API docs: `/api/docs` (Swagger, disabled in production)
- GraphQL playground: `/graphql` (disabled in production)

### Documentation References

- **🎯 Production Standards**: `DEVELOPMENT_STANDARDS.md` - **READ THIS FIRST** for all new features
- **🚀 Parallel Projects**: `docs/parallel-projects/README.md` - 4 production-ready projects you can start now
- **Local Development**: `docs/current/LOCAL_DEVELOPMENT_GUIDE.md`
- **Deployment**: `docs/current/DEPLOYMENT_GUIDE.md`
- **Testing**: `docs/current/TESTING_GUIDE.md`
- **Implementation Plans**: `docs/implementation-plans/README.md`
- **Master Roadmap**: `docs/current/MASTER_PLAN_TO_PRODUCTION.md`
- **System Inventory**: `docs/current/SYSTEM_INVENTORY_COMPLETE.md`

### Current Development Phase

**Phase 1 Complete** (Nov 23, 2025):
- Platform is navigable and deployable
- All critical backend modules implemented
- Essential frontend pages created

**Next Phases** (See `docs/implementation-plans/README.md`):
- Phase 2: BACOWR AI content generation (HIGH priority)
- Phase 3: SEI-X semantic intelligence (HIGH priority)
- Phase 4-7: QC validation, link planning, CSV import, testing coverage

---

**Questions or Issues?**
- Check `docs/` directory for detailed guides
- Search codebase for similar implementations
- Refer to README.md for business context and feature overview
