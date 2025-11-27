# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

This is a **multi-service monorepo** for an enterprise-grade SEO Intelligence Platform with 173k+ LOC across 4 main services. Built with multi-tenant SaaS architecture supporting unlimited tenants with row-level security isolation.

**Platform Status**: 75% production-ready (see `PRODUCTION_READINESS_STATUS.md` for current blockers)

## Architecture Overview

### Service Structure

```
seo-intelligence-platform/
├── backend/          # NestJS API (83k LOC, ~40 modules, TypeScript)
├── frontend/         # Next.js 14 App Router (90k LOC, React 18)
├── crawler/          # Distributed crawler (Go 1.21, 3 services)
├── ml-service/       # ML/AI service (Python, TensorFlow)
└── infrastructure/   # Docker, K8s, monitoring
```

### Multi-Tenant Architecture

**Critical Pattern**: All database queries MUST respect tenant isolation via Row Level Security (RLS).

- **Tenant Context**: Set via `TenantContextMiddleware` (backend/src/common/middleware/tenant-context.middleware.ts)
- **PostgreSQL RLS**: Enabled on all tenant-scoped tables with policy: `tenant_id = current_setting('app.current_tenant')::uuid`
- **Entities**: Use `@Entity()` with proper tenant relationships (see backend/src/database/entities/)
- **TypeORM Sync**: Enabled via `DATABASE_SYNC=true` in development - TypeORM creates tables from entities

**User-Tenant Relationship**: Users can belong to multiple tenants with different roles via `user_tenants` junction table.

### Event-Driven Communication

Services communicate via:
- **Kafka** (crawl jobs, results, ML processing): crawler → backend, backend → ml-service
- **WebSocket** (real-time UI updates): backend ↔ frontend via Socket.io
- **REST + GraphQL** (client-server): frontend → backend

**Kafka Topics**: `crawl-jobs`, `crawl-results`, `page-content`, `ml-jobs` (auto-created)

### Data Flow Example

```
1. Frontend creates crawl job → Backend API
2. Backend publishes to Kafka → crawl-jobs topic
3. Crawler consumes job → crawls URLs → publishes results
4. Backend processes results → saves to PostgreSQL + MongoDB
5. Backend emits WebSocket event → Frontend updates in real-time
```

## Development Workflows

### Local Development Setup

```bash
# Quick start (requires Docker)
./scripts/start-local.sh              # Start all services
./scripts/start-local.sh --with-tools # Include Adminer, Kafka UI, etc.

# Services will be available at:
# Frontend:  http://localhost:3001
# Backend:   http://localhost:3000
# API Docs:  http://localhost:3000/api/docs (Swagger)
# GraphQL:   http://localhost:3000/graphql
```

**Without Docker**: See `LOCAL_DEVELOPMENT_GUIDE.md` for manual service startup.

### Backend Development
## Project Overview

SEO Intelligence Platform is an enterprise-grade, multi-tenant SaaS application for SEO analysis and content optimization. The platform consists of:

- **Backend**: NestJS 10.3 with 45+ modules (83,400+ LOC)
- **Frontend**: Next.js 14.2 with App Router (89,831+ LOC)
- **Database**: PostgreSQL 16 with multi-tenant Row-Level Security
- **Cache**: Redis 7 with Bull Queue
- **External Services**: BACOWR (AI content generation), SEI-X (semantic analysis)

**Platform Size**: 173,231+ LOC | **Status**: Production Ready

## Development Commands

### Backend (NestJS)

```bash
cd backend

# Development
npm run start:dev          # Hot-reload server on :3000

# Database operations
npm run migration:generate # Create migration from entity changes
npm run migration:run      # Apply pending migrations
npm run seed              # Seed database with test data
npm run seed:refresh      # Reset + reseed database

# Testing
npm run test              # All unit tests
npm run test:watch        # Watch mode
npm run test:e2e          # E2E tests
npm run test:integration  # Integration tests only
npm run test:security     # Security tests
npm run test:ci           # Full CI test suite

# Code quality
npm run lint              # ESLint with auto-fix
npm run format            # Prettier formatting
```

