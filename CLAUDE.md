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
