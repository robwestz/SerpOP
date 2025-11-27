# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**SEO Intelligence Platform** - Enterprise-grade AI-powered SEO suite with multi-tenant SaaS architecture.

**Size**: 173,231+ LOC across 5 services
**Status**: Production-ready (Phase 1 complete as of Nov 23, 2025)
**Primary Tech**: TypeScript (NestJS + Next.js), Python (FastAPI), Go

## Architecture

### Microservices Structure

```
┌─────────────────────────────────────────────────────────────┐
│  Frontend (Next.js 14) - Port 3001                          │
│  89,831 LOC | 13 major features | App Router + shadcn/ui   │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST/GraphQL/WebSocket
┌──────────────────────┴──────────────────────────────────────┐
│  Backend (NestJS 10) - Port 3000                            │
│  83,400 LOC | 43 modules | Multi-tenant + RBAC             │
└──────────────────────┬──────────────────────────────────────┘
                       │
    ┌──────────────────┼──────────────────┐
    ↓                  ↓                  ↓
┌─────────┐    ┌──────────────┐    ┌──────────────┐
│ BACOWR  │    │    SEI-X     │    │ ML-Service   │
│ Port    │    │    Port      │    │ Port 8003    │
│ 8001    │    │    8002      │    │              │
│         │    │              │    │              │
│ AI      │    │ Semantic     │    │ ML Models    │
│ Content │    │ Intelligence │    │ Intent/      │
│ Gen     │    │ Multi-lang   │    │ Scoring      │
└─────────┘    └──────────────┘    └──────────────┘

┌─────────────────────────────────────────────────────────────┐
│  Crawler (Go + Node.js)                                     │
│  Distributed web crawler with JS rendering                  │
└─────────────────────────────────────────────────────────────┘

Data Layer: PostgreSQL 16 | Redis 7 | MongoDB | Neo4j | Kafka | Elasticsearch
```

### Key Backend Modules (43 total)

Located in `backend/src/modules/`:

**Core Infrastructure**:
- `auth/` - JWT authentication, OAuth, 2FA
- `tenant/` - Multi-tenant isolation with RLS
- `user/` - User management and RBAC
- `project/` - SEO project management

**SEO Features**:
- `keywords/` - Keyword research and tracking
- `rankings/` - SERP position monitoring
- `backlinks/` - Backlink analysis
- `audit/` - Technical SEO audits
- `content-analysis/` - Content quality scoring (Phase 1)
- `competitors/` - Competitive intelligence
- `serp-features/` - Featured snippets, PAA, etc.

**Integrations**:
- `integrations/` - Unified integration framework
  - Google Search Console (OAuth + data sync)
  - Google Analytics 4 (metrics + funnels)
  - Google Ads (PPC comparison)
  - Ahrefs/SEMrush/Moz (with failover)

**AI/ML Services**:
- `bacowr/` - AI content generation gateway
- `sei-x/` - Semantic intelligence gateway
- `ml-service/` - ML model predictions

**Business Logic**:
- `subscription/` - Stripe billing (5 tiers)
- `billing/` - Payment processing
- `usage/` - API usage tracking
- `white-label/` - Custom branding
- `collaboration/` - Team features with WebSocket

**Infrastructure**:
- `sync/` - Data synchronization (Phase 1)
- `transform/` - Data transformation pipeline (Phase 1)
- `notifications/` - Email/in-app/push
- `webhooks/` - Outgoing webhooks
- `api-gateway/` - Request routing
- `rate-limiting/` - Rate limiting per tier
- `caching/` - Redis caching layer
- `graphql-api/` - GraphQL schema
- `realtime/` - WebSocket server

### Frontend Features (13 total)

Located in `frontend/features/` and `frontend/app/`:

