# 🚀 SEO Intelligence Platform - Local Development Guide

Complete guide for setting up and running the SEO Intelligence Platform on your local machine.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Start (5 minutes)](#quick-start)
3. [Detailed Setup](#detailed-setup)
4. [Services Overview](#services-overview)
5. [Configuration](#configuration)
6. [Common Tasks](#common-tasks)
7. [Troubleshooting](#troubleshooting)
8. [Development Workflow](#development-workflow)

---

## ✅ Prerequisites

### Required Software

1. **Docker Desktop** (version 20.10+)
   - Download: https://www.docker.com/products/docker-desktop
   - **System Requirements:**
     - **RAM**: 8 GB minimum, 12-16 GB recommended
     - **Disk**: 50 GB free space
     - **CPU**: 4 cores recommended

2. **Git** (version 2.0+)
   - Download: https://git-scm.com/downloads

3. **Text Editor** (VS Code recommended)
   - Download: https://code.visualstudio.com/

### Docker Desktop Configuration

1. Open Docker Desktop → Settings → Resources
2. Set:
   - **CPUs**: 4-6 cores
   - **Memory**: 8-12 GB
   - **Swap**: 2 GB
   - **Disk**: 50 GB+

---

## ⚡ Quick Start

Get up and running in 5 minutes:

```bash
# 1. Clone the repository (if you haven't already)
git clone https://github.com/your-org/seo-intelligence-platform.git
cd seo-intelligence-platform

# 2. Copy environment file
cp .env.local.example .env.local

# 3. Run setup script
./setup-local.sh

# 4. Access the platform
# Frontend: http://localhost:3001
# Backend:  http://localhost:3000
```

**That's it!** The platform is now running locally.

---

## 📖 Detailed Setup

### Step 1: Clone Repository

```bash
git clone https://github.com/your-org/seo-intelligence-platform.git
cd seo-intelligence-platform
```

### Step 2: Environment Configuration

```bash
# Copy the example environment file
cp .env.local.example .env.local

# Edit the file with your API keys
nano .env.local  # or use your preferred editor
```

**Required API Keys** (for full functionality):

- **Google OAuth**: Get from https://console.cloud.google.com/
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`

- **Stripe**: Get from https://dashboard.stripe.com/apikeys
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`

**Optional API Keys** (for enhanced features):

- **Ahrefs**: `AHREFS_API_KEY`
- **SEMrush**: `SEMRUSH_API_KEY`
- **Moz**: `MOZ_ACCESS_ID` and `MOZ_SECRET_KEY`

### Step 3: Start Services

**Option A: Automated Setup (Recommended)**

```bash
./setup-local.sh
```

This will:
- ✅ Check all requirements
- ✅ Set up environment variables
- ✅ Start all Docker services
- ✅ Run database migrations
- ✅ Optionally seed test data

**Option B: Manual Setup**

```bash
# Start core services
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Run migrations
docker exec seo-dev-backend npm run migration:run
```

### Step 4: Verify Services

Check that all services are running:

```bash
# Check status
docker-compose -f docker-compose.dev.yml ps

# All services should show "Up (healthy)"
```

Access the services:

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **API Documentation**: http://localhost:3000/api/docs
- **GraphQL Playground**: http://localhost:3000/graphql

---

## 🔧 Services Overview

### Core Services (Always Running)

| Service | Port | Description | Container Name |
|---------|------|-------------|----------------|
| **Frontend** | 3001 | Next.js 14 application | `seo-dev-frontend` |
| **Backend** | 3000 | NestJS API server | `seo-dev-backend` |
| **PostgreSQL** | 5432 | Primary database | `seo-dev-postgres` |
| **MongoDB** | 27017 | Crawler data store | `seo-dev-mongodb` |
| **Redis** | 6379 | Cache & sessions | `seo-dev-redis` |

### Optional Services

| Service | Port | Profile | Description |
|---------|------|---------|-------------|
| **ML Service** | 8000 | `with-ml` | Python ML models |
| **Crawler** | 8080 | `with-crawler` | Go web crawler |
| **Kafka** | 29092 | `with-crawler` | Message queue |
| **PgAdmin** | 5050 | `with-tools` | PostgreSQL UI |
| **Mongo Express** | 8081 | `with-tools` | MongoDB UI |
| **Redis Commander** | 8082 | `with-tools` | Redis UI |

### Starting Optional Services

```bash
# With ML Service
./setup-local.sh --with-ml

# With Crawler
docker-compose -f docker-compose.dev.yml --profile with-crawler up -d

# With Development Tools
./setup-local.sh --with-tools

# Everything
./setup-local.sh --full
```

---

## ⚙️ Configuration

### Environment Variables

All configuration is in `.env.local`. Key variables:

#### Database URLs

```env
DATABASE_URL=postgresql://seo_user:dev_password_123@localhost:5432/seo_platform
MONGODB_URI=mongodb://admin:dev_password_123@localhost:27017/seo_crawl_data?authSource=admin
REDIS_URL=redis://:dev_password_123@localhost:6379
```

#### API URLs

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_WS_URL=ws://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

#### Authentication

```env
JWT_SECRET=dev_jwt_secret_change_in_production_12345678
JWT_EXPIRES_IN=7d
```

### Database Credentials

**PostgreSQL:**
- Host: `localhost:5432`
- Database: `seo_platform`
- User: `seo_user`
- Password: `dev_password_123`

**MongoDB:**
- Host: `localhost:27017`
- Database: `seo_crawl_data`
- User: `admin`
- Password: `dev_password_123`

**Redis:**
- Host: `localhost:6379`
- Password: `dev_password_123`

---

## 🛠️ Common Tasks

### View Logs

```bash
# All services
docker-compose -f docker-compose.dev.yml logs -f

# Specific service
docker-compose -f docker-compose.dev.yml logs -f backend
docker-compose -f docker-compose.dev.yml logs -f frontend

# Last 100 lines
docker-compose -f docker-compose.dev.yml logs --tail=100 backend
```

### Restart Services

```bash
# Restart all services
docker-compose -f docker-compose.dev.yml restart

# Restart specific service
docker-compose -f docker-compose.dev.yml restart backend
docker-compose -f docker-compose.dev.yml restart frontend
```

### Stop Services

```bash
# Stop all services
docker-compose -f docker-compose.dev.yml stop

# Stop and remove containers
docker-compose -f docker-compose.dev.yml down

# Stop and remove everything (including volumes)
docker-compose -f docker-compose.dev.yml down -v
```

### Database Migrations

```bash
# Run migrations
docker exec seo-dev-backend npm run migration:run

# Revert last migration
docker exec seo-dev-backend npm run migration:revert

# Generate new migration
docker exec seo-dev-backend npm run migration:generate -- MigrationName
```

### Seed Database

```bash
# Seed with test data
docker exec seo-dev-backend npm run seed

# Clear and reseed
docker exec seo-dev-backend npm run seed:refresh
```

### Execute Commands in Containers

```bash
# Backend shell
docker exec -it seo-dev-backend /bin/sh

# Run npm commands
docker exec seo-dev-backend npm run test
docker exec seo-dev-backend npm run lint

# Frontend shell
docker exec -it seo-dev-frontend /bin/sh

# PostgreSQL console
docker exec -it seo-dev-postgres psql -U seo_user -d seo_platform

# MongoDB console
docker exec -it seo-dev-mongodb mongosh -u admin -p dev_password_123

# Redis console
docker exec -it seo-dev-redis redis-cli -a dev_password_123
```

### Clean Start

```bash
# Remove everything and start fresh
./setup-local.sh --clean

# Then setup again
./setup-local.sh
```

---

## 🐛 Troubleshooting

### Services Won't Start

**Problem**: Services fail to start or exit immediately

**Solutions**:

1. **Check Docker Desktop is running**
   ```bash
   docker info
   ```

2. **Check port conflicts**
   ```bash
   # Check if ports are already in use
   lsof -i :3000  # Backend
   lsof -i :3001  # Frontend
   lsof -i :5432  # PostgreSQL
   ```

3. **Check Docker resources**
   - Open Docker Desktop → Settings → Resources
   - Ensure you have enough RAM allocated (8+ GB)

4. **View detailed logs**
   ```bash
   docker-compose -f docker-compose.dev.yml logs --tail=50 backend
   ```

### Database Connection Errors

**Problem**: "Could not connect to database"

**Solutions**:

1. **Wait for database to be ready**
   ```bash
   docker exec seo-dev-postgres pg_isready -U seo_user
   ```

2. **Check database is running**
   ```bash
   docker-compose -f docker-compose.dev.yml ps postgres
   ```

3. **Reset database**
   ```bash
   docker-compose -f docker-compose.dev.yml restart postgres
   ```

### Frontend Can't Connect to Backend

**Problem**: Frontend shows connection errors

**Solutions**:

1. **Check backend is running**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Check environment variables**
   - Verify `NEXT_PUBLIC_API_URL=http://localhost:3000` in `.env.local`

3. **Restart frontend**
   ```bash
   docker-compose -f docker-compose.dev.yml restart frontend
   ```

### Out of Disk Space

**Problem**: "No space left on device"

**Solutions**:

1. **Clean Docker**
   ```bash
   docker system prune -a --volumes
   ```

2. **Remove unused images**
   ```bash
   docker image prune -a
   ```

### Slow Performance

**Problem**: Services are slow or unresponsive

**Solutions**:

1. **Increase Docker resources** (Settings → Resources)
   - RAM: 12+ GB
   - CPUs: 4-6 cores

2. **Disable unnecessary services**
   ```bash
   # Only run core services
   docker-compose -f docker-compose.dev.yml up -d backend frontend postgres redis
   ```

3. **Check system resources**
   ```bash
   docker stats
   ```

### Migration Errors

**Problem**: Migrations fail to run

**Solutions**:

1. **Drop and recreate database**
   ```bash
   docker exec seo-dev-postgres psql -U seo_user -c "DROP DATABASE seo_platform;"
   docker exec seo-dev-postgres psql -U seo_user -c "CREATE DATABASE seo_platform;"
   docker exec seo-dev-backend npm run migration:run
   ```

2. **Check migration files**
   - Ensure no syntax errors in migration files

---

## 💻 Development Workflow

### Making Code Changes

#### Backend Changes

```bash
# Code is hot-reloaded automatically
# Edit files in ./backend/src/

# View logs to see changes
docker-compose -f docker-compose.dev.yml logs -f backend
```

#### Frontend Changes

```bash
# Code is hot-reloaded automatically
# Edit files in ./frontend/

# View logs
docker-compose -f docker-compose.dev.yml logs -f frontend
```

### Running Tests

```bash
# Backend tests
docker exec seo-dev-backend npm run test

# Frontend tests
docker exec seo-dev-frontend npm run test

# E2E tests
docker exec seo-dev-frontend npm run test:e2e
```

### Code Quality

```bash
# Lint
docker exec seo-dev-backend npm run lint
docker exec seo-dev-frontend npm run lint

# Format
docker exec seo-dev-backend npm run format
docker exec seo-dev-frontend npm run format

# Type check
docker exec seo-dev-backend npm run typecheck
docker exec seo-dev-frontend npm run type-check
```

### Adding Dependencies

```bash
# Backend
docker exec seo-dev-backend npm install package-name

# Frontend
docker exec seo-dev-frontend npm install package-name

# Rebuild after adding dependencies
docker-compose -f docker-compose.dev.yml up -d --build
```

### Database Tools

#### Using PgAdmin

1. Start with tools profile:
   ```bash
   docker-compose -f docker-compose.dev.yml --profile with-tools up -d
   ```

2. Access: http://localhost:5050
   - Email: `admin@localhost.com`
   - Password: `admin`

3. Add server:
   - Host: `postgres`
   - Port: `5432`
   - Database: `seo_platform`
   - Username: `seo_user`
   - Password: `dev_password_123`

#### Using Mongo Express

1. Access: http://localhost:8081
   - Username: `admin`
   - Password: `admin`

#### Using Redis Commander

1. Access: http://localhost:8082

---

## 📚 Additional Resources

- **API Documentation**: http://localhost:3000/api/docs
- **GraphQL Playground**: http://localhost:3000/graphql
- **Project Documentation**: `/docs` folder
- **Upgrade Plan**: `PROJECT_UPGRADE_PLAN.md`
- **Session Reports**: `SESSION_*_REPORT.md` files

---

## 🆘 Getting Help

If you encounter issues:

1. Check this troubleshooting guide
2. View service logs: `docker-compose -f docker-compose.dev.yml logs [service]`
3. Check Docker Desktop for resource issues
4. Ensure all API keys in `.env.local` are correct
5. Try a clean restart: `./setup-local.sh --clean`

---

## ✅ Next Steps After Setup

1. **Configure API Keys**
   - Edit `.env.local` with your Google OAuth and Stripe keys
   - Restart backend: `docker-compose -f docker-compose.dev.yml restart backend`

2. **Create Your First User**
   - Go to http://localhost:3001
   - Click "Sign Up"
   - Create an account

3. **Explore the Platform**
   - Connect Google Analytics
   - Add your first project
   - Run keyword research
   - View analytics dashboards

4. **Review Documentation**
   - Read the upgrade plan: `PROJECT_UPGRADE_PLAN.md`
   - Check session reports for implementation details
   - Review API docs at http://localhost:3000/api/docs

---

**Happy Coding! 🚀**
