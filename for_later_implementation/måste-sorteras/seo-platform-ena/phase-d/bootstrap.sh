#!/bin/bash
# ═══════════════════════════════════════════════════════════════════════════
# SEO PLATFORM BOOTSTRAP SCRIPT
# ═══════════════════════════════════════════════════════════════════════════
#
# This script assembles the complete platform from generated phase files.
# Run this ONCE after extracting the ZIP.
#
# Usage: ./bootstrap.sh [--dev|--prod]
#
# ═══════════════════════════════════════════════════════════════════════════

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log() { echo -e "${GREEN}[✓]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
error() { echo -e "${RED}[✗]${NC} $1"; exit 1; }
info() { echo -e "${BLUE}[i]${NC} $1"; }

# ═══════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"
SERVICES_DIR="$PROJECT_ROOT/services"
INFRA_DIR="$PROJECT_ROOT/infrastructure"

MODE="${1:-dev}"

echo ""
echo "═══════════════════════════════════════════════════════════════════"
echo "  SEO PLATFORM BOOTSTRAP - MODE: $MODE"
echo "═══════════════════════════════════════════════════════════════════"
echo ""

# ═══════════════════════════════════════════════════════════════════════════
# STEP 1: CREATE DIRECTORY STRUCTURE
# ═══════════════════════════════════════════════════════════════════════════

log "Creating directory structure..."

mkdir -p "$BACKEND_DIR/src/modules/"{auth,tenants,users,projects,content,pipelines,integrations,link-planner,keyword-intelligence,competitor-analysis,rank-tracker,collaboration}
mkdir -p "$BACKEND_DIR/src/common/"{guards,decorators,filters,interceptors}
mkdir -p "$FRONTEND_DIR/"{app,components,features,lib,hooks,stores}
mkdir -p "$SERVICES_DIR/"{bacowr,siex,ml-service}
mkdir -p "$INFRA_DIR/"{docker,k8s,terraform}

# ═══════════════════════════════════════════════════════════════════════════
# STEP 2: CONSOLIDATE BACKEND FILES
# ═══════════════════════════════════════════════════════════════════════════

log "Consolidating backend files..."

# Copy from phase directories
copy_if_exists() {
    src="$1"
    dest="$2"
    if [ -f "$src" ]; then
        cp "$src" "$dest"
        info "  → $(basename $src)"
    fi
}

# From enterprise-generation
if [ -d "$PROJECT_ROOT/enterprise-generation/backend" ]; then
    cp -r "$PROJECT_ROOT/enterprise-generation/backend/"* "$BACKEND_DIR/src/modules/" 2>/dev/null || true
fi

# From phase-b
if [ -d "$PROJECT_ROOT/phase-b/backend" ]; then
    cp -r "$PROJECT_ROOT/phase-b/backend/"* "$BACKEND_DIR/src/modules/" 2>/dev/null || true
fi

# From phase-c
if [ -d "$PROJECT_ROOT/phase-c/backend" ]; then
    cp -r "$PROJECT_ROOT/phase-c/backend/"* "$BACKEND_DIR/src/modules/" 2>/dev/null || true
fi

# From smart-pipelines
if [ -d "$PROJECT_ROOT/smart-pipelines/backend" ]; then
    cp -r "$PROJECT_ROOT/smart-pipelines/backend/src/"* "$BACKEND_DIR/src/" 2>/dev/null || true
fi

# ═══════════════════════════════════════════════════════════════════════════
# STEP 3: CONSOLIDATE SERVICES
# ═══════════════════════════════════════════════════════════════════════════

log "Consolidating Python services..."

# BACOWR
if [ -d "$PROJECT_ROOT/phase-b/services/bacowr" ]; then
    cp -r "$PROJECT_ROOT/phase-b/services/bacowr/"* "$SERVICES_DIR/bacowr/" 2>/dev/null || true
fi

# SIE-X
if [ -d "$PROJECT_ROOT/phase-c/services/siex" ]; then
    cp -r "$PROJECT_ROOT/phase-c/services/siex/"* "$SERVICES_DIR/siex/" 2>/dev/null || true
fi

# ML Service
if [ -d "$PROJECT_ROOT/phase-b/services/ml-service" ]; then
    cp -r "$PROJECT_ROOT/phase-b/services/ml-service/"* "$SERVICES_DIR/ml-service/" 2>/dev/null || true
fi

# ═══════════════════════════════════════════════════════════════════════════
# STEP 4: CONSOLIDATE FRONTEND
# ═══════════════════════════════════════════════════════════════════════════

log "Consolidating frontend files..."

if [ -d "$PROJECT_ROOT/enterprise-generation/frontend" ]; then
    cp -r "$PROJECT_ROOT/enterprise-generation/frontend/"* "$FRONTEND_DIR/" 2>/dev/null || true
fi

if [ -d "$PROJECT_ROOT/smart-pipelines/frontend" ]; then
    cp -r "$PROJECT_ROOT/smart-pipelines/frontend/"* "$FRONTEND_DIR/" 2>/dev/null || true
fi

# ═══════════════════════════════════════════════════════════════════════════
# STEP 5: GENERATE PACKAGE.JSON
# ═══════════════════════════════════════════════════════════════════════════

log "Generating package.json files..."

cat > "$BACKEND_DIR/package.json" << 'PACKAGE_JSON'
{
  "name": "seo-platform-backend",
  "version": "1.0.0",
  "description": "Enterprise SEO Platform Backend",
  "scripts": {
    "prebuild": "rimraf dist",
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:debug": "nest start --debug --watch",
    "start:prod": "node dist/main",
    "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:cov": "jest --coverage",
    "test:e2e": "jest --config ./test/jest-e2e.json",
    "typeorm": "ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js",
    "migration:generate": "npm run typeorm -- migration:generate",
    "migration:run": "npm run typeorm -- migration:run",
    "migration:revert": "npm run typeorm -- migration:revert"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/config": "^3.1.1",
    "@nestjs/core": "^10.3.0",
    "@nestjs/jwt": "^10.2.0",
    "@nestjs/passport": "^10.0.3",
    "@nestjs/platform-express": "^10.3.0",
    "@nestjs/platform-socket.io": "^10.3.0",
    "@nestjs/schedule": "^4.0.0",
    "@nestjs/swagger": "^7.2.0",
    "@nestjs/terminus": "^10.2.0",
    "@nestjs/typeorm": "^10.0.1",
    "@nestjs/websockets": "^10.3.0",
    "@nestjs/bull": "^10.0.1",
    "@nestjs/axios": "^3.0.1",
    "@nestjs/event-emitter": "^2.0.3",
    "axios": "^1.6.5",
    "bcrypt": "^5.1.1",
    "bull": "^4.12.0",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "ioredis": "^5.3.2",
    "passport": "^0.7.0",
    "passport-jwt": "^4.0.1",
    "pg": "^8.11.3",
    "reflect-metadata": "^0.2.1",
    "rxjs": "^7.8.1",
    "socket.io": "^4.6.1",
    "typeorm": "^0.3.19",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.3.0",
    "@nestjs/schematics": "^10.1.0",
    "@nestjs/testing": "^10.3.0",
    "@types/bcrypt": "^5.0.2",
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.10.7",
    "@types/passport-jwt": "^4.0.0",
    "@types/uuid": "^9.0.7",
    "@typescript-eslint/eslint-plugin": "^6.18.1",
    "@typescript-eslint/parser": "^6.18.1",
    "eslint": "^8.56.0",
    "jest": "^29.7.0",
    "rimraf": "^5.0.5",
    "source-map-support": "^0.5.21",
    "ts-jest": "^29.1.1",
    "ts-loader": "^9.5.1",
    "ts-node": "^10.9.2",
    "tsconfig-paths": "^4.2.0",
    "typescript": "^5.3.3"
  }
}
PACKAGE_JSON

cat > "$FRONTEND_DIR/package.json" << 'PACKAGE_JSON'
{
  "name": "seo-platform-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@hookform/resolvers": "^3.3.4",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-popover": "^1.0.7",
    "@radix-ui/react-select": "^2.0.0",
    "@radix-ui/react-slot": "^1.0.2",
    "@radix-ui/react-tabs": "^1.0.4",
    "@radix-ui/react-toast": "^1.1.5",
    "@radix-ui/react-tooltip": "^1.0.7",
    "@tanstack/react-query": "^5.17.9",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "lucide-react": "^0.312.0",
    "next": "14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-hook-form": "^7.49.3",
    "reactflow": "^11.10.2",
    "recharts": "^2.10.4",
    "socket.io-client": "^4.6.1",
    "tailwind-merge": "^2.2.0",
    "tailwindcss-animate": "^1.0.7",
    "zod": "^3.22.4",
    "zustand": "^4.4.7"
  },
  "devDependencies": {
    "@types/node": "^20.10.7",
    "@types/react": "^18.2.47",
    "@types/react-dom": "^18.2.18",
    "autoprefixer": "^10.4.16",
    "eslint": "^8.56.0",
    "eslint-config-next": "14.1.0",
    "postcss": "^8.4.33",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.3.3"
  }
}
PACKAGE_JSON