- **Core Infrastructure** (10k LOC) - Auth, API client, routing
- **Integration Suite** (12.8k LOC) - GSC, GA4, Ads dashboards
- **Subscription & Billing** (4.9k LOC) - Stripe checkout, plans
- **Admin Dashboard** (7.2k LOC) - User/tenant management
- **Team Collaboration** (6.1k LOC) - Real-time collab with Socket.io
- **SEO Intelligence** (8k LOC) - Keyword research, rank tracking
- **Custom Report Builder** (6k LOC) - Drag-and-drop reports
- **White-Label System** (6.6k LOC) - Custom domains, branding
- **Bulk Operations** (5.5k LOC) - CSV import/export
- **Data Visualization** (6.5k LOC) - 11 custom D3.js charts
- **Dashboard Builder** (6.7k LOC) - 40+ widgets, grid layout
- **Alert System** (6k LOC) - Custom alerts, notifications
- **Developer Portal** (5.7k LOC) - API keys, webhooks, docs

### Python Services

**BACOWR** (`services/bacowr/`):
- AI-powered content generation using Claude API
- Publisher profiling and matching
- Quality scoring and preflight validation
- Next-A1 Framework for SERP optimization

**SEI-X** (`services/sei-x/`):
- Multi-language semantic analysis (11 languages)
- 768-dimensional embeddings (paraphrase-multilingual-mpnet-base-v2)
- Intent classification (95%+ accuracy)
- Topic clustering with PageRank
- Redis caching (30-day TTL)

**ML-Service** (`ml-service/`):
- BERT-based intent classification
- LightGBM content quality scoring
- Word2Vec + K-means keyword clustering
- LSTM traffic prediction
- spaCy NLP for topics and entities

### Crawler Infrastructure

**Location**: `crawler/`

**Components**:
- `cmd/crawler/` - Go-based crawler worker
- `cmd/scheduler/` - Go-based job scheduler
- `renderer/` - Node.js/Puppeteer for JS rendering

**Features**:
- Polite crawling (robots.txt, rate limiting)
- JavaScript rendering with Puppeteer cluster
- Change detection with SHA-256 hashing
- Storage: PostgreSQL (metadata) + MongoDB (raw HTML)
- Queue: Kafka for distributed jobs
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
npm run start:dev          # Start with hot reload

# Building
npm run build              # Production build

# Testing
npm run test               # Unit tests
npm run test:watch         # Watch mode
npm run test:integration   # Integration tests
npm run test:e2e           # E2E tests
npm run test:all           # All test types
npm run test:cov           # Coverage report

# Database
npm run migration:generate # Generate migration
npm run migration:run      # Run migrations
npm run migration:revert   # Revert last migration
npm run seed               # Seed database
npm run seed:refresh       # Revert, migrate, seed

# Code Quality
npm run lint               # ESLint check
npm run lint:fix           # Auto-fix linting issues
npm run format             # Prettier format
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

# Building
npm run build              # Production build
npm run start              # Start production server

# Testing
npm run test               # Component tests
npm run test:watch         # Watch mode
npm run test:coverage      # Coverage report
npm run test:e2e           # Playwright E2E
npm run test:e2e:ui        # Playwright UI mode
npm run test:e2e:debug     # Playwright debug mode

# Code Quality
npm run lint               # Next.js lint
npm run lint:fix           # Auto-fix issues
npm run type-check         # TypeScript check
npm run format             # Prettier format

# Analysis
npm run analyze            # Bundle size analysis
```

### Python Services (BACOWR, SEI-X, ML-Service)

```bash
# Setup virtual environment
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt

# BACOWR (services/bacowr/)
uvicorn api.main:app --reload --port 8001

# SEI-X (services/sei-x/)
# Download language models first:
python -m spacy download en_core_web_lg
python -m spacy download sv_core_news_lg
uvicorn api.main:app --reload --port 8002

# ML-Service (ml-service/)
python -m spacy download en_core_web_sm
python -m uvicorn app.main:app --reload --port 8003

# Testing
pytest                     # Run tests
pytest --cov=.            # With coverage
pytest -v                 # Verbose output

# Code Quality
black .                   # Format code
flake8 .                  # Lint code
```

### Crawler (Go)

```bash
cd crawler

# Build
make build                 # Build all components
go build -o bin/crawler cmd/crawler/main.go
go build -o bin/scheduler cmd/scheduler/main.go

# Run locally
make run-crawler          # Start crawler
make run-scheduler        # Start scheduler

# Testing
make test                 # Run Go tests
go test ./...             # Manual test

