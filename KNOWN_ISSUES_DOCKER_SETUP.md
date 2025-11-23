# 🚨 Known Issues - Docker Local Setup

**Last Updated:** 2025-11-19
**Status:** Multiple blocking issues preventing full stack startup
**Priority:** HIGH - Blocks local development

---

## 📋 Executive Summary

During local setup attempts, the following critical issues were discovered that prevent the Docker stack from starting completely:

- ❌ **Go services** (crawler, scheduler) - Missing go.sum dependencies
- ❌ **Renderer service** - Missing package-lock.json
- ⚠️ **Docker configuration** - Multiple configuration errors
- ✅ **Backend & Frontend** - Fixed after PR merge
- ✅ **Databases & Infrastructure** - Ready to start

**Current State:** 5/10 services can build successfully

---

## 🔴 Critical Blockers

### 1. Go Services - Missing go.sum Files

**Services Affected:** `crawler`, `scheduler`

**Error Message:**
```
missing go.sum entry for module providing package github.com/gin-gonic/gin
missing go.sum entry for module providing package github.com/joho/godotenv
missing go.sum entry for module providing package github.com/temoto/robotstxt
... (10+ more missing entries)
```

**Root Cause:**
- `go.sum` files are not committed to repository
- Docker build fails when trying to compile Go code without complete dependency checksums
- `go mod download && go mod tidy` runs but doesn't have access to all required packages

**Files Affected:**
- `crawler/go.sum` - MISSING
- `crawler/Dockerfile.crawler` - Lines 10-13
- `crawler/Dockerfile.scheduler` - Lines 10-13

**Fix Required:**
1. Install Go 1.21+ locally OR use Docker to generate go.sum
2. Run in crawler directory:
   ```bash
   cd crawler
   go mod download
   go mod tidy
   git add go.sum
   git commit -m "Add missing go.sum for crawler dependencies"
   ```

**Alternative Fix (if Go not installed):**
```bash
# Use Docker to generate go.sum
docker run --rm -v $(pwd)/crawler:/app -w /app golang:1.21-alpine sh -c "go mod download && go mod tidy"
```

**Priority:** 🔴 HIGH - Blocks crawler and scheduler services

---

### 2. Renderer - Missing package-lock.json

**Service Affected:** `renderer`

**Error Message:**
```
npm error code EUSAGE
npm error The `npm ci` command can only install with an existing package-lock.json
```

**Root Cause:**
- `crawler/renderer/package-lock.json` is not in repository
- Renderer Dockerfile uses `npm ci --only=production` which requires package-lock.json

**Files Affected:**
- `crawler/renderer/package-lock.json` - MISSING
- `crawler/Dockerfile.renderer` - Line 25

**Fix Required:**
1. Generate package-lock.json:
   ```bash
   cd crawler/renderer
   npm install
   git add package-lock.json
   git commit -m "Add missing package-lock.json for renderer"
   ```

2. OR change Dockerfile to use `npm install`:
   ```dockerfile
   # In crawler/Dockerfile.renderer line 25
   - RUN npm ci --only=production
   + RUN npm install --only=production
   ```

**Priority:** 🔴 HIGH - Blocks renderer service

---

## ⚠️ Configuration Issues (FIXED)

These issues were encountered and fixed during setup but should be documented:

### 3. Docker Compose - Invalid Build Targets

**Error:** `target stage "development" could not be found`

**Services Affected:** All application services

**Root Cause:**
Dockerfiles don't have multi-stage builds with "development" target, but docker-compose.local.yml was trying to use them.

**Fix Applied:**
Removed all `target: development` lines from docker-compose.local.yml for:
- backend
- frontend
- ml-service
- crawler
- scheduler
- renderer

**Status:** ✅ FIXED

---

### 4. Backend Dockerfile - Incorrect COPY Paths

**Error:** `"/backend": not found`

**Root Cause:**
Backend Dockerfile was written for root context but docker-compose sets context to `./backend`

**Original (BROKEN):**
```dockerfile
COPY backend/package*.json ./
COPY backend/ ./
```

**Fixed:**
```dockerfile
COPY package*.json ./
COPY . ./
```

**Status:** ✅ FIXED in backend/Dockerfile

---

### 5. Missing Directories

**Issue:** Build fails when trying to copy non-existent directories

**Directories Created:**
- `ml-service/models/` - Created (empty directory for ML model storage)

**Status:** ✅ FIXED

---

### 6. Port Mismatches

**Issue:** Dockerfile EXPOSE ports didn't match docker-compose port mappings

**Fixed:**
- ML Service: Changed from 8003 → 8000 in Dockerfile
- Renderer: Changed from 3000 → 8081 in Dockerfile

**Status:** ✅ FIXED

---

### 7. Package Lock Files Out of Sync

**Issue:** package.json and package-lock.json versions didn't match

**Fix Applied:**
- Backend: ✅ Fixed via PR merge (backend/package-lock.json added)
- Frontend: ✅ Fixed via `npm install` to regenerate lock file

**Status:** ✅ FIXED

---

## 🐳 Docker Configuration Summary

### Current docker-compose.local.yml Status