# ═══════════════════════════════════════════════════════════════════════════
# STEP 6: GENERATE DOCKER COMPOSE
# ═══════════════════════════════════════════════════════════════════════════

log "Generating Docker Compose..."

cat > "$PROJECT_ROOT/docker-compose.yml" << 'DOCKER_COMPOSE'
version: '3.8'

services:
  # ════════════════════════════════════════════════════════════════════════
  # INFRASTRUCTURE
  # ════════════════════════════════════════════════════════════════════════
  
  postgres:
    image: postgres:16-alpine
    container_name: seo-postgres
    environment:
      POSTGRES_USER: seo_user
      POSTGRES_PASSWORD: seo_password
      POSTGRES_DB: seo_platform
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U seo_user -d seo_platform"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: seo-redis
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # ════════════════════════════════════════════════════════════════════════
  # BACKEND
  # ════════════════════════════════════════════════════════════════════════

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: seo-backend
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://seo_user:seo_password@postgres:5432/seo_platform
      REDIS_URL: redis://redis:6379
      JWT_SECRET: your-super-secret-jwt-key-change-in-production
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
    ports:
      - "3001:3001"
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./backend:/app
      - /app/node_modules

  # ════════════════════════════════════════════════════════════════════════
  # FRONTEND
  # ════════════════════════════════════════════════════════════════════════

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    container_name: seo-frontend
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:3001
      NEXT_PUBLIC_WS_URL: ws://localhost:3001
    ports:
      - "3000:3000"
    depends_on:
      - backend
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next

  # ════════════════════════════════════════════════════════════════════════
  # PYTHON SERVICES
  # ════════════════════════════════════════════════════════════════════════

  bacowr:
    build:
      context: ./services/bacowr
      dockerfile: Dockerfile
    container_name: seo-bacowr
    environment:
      REDIS_HOST: redis
      REDIS_PORT: 6379
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
    ports:
      - "8001:8001"
    depends_on:
      - redis

  siex:
    build:
      context: ./services/siex
      dockerfile: Dockerfile
    container_name: seo-siex
    environment:
      REDIS_HOST: redis
      REDIS_PORT: 6379
    ports:
      - "8002:8002"
    depends_on:
      - redis

  ml-service:
    build:
      context: ./services/ml-service
      dockerfile: Dockerfile
    container_name: seo-ml-service
    environment:
      REDIS_HOST: redis
      REDIS_PORT: 6379
    ports:
      - "8003:8003"
    depends_on:
      - redis

  # ════════════════════════════════════════════════════════════════════════
  # WORKERS
  # ════════════════════════════════════════════════════════════════════════

  worker:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: seo-worker
    command: npm run start:worker
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://seo_user:seo_password@postgres:5432/seo_platform
      REDIS_URL: redis://redis:6379
      ANTHROPIC_API_KEY: ${ANTHROPIC_API_KEY}
    depends_on:
      - postgres
      - redis
      - backend