# Renderer (Node.js)
cd renderer
npm install
npm run build             # Build TypeScript
npm run start             # Start renderer service
```

### Docker Orchestration

```bash
# Full stack
docker-compose up -d                    # Start all services
docker-compose down                     # Stop all services
docker-compose logs -f [service]        # View logs

# Individual services
docker-compose up -d backend frontend  # Start specific services
docker-compose restart backend         # Restart service

# Production
docker-compose -f docker-compose.prod.yml up -d
```

## Multi-Tenancy Architecture

**Critical**: Every database query MUST be scoped by tenant ID.

### Implementation Pattern

```typescript
// Backend - Always include tenant context
@Injectable()
export class ProjectService {
  async findAll(tenantId: string) {
    return this.projectRepository.find({
      where: { tenantId }  // Required for all queries
    });
  }
}

// Middleware sets tenant from JWT
const tenantId = request.user.tenantId;

// Frontend - Always include X-Tenant-Id header
const response = await api.get('/projects', {
  headers: { 'X-Tenant-Id': currentTenant.id }
});
```

### Database Row-Level Security (RLS)

PostgreSQL RLS policies enforce tenant isolation at the database level. See `backend/src/database/migrations/` for RLS setup.

## Authentication Flow

1. User logs in → Backend validates credentials
2. Backend returns access token (15min) + refresh token (7d)
3. Frontend stores tokens in memory/httpOnly cookie
4. Requests include `Authorization: Bearer {token}`
5. Backend validates JWT and extracts tenantId
6. On token expiry, use refresh token to get new access token

**Roles** (per tenant):
- OWNER - Full access, billing
- ADMIN - Manage projects, users
- MEMBER - Own projects only
- VIEWER - Read-only

## API Documentation

**Backend**: `http://localhost:3000/api/docs` (Swagger/OpenAPI)
**BACOWR**: `http://localhost:8001/docs`
**SEI-X**: `http://localhost:8002/docs`
**ML-Service**: `http://localhost:8003/docs`

## Database Connections

### Required Services

```bash
# PostgreSQL 16 (main database)
Host: localhost:5432
Database: seo_platform
Schema: public + per-tenant schemas

# Redis 7 (cache + queues)
Host: localhost:6379
DB 0: Backend cache
DB 1: BACOWR cache
DB 2: SEI-X cache

# MongoDB (crawler storage)
Host: localhost:27017
Database: crawler

# Neo4j (semantic graph)
Host: bolt://localhost:7687
Database: neo4j

# Kafka (event streaming)
Brokers: localhost:9092

# Elasticsearch 8 (search)
Host: localhost:9200
```

### Environment Files

Each service has `.env.example`:
- `backend/.env.example` - Main backend config
- `frontend/.env.example` - Frontend API URLs
- `services/bacowr/.env.example` - ANTHROPIC_API_KEY required
- `services/sei-x/.env.example` - Language model config
- `ml-service/.env.example` - ML model paths
- `crawler/.env.example` - Crawler config

## Common Workflows

### Adding a New Backend Module

1. Generate module: `cd backend && nest g module modules/my-feature`
2. Create entities in `src/database/entities/`
3. Generate migration: `npm run migration:generate -- -n AddMyFeature`
4. Run migration: `npm run migration:run`
5. Add service with tenant isolation
6. Add controller with proper guards:
   ```typescript
   @UseGuards(JwtAuthGuard, RolesGuard)
   @Roles(UserRole.OWNER, UserRole.ADMIN)
   ```
7. Update Swagger docs with decorators
8. Write tests in `test/`

### Adding a New Frontend Feature

1. Create feature directory: `frontend/features/my-feature/`
2. Create page: `frontend/app/(dashboard)/dashboard/my-feature/page.tsx`
3. Add API methods to `frontend/lib/api/`
4. Create React Query hooks
5. Add route to sidebar: `frontend/components/layout/sidebar.tsx`
6. Use shadcn/ui components for consistency
7. Ensure mobile responsiveness
8. Add to Playwright E2E tests

### Integration Testing

Integration tests require running services:

```bash
# Terminal 1: Start dependencies
docker-compose up -d postgres redis

# Terminal 2: Start backend
cd backend && npm run start:dev

# Terminal 3: Run integration tests
cd backend && npm run test:integration
```

