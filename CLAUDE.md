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

# Run single test file
npm run test -- auth.service.spec.ts
# Run single test suite
npm run test -- --testNamePattern="AuthService"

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

# Run single test file
npm run test -- components/Button.test.tsx
# Run specific E2E test
npm run test:e2e -- auth.spec.ts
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

### ML Service Development

```bash
cd ml-service

# Development
pip install -r requirements.txt  # Install dependencies (Python 3.9+)
python -m app.main               # Start ML service on :8000

# Testing
pytest app/tests/                # Run all tests
pytest app/tests/test_models.py  # Run specific test file

# Model training (when adding new models)
python -m app.training.train_model --model content_quality
```

**ML Service Architecture**: Python FastAPI service for SEO ML models
- `app/models/` - ML model definitions (TensorFlow/scikit-learn)
- `app/api/` - FastAPI REST endpoints for predictions
- `app/training/` - Model training and evaluation scripts
- `models/` - Serialized model files (.h5, .pkl, .joblib)

**Kafka Integration**: Consumes `ml-jobs` topic, publishes predictions to `ml-results`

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

## Git Workflow

**Branch Naming**: Claude Code sessions use branches with pattern: `claude/<description>-<session-id>`

```bash
# Current development branch
git checkout claude/pr5-validation-ready-01DLXk7J5gBzWzq9bbbzN4vo

# Creating new branch (follows pattern automatically)
git checkout -b claude/feature-name-<session-id>

# Pushing changes (must match session ID)
git push -u origin claude/<branch-name>
```

**Important**: Push will fail with 403 if branch name doesn't start with `claude/` and end with matching session ID.

**Commit Guidelines**:
- Use conventional commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`
- Reference blockers: `fix: Resolve 10 critical production blockers`
- Include context: What was fixed, why, and impact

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

# ML Service
cd ml-service && python -m app.main    # Start ML service

# Docker operations
docker-compose -f docker-compose.local.yml up -d              # Start all
docker-compose -f docker-compose.local.yml up -d postgres redis  # Infra only
docker-compose -f docker-compose.local.yml logs -f backend    # View logs
docker-compose -f docker-compose.local.yml ps                 # Check health
```