volumes:
  postgres_data:
  redis_data:

networks:
  default:
    name: seo-network
DOCKER_COMPOSE

# ═══════════════════════════════════════════════════════════════════════════
# STEP 7: GENERATE ENV FILE
# ═══════════════════════════════════════════════════════════════════════════

log "Generating .env template..."

cat > "$PROJECT_ROOT/.env.example" << 'ENV_FILE'
# ═══════════════════════════════════════════════════════════════════════════
# SEO PLATFORM ENVIRONMENT VARIABLES
# ═══════════════════════════════════════════════════════════════════════════
# Copy this to .env and fill in your values

# ─────────────────────────────────────────────────────────────────────────────
# CORE
# ─────────────────────────────────────────────────────────────────────────────
NODE_ENV=development
PORT=3001

# ─────────────────────────────────────────────────────────────────────────────
# DATABASE
# ─────────────────────────────────────────────────────────────────────────────
DATABASE_URL=postgresql://seo_user:seo_password@localhost:5432/seo_platform

# ─────────────────────────────────────────────────────────────────────────────
# REDIS
# ─────────────────────────────────────────────────────────────────────────────
REDIS_URL=redis://localhost:6379

# ─────────────────────────────────────────────────────────────────────────────
# AUTH
# ─────────────────────────────────────────────────────────────────────────────
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# ─────────────────────────────────────────────────────────────────────────────
# AI/ML SERVICES
# ─────────────────────────────────────────────────────────────────────────────
ANTHROPIC_API_KEY=sk-ant-your-key-here