## TypeScript Configuration

- Backend: `strict: true`, decorators enabled
- Frontend: `strict: true`, Next.js paths configured
- Shared types: Keep types in sync between frontend/backend

## Common Issues

### Backend won't start
- Check PostgreSQL is running: `psql -U postgres -h localhost`
- Verify Redis: `redis-cli ping`
- Run migrations: `npm run migration:run`
- Check `.env` file exists

### Frontend build fails
- Clear `.next/`: `rm -rf .next`
- Reinstall deps: `rm -rf node_modules && npm install`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`

### Python service errors
- Activate venv: `source venv/bin/activate`
- Install deps: `pip install -r requirements.txt`
- Download models (SEI-X): `python -m spacy download en_core_web_lg`
- Check API keys (BACOWR needs ANTHROPIC_API_KEY)

### Tenant isolation broken
- Always use `@CurrentTenant()` decorator in controllers
- Verify middleware sets `request.tenantId`
- Check RLS policies in database
- Test with multiple tenant IDs

## Code Style

### TypeScript (Backend/Frontend)
- Use ESLint + Prettier (configs provided)
- Prefer interfaces over types for objects
- Use dependency injection (NestJS)
- Async/await over promises
- Descriptive variable names

### Python (ML Services)
- PEP 8 style (enforced by Black)
- Type hints for function signatures
- Docstrings for public functions
- Use FastAPI dependency injection

### Go (Crawler)
- gofmt for formatting
- Use context for cancellation
- Proper error handling (no panics in services)

## Documentation

- **Architecture**: `docs/current/MASTER_PLAN_TO_PRODUCTION.md`
- **Implementation Plans**: `docs/implementation-plans/PHASE_*.md`
- **Local Setup**: `docs/current/LOCAL_DEVELOPMENT_GUIDE.md`
- **Deployment**: `docs/current/DEPLOYMENT_GUIDE.md`
- **Testing**: `docs/current/TESTING_GUIDE.md`
- **Module READMEs**: Each service has detailed `README.md`

## Current Development Phase

**Phase 1**: ✅ Complete (Nov 23, 2025) - Critical blockers fixed
**Phase 2**: 🔴 Next - BACOWR Integration (AI content generation)
**Phase 3**: 🔴 Planned - SEI-X Integration (semantic intelligence)

See `docs/implementation-plans/` for detailed phase documentation.

## Port Assignments

- `3000` - Backend API
- `3001` - Frontend (development)
- `5432` - PostgreSQL
- `6379` - Redis
- `7687` - Neo4j
- `8001` - BACOWR service
- `8002` - SEI-X service
- `8003` - ML-Service
- `9092` - Kafka
- `9200` - Elasticsearch
- `27017` - MongoDB

## Quick Reference: Run Single Test

```bash
# Backend - single test file
cd backend
npm run test -- path/to/test.spec.ts

# Backend - single test name
npm run test -- -t "test name pattern"

# Frontend - single test file
cd frontend
npm run test -- path/to/test.spec.tsx

# Python - single test file
pytest tests/test_specific.py

# Python - single test function
pytest tests/test_specific.py::test_function_name
```

## Git Workflow

**Main Branch**: `main` (production-ready code)
**Development**: Feature branches from `main`
**Naming**: `feature/description`, `fix/description`, `chore/description`

Commits follow conventional commits:
- `feat:` New features
- `fix:` Bug fixes
- `chore:` Maintenance
- `docs:` Documentation
- `test:` Tests

## Performance Considerations

- Backend uses Redis caching extensively
- Frontend uses React Query for server state
- Database queries use indexes (check `migrations/`)
- API implements rate limiting per subscription tier
- Large file uploads go through separate storage service
- WebSocket used for real-time updates (collaboration, analytics)

## Security Notes

- All passwords hashed with bcrypt (10 rounds)
- JWT tokens stored in httpOnly cookies (frontend)
- CORS configured per environment
- Rate limiting prevents abuse
- Input validation with class-validator (backend) and Zod (frontend)
- SQL injection prevented by TypeORM parameterized queries
- XSS protection via React's default escaping + DOMPurify where needed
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