**Backend Module Structure**: Each feature is a NestJS module in `backend/src/modules/[feature]/`:
- `[feature].module.ts` - Module definition
- `[feature].controller.ts` - REST endpoints
- `[feature].service.ts` - Business logic
- `[feature].entity.ts` - Database entity (if applicable)
- `dto/` - Request/response DTOs with class-validator decorators

**New Module Checklist**:
1. Create module in `src/modules/[name]/`
2. Import in `app.module.ts`
3. Add entity to `src/database/entities/` if needed
4. Add to GraphQL schema if exposing via GraphQL
5. Add tests in `test/[unit|integration]/`

### Frontend Development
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
npm run dev               # Dev server on :3001 with hot-reload

# Building
npm run build             # Production build (creates .next/standalone)
npm run start             # Start production server

# Code quality
npm run type-check        # TypeScript validation (strict mode)
npm run lint              # Next.js ESLint
npm run lint:fix          # Auto-fix linting issues
npm run format            # Prettier formatting

# Testing
npm run test              # Jest unit tests
npm run test:watch        # Jest watch mode
npm run test:e2e          # Playwright E2E tests
npm run test:e2e:ui       # Playwright UI mode
npm run test:e2e:debug    # Playwright debug mode
```

**Frontend Architecture** (Next.js 14 App Router):
- `app/` - Pages using file-system routing (11 main pages)
- `app/api/` - API routes (e.g., `/api/health`)
- `components/` - 30+ shadcn/ui components + custom components
- `lib/api/` - API client (Axios + React Query hooks)
- `lib/stores/` - Zustand stores (8 stores: auth, project, keyword, ui, etc.)
- `hooks/` - Custom React hooks
- `types/` - TypeScript type definitions

**State Management Pattern**:
- **Server State**: React Query (tanstack/react-query) - caching, refetching, optimistic updates
- **Client State**: Zustand - auth, UI state, user preferences
- **Real-time**: WebSocket hooks in `hooks/useWebSocket.ts`

**Important**: Next.js config has `ignoreBuildErrors: true` and `ignoreDuringBuilds: true` - these should be removed before production (P1 issue).

### Crawler Development

```bash
cd crawler

# Development
make run-crawler          # Start crawler service
make run-scheduler        # Start scheduler service
make run-renderer         # Start renderer service (Puppeteer)

# Testing
make test                 # Run Go tests
make test-coverage        # With coverage report