# ─────────────────────────────────────────────────────────────────────────────
# EXTERNAL APIS
# ─────────────────────────────────────────────────────────────────────────────
AHREFS_API_KEY=
SEMRUSH_API_KEY=
GOOGLE_SEARCH_CONSOLE_CREDENTIALS=
PAGESPEED_API_KEY=

# ─────────────────────────────────────────────────────────────────────────────
# SERVICES
# ─────────────────────────────────────────────────────────────────────────────
BACOWR_URL=http://localhost:8001
SIEX_URL=http://localhost:8002
ML_SERVICE_URL=http://localhost:8003
ENV_FILE

# ═══════════════════════════════════════════════════════════════════════════
# STEP 8: GENERATE DOCKERFILES
# ═══════════════════════════════════════════════════════════════════════════

log "Generating Dockerfiles..."

# Backend Dockerfile
cat > "$BACKEND_DIR/Dockerfile" << 'DOCKERFILE'
FROM node:20-alpine AS base

WORKDIR /app

# Dependencies
FROM base AS deps
COPY package*.json ./
RUN npm ci

# Development
FROM base AS development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3001
CMD ["npm", "run", "start:dev"]

# Build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production
FROM base AS production
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
EXPOSE 3001
CMD ["node", "dist/main"]
DOCKERFILE

# Frontend Dockerfile
cat > "$FRONTEND_DIR/Dockerfile" << 'DOCKERFILE'
FROM node:20-alpine AS base

WORKDIR /app

# Dependencies
FROM base AS deps
COPY package*.json ./
RUN npm ci

# Development
FROM base AS development
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production
FROM base AS production
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["npm", "start"]
DOCKERFILE

# ═══════════════════════════════════════════════════════════════════════════
# STEP 9: CREATE MAIN ENTRY POINT
# ═══════════════════════════════════════════════════════════════════════════

log "Creating NestJS main entry point..."

cat > "$BACKEND_DIR/src/main.ts" << 'MAIN_TS'
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './modules/app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // CORS
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  });

  // Swagger
  const config = new DocumentBuilder()
    .setTitle('SEO Platform API')
    .setDescription('Enterprise SEO Platform API Documentation')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`📚 API docs at http://localhost:${port}/api/docs`);
}

bootstrap();
MAIN_TS

# ═══════════════════════════════════════════════════════════════════════════
# STEP 10: INSTALL DEPENDENCIES (if requested)
# ═══════════════════════════════════════════════════════════════════════════

if [ "$MODE" == "--install" ] || [ "$MODE" == "install" ]; then
    log "Installing dependencies..."
    
    cd "$BACKEND_DIR" && npm install
    cd "$FRONTEND_DIR" && npm install
    
    for service in bacowr siex ml-service; do
        if [ -f "$SERVICES_DIR/$service/requirements.txt" ]; then
            cd "$SERVICES_DIR/$service"
            python3 -m venv venv
            source venv/bin/activate
            pip install -r requirements.txt
            deactivate
        fi
    done
fi

# ═══════════════════════════════════════════════════════════════════════════
# DONE
# ═══════════════════════════════════════════════════════════════════════════

echo ""
echo "═══════════════════════════════════════════════════════════════════"
echo "  ✅ BOOTSTRAP COMPLETE!"
echo "═══════════════════════════════════════════════════════════════════"
echo ""
echo "  Directory structure created at: $PROJECT_ROOT"
echo ""
echo "  Next steps:"
echo "  1. Copy .env.example to .env and fill in your API keys"
echo "  2. Run: docker-compose up -d"
echo "  3. Open: http://localhost:3000"
echo ""
echo "  Or for development without Docker:"
echo "  1. cd backend && npm install && npm run start:dev"
echo "  2. cd frontend && npm install && npm run dev"
echo ""
echo "═══════════════════════════════════════════════════════════════════"