| Service | Status | Issue |
|---------|--------|-------|
| postgres | ✅ Ready | None |
| mongodb | ✅ Ready | None |
| redis | ✅ Ready | None |
| elasticsearch | ✅ Ready | None |
| zookeeper | ✅ Ready | None |
| kafka | ✅ Ready | None |
| **backend** | ✅ Ready | Fixed |
| **frontend** | ✅ Ready | Fixed |
| **ml-service** | ✅ Ready | Fixed |
| **crawler** | ❌ BLOCKED | Missing go.sum |
| **scheduler** | ❌ BLOCKED | Missing go.sum |
| **renderer** | ❌ BLOCKED | Missing package-lock.json |

---

## 🔧 Complete Fix Checklist

### Required Actions (In Order)

- [ ] **1. Generate Go Dependencies**
  ```bash
  cd crawler
  docker run --rm -v ${PWD}:/app -w /app golang:1.21-alpine sh -c "go mod download && go mod tidy"
  git add go.sum
  ```

- [ ] **2. Generate Renderer package-lock.json**
  ```bash
  cd crawler/renderer
  npm install
  git add package-lock.json
  ```

- [ ] **3. Test Partial Stack** (without Go services)
  ```bash
  docker-compose -f docker-compose.local.yml up -d --build \
    postgres mongodb redis elasticsearch zookeeper kafka \
    backend frontend ml-service
  ```

- [ ] **4. Verify Backend & Frontend**
  - Backend API: http://localhost:3000/api/docs
  - Frontend: http://localhost:3001

- [ ] **5. Test Full Stack**
  ```bash
  docker-compose -f docker-compose.local.yml up -d --build
  ```

- [ ] **6. Verify All Services**
  ```bash
  docker-compose -f docker-compose.local.yml ps
  docker-compose -f docker-compose.local.yml logs -f
  ```

---

## 🏗️ Quick Start (Workaround)

If you need to start development NOW without fixing Go services:

```bash
# Start only working services
docker-compose -f docker-compose.local.yml up -d --build \
  postgres mongodb redis elasticsearch zookeeper kafka \
  backend frontend ml-service

# Verify
docker-compose -f docker-compose.local.yml ps

# Access
# Frontend: http://localhost:3001
# Backend API: http://localhost:3000/api/docs
```

**Note:** This gives you full database infrastructure + API + UI, just without crawler/scheduler/renderer.

---

## 📁 Files That Need Attention

### Missing Files (MUST CREATE)
1. `crawler/go.sum` - Go dependency checksums
2. `crawler/renderer/package-lock.json` - NPM dependencies

### Modified Files (ALREADY FIXED)
3. ✅ `backend/Dockerfile` - Fixed COPY paths and npm commands
4. ✅ `docker-compose.local.yml` - Removed invalid build targets
5. ✅ `ml-service/Dockerfile` - Fixed port from 8003 to 8000
6. ✅ `crawler/Dockerfile.renderer` - Fixed port from 3000 to 8081
7. ✅ `crawler/Dockerfile.crawler` - Made go.sum optional
8. ✅ `crawler/Dockerfile.scheduler` - Made go.sum optional
9. ✅ `frontend/package-lock.json` - Regenerated
10. ✅ `backend/package-lock.json` - Added via PR merge

---

## 🎯 Recommended Fix Order

### Phase 1: Generate Missing Files (15 minutes)
1. Generate go.sum using Docker
2. Generate renderer/package-lock.json
3. Commit both files

### Phase 2: Test Infrastructure (5 minutes)
```bash
docker-compose -f docker-compose.local.yml up -d postgres mongodb redis elasticsearch kafka
```

### Phase 3: Test Application Layer (10 minutes)
```bash
docker-compose -f docker-compose.local.yml up -d --build backend frontend ml-service
```

### Phase 4: Test Full Stack (10 minutes)
```bash
docker-compose -f docker-compose.local.yml up -d --build
```

---

## 🔍 Debugging Tips

### Check Build Logs
```bash
docker-compose -f docker-compose.local.yml logs -f [service-name]
```

### Rebuild Specific Service
```bash
docker-compose -f docker-compose.local.yml up -d --build [service-name]
```

### Clean Start (Nuclear Option)
```bash
docker-compose -f docker-compose.local.yml down -v
docker system prune -a --volumes
./scripts/start-local.sh --fresh
```

### Check Container Status
```bash
docker-compose -f docker-compose.local.yml ps
docker stats
```

---

## 🐛 Common Errors & Solutions

### Error: "npm ci requires package-lock.json"
**Solution:** Run `npm install` in the directory to generate it

### Error: "missing go.sum entry"
**Solution:** Run `go mod download && go mod tidy` or use Docker command above

### Error: "port already in use"
**Solution:** Change port in .env.local or stop conflicting service

### Error: "Elasticsearch won't start (Linux)"
**Solution:**
```bash
sudo sysctl -w vm.max_map_count=262144
```

---

## 📞 Support & Next Steps

### For Claude Code (Browser)
This file contains all issues that need fixing. Priority order:
1. Generate go.sum
2. Generate renderer/package-lock.json
3. Test partial stack
4. Test full stack

### For Manual Fixing
Follow the "Complete Fix Checklist" section above step by step.

### For Future Sessions
- All Docker configuration fixes are already applied
- Only missing: go.sum and renderer/package-lock.json
- Estimated time to full working setup: 30 minutes

---

**End of Known Issues Document**