# Building
make build               # Build all binaries
make docker-build        # Build Docker images
```

**Crawler Services**:
1. **Crawler** (cmd/crawler/main.go): Consumes Kafka crawl jobs, crawls URLs, handles robots.txt + rate limiting
2. **Scheduler** (cmd/scheduler/main.go): Periodic job scheduling, recrawl management
3. **Renderer** (renderer/): Puppeteer-based JavaScript rendering service

**Important Files**:
- `internal/crawler/rate_limiter.go` - Per-domain rate limiting with cleanup
- `internal/crawler/robots.go` - robots.txt parsing with Crawl-delay support
- `internal/crawler/bloom_filter.go` - Duplicate URL detection
- `cmd/crawler/main.go` - Kafka consumer with 3-retry exponential backoff

**Recent Fixes** (commit 3e5159d):
- Rate limiter memory leak fixed with lastUsed tracking
- robots.txt Crawl-delay now properly parsed
- Error handling improved for status updates
- Kafka failures now retry 3x with backoff (1s, 2s, 4s)

## Critical Patterns & Conventions

### Authentication Flow

```
1. User logs in → POST /api/v1/auth/login
2. Backend validates credentials → User.validatePassword()
3. Backend generates JWT access + refresh tokens
4. Frontend stores tokens in localStorage (authStore)
5. API requests include: Authorization: Bearer <access_token>
6. Frontend auto-refreshes tokens when expired (axios interceptor)
```

**RBAC**: 4 roles (owner, admin, member, viewer) with 66 granular permissions. Check permissions with `@RequirePermission()` decorator.

### Environment Variables

**Critical**: Code uses these env vars that MUST be in .env.local:
- `PORT=3000` - Backend port (not BACKEND_PORT!)
- `BCRYPT_ROUNDS=10` - Password hashing rounds
- `CORS_ENABLED=true`, `CORS_ORIGINS=...` - CORS config
- `SWAGGER_ENABLED=true`, `SWAGGER_TITLE=...` - API docs config
- `DATABASE_SYNC=true` - TypeORM auto-sync (dev only!)
- `JWT_SECRET`, `JWT_REFRESH_SECRET` - Must be 32+ chars in production

**Loading Priority**: `.env.local` > `.env` (see backend/src/app.module.ts:58)

### Database Migrations

**Development**: TypeORM auto-sync enabled (`DATABASE_SYNC=true`) - entities automatically create/update tables.

**Production**: Disable auto-sync, use migrations:
```bash
npm run migration:generate -- -n DescriptiveName
npm run migration:run
```

**Important**: `backend/migrations/00-init.sql` runs on PostgreSQL first container startup. It only sets up extensions and RLS - TypeORM creates tables.

### Docker & Health Checks

**All services MUST have health check endpoints**:
- Backend: `GET /api/v1/health` (NestJS TerminusModule)
- Frontend: `GET /api/health` (Next.js API route)
- Crawler: `GET :8080/health`
- Renderer: `GET :8081/health`

**Docker Compose**: Use `docker-compose.local.yml` for local dev. Health checks use `condition: service_healthy` to ensure proper startup order.

**Recent Fix** (commit 5f0afba): Removed invalid `target: development` from all services - Dockerfiles don't have multi-stage builds.

### GraphQL API

**Location**: `backend/src/graphql/`
- Schema: `schema.graphql` (Code-first with decorators)
- Resolvers: Auto-generated from `*.resolver.ts` files
- DataLoaders: Prevent N+1 queries (see graphql-api module)
- Subscriptions: Real-time via WebSocket (powered by graphql-ws)

**GraphQL Playground**: http://localhost:3000/graphql (when `ENABLE_GRAPHQL_PLAYGROUND=true`)

## Testing Strategy

### Backend Testing

**Unit Tests**: `backend/test/unit/` - Mock all dependencies, focus on business logic
**Integration Tests**: `backend/test/integration/` - Test with real database (TestContainers)
**E2E Tests**: `backend/test/e2e/` - Full request/response flow
**Security Tests**: `backend/test/security/` - SQL injection, XSS, CSRF, etc.

**Coverage Target**: 60% (current: ~20% - see PRODUCTION_READINESS_STATUS.md)

### Frontend Testing

**Unit/Integration**: Jest + React Testing Library
**E2E**: Playwright (see `frontend/playwright.config.ts`)
- Critical flows: auth, keyword research, competitor analysis, billing

**Accessibility**: All components should meet WCAG 2.1 AA (current compliance: 100%)

### Crawler Testing

Go tests in `crawler/internal/*/` - test coverage target 40%

## Common Issues & Troubleshooting

### "Port 3000 already in use"

Backend and frontend both default to 3000. Frontend uses 3001 in docker-compose. If running manually:
```bash
PORT=3001 npm run dev  # Frontend
```

### "Cannot connect to database"

Check PostgreSQL is running and .env.local has correct credentials:
```bash
docker-compose -f docker-compose.local.yml up -d postgres
# Wait for healthy status
docker-compose -f docker-compose.local.yml ps
```

### "TypeORM entity not syncing"

1. Check `DATABASE_SYNC=true` in .env.local
2. Restart backend: `npm run start:dev`
3. Check logs for sync errors
4. If schema exists, may need manual migration

### "Kafka connection refused"

Kafka requires Zookeeper to start first. Use docker-compose which handles dependencies:
```bash
docker-compose -f docker-compose.local.yml up -d zookeeper kafka
```

### "Frontend build fails with TypeScript errors"

**Known Issue**: `next.config.js` has `ignoreBuildErrors: true`. This hides errors. To find real issues:
```bash
npm run type-check  # See all TypeScript errors
```

Fix before production (P1 blocker).

## Production Deployment

**See**: `DEPLOYMENT_GUIDE.md` for full guide.

**Quick Deploy**:
```bash
# On production server
git clone <repo>
cd seo-intelligence-platform
cp .env.production.example .env.production
nano .env.production  # Update all secrets and domain

./scripts/deploy-production.sh --initial
```

**Pre-Deploy Checklist**:
1. ✅ All Tier 1 & 2 blockers fixed (see PRODUCTION_READINESS_STATUS.md)
2. ✅ Environment variables set in .env.production
3. ✅ Database migrations prepared
4. ✅ SSL certificates configured (Let's Encrypt auto-setup)
5. ⚠️ Remove TypeScript ignoreBuildErrors flags (P1 blocker)
6. ⚠️ Run full test suite: `npm run test:ci`

**Monitoring**: Sentry integration ready (set `SENTRY_DSN` in env)

## Important Documentation Files

- **PRODUCTION_READINESS_STATUS.md** - Current production blockers (75% ready, 18 issues remaining)
- **README.md** - Project overview, tech stack, session logs
- **FRONTEND_ARCHITECTURE.md** - Complete frontend structure (90k LOC)
- **DEPLOYMENT_GUIDE.md** - Production deployment steps
- **LOCAL_DEVELOPMENT_GUIDE.md** - Detailed local setup without Docker
- **CRAWLER_ANALYSIS.md** - Crawler architecture, bugs fixed

## Session Context

This is a **140k LOC target platform** built over multiple sessions with specialized "teams":
- Team Alpha: Backend Core
- Team Beta: Crawler Infrastructure
- Team Gamma: SEO Analysis
- Team Delta: Integrations (GSC, GA4, Ads)
- Team Epsilon: Frontend
- Team Zeta: API Layer (GraphQL, rate limiting)
- Team Eta: Infrastructure
- Team Theta: AI/ML
- Team Iota: Testing
- Team Kappa: Business Logic (billing, white-label)

**Current Commit**: Branch `claude/pr5-validation-ready-01DLXk7J5gBzWzq9bbbzN4vo`

**Recent Session Work**:
- Fixed 10 critical Docker build blockers (commit 5f0afba)
- Fixed 4 critical crawler bugs (commit 3e5159d)
- Generated go.sum, package-lock.json for crawler
- Created production readiness documentation

## Key Commands Reference

```bash
# Start entire platform locally
./scripts/start-local.sh

# Backend
cd backend && npm run start:dev        # Dev server
cd backend && npm run test:ci          # Full test suite
cd backend && npm run migration:run    # Apply migrations

# Frontend
cd frontend && npm run dev             # Dev server
cd frontend && npm run type-check      # Validate TypeScript
cd frontend && npm run test:e2e        # E2E tests

# Crawler
cd crawler && make run-crawler         # Start crawler
cd crawler && make test                # Run tests

# Docker operations
docker-compose -f docker-compose.local.yml up -d              # Start all
docker-compose -f docker-compose.local.yml up -d postgres redis  # Infra only
docker-compose -f docker-compose.local.yml logs -f backend    # View logs
docker-compose -f docker-compose.local.yml ps                 # Check health
```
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
- Python service at `services/bacowr/`
- FastAPI backend with Claude API integration
- Generates SEO-optimized backlink content
- NestJS module: `backend/src/modules/bacowr/`
- **Status**: Integration planned (Phase 2)

**SEI-X** (Semantic Intelligence):
- Python service at `services/sei-x/`
- Multi-language semantic analysis (Swedish, English, Spanish, German)
- Uses spaCy + Transformers
- NestJS module: `backend/src/modules/sei-x/`
- **Status**: Integration planned (Phase 3)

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
