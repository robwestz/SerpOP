# ==============================================================================
# SEO Intelligence Platform - Makefile
# ==============================================================================
# Quick commands for development and deployment
# ==============================================================================

.PHONY: help setup start stop restart logs health status clean test

# Default target
help:
	@echo ""
	@echo "╔════════════════════════════════════════════════════════════════╗"
	@echo "║    SEO Intelligence Platform - Development Commands            ║"
	@echo "╚════════════════════════════════════════════════════════════════╝"
	@echo ""
	@echo "  🚀 Quick Start:"
	@echo "    make setup          - Initial project setup"
	@echo "    make start          - Start all services (Docker)"
	@echo "    make dev            - Start development environment"
	@echo ""
	@echo "  📊 Monitoring:"
	@echo "    make health         - Check health of all services"
	@echo "    make status         - Show running containers"
	@echo "    make logs           - View all logs"
	@echo "    make logs-backend   - View backend logs only"
	@echo "    make logs-services  - View microservices logs only"
	@echo ""
	@echo "  🔧 Management:"
	@echo "    make stop           - Stop all services"
	@echo "    make restart        - Restart all services"
	@echo "    make clean          - Clean up containers & volumes"
	@echo "    make rebuild        - Rebuild all containers"
	@echo ""
	@echo "  🧪 Testing:"
	@echo "    make test           - Run all tests"
	@echo "    make test-backend   - Run backend tests"
	@echo "    make test-frontend  - Run frontend tests"
	@echo "    make test-e2e       - Run E2E tests"
	@echo ""
	@echo "  💾 Database:"
	@echo "    make db-migrate     - Run migrations"
	@echo "    make db-seed        - Seed database"
	@echo "    make db-reset       - Reset database"
	@echo ""
	@echo "  📦 Build:"
	@echo "    make build          - Build all services"
	@echo "    make install        - Install all dependencies"
	@echo ""
	@echo "  🎨 Demo:"
	@echo "    make demo           - Open HTML demos"
	@echo ""

# ==============================================================================
# Setup & Installation
# ==============================================================================

setup:
	@echo "🚀 Setting up SEO Intelligence Platform..."
	@npm run setup

install:
	@echo "📦 Installing dependencies..."
	@npm run install:all

# ==============================================================================
# Development
# ==============================================================================

start:
	@echo "🚀 Starting all services with Docker Compose..."
	@docker-compose up -d
	@echo ""
	@echo "✓ Services started!"
	@echo "  Frontend:    http://localhost:3000"
	@echo "  Backend:     http://localhost:4000"
	@echo "  BACOWR:      http://localhost:8001/docs"
	@echo "  SEI-X:       http://localhost:8000/docs"
	@echo "  QC:          http://localhost:8002/docs"
	@echo "  Link Plan:   http://localhost:8003/docs"
	@echo ""
	@echo "Run 'make health' to check service status"

dev:
	@echo "🚀 Starting development environment..."
	@npm run dev:all

stop:
	@echo "🛑 Stopping all services..."
	@docker-compose down

restart: stop start

# ==============================================================================
# Monitoring
# ==============================================================================

health:
	@./scripts/health-check.sh

status:
	@docker-compose ps

logs:
	@docker-compose logs -f

logs-backend:
	@docker-compose logs -f backend

logs-frontend:
	@docker-compose logs -f frontend

logs-services:
	@docker-compose logs -f bacowr seix qc-validator link-planner

# ==============================================================================
# Testing
# ==============================================================================

test:
	@echo "🧪 Running all tests..."
	@npm run test

test-backend:
	@echo "🧪 Running backend tests..."
	@npm run test:backend

test-frontend:
	@echo "🧪 Running frontend tests..."
	@npm run test:frontend

test-e2e:
	@echo "🧪 Running E2E tests..."
	@npm run test:e2e

# ==============================================================================
# Database
# ==============================================================================

db-migrate:
	@echo "💾 Running database migrations..."
	@npm run db:migrate

db-seed:
	@echo "🌱 Seeding database..."
	@npm run db:seed

db-reset:
	@echo "♻️  Resetting database..."
	@npm run db:reset

# ==============================================================================
# Build
# ==============================================================================

build:
	@echo "🔨 Building all services..."
	@npm run build

rebuild:
	@echo "🔨 Rebuilding all containers..."
	@docker-compose build --no-cache

# ==============================================================================
# Cleanup
# ==============================================================================

clean:
	@echo "🧹 Cleaning up containers and volumes..."
	@docker-compose down -v

clean-all:
	@echo "🧹 Deep cleaning..."
	@npm run clean:all
	@docker system prune -af --volumes

# ==============================================================================
# Demo
# ==============================================================================

demo:
	@echo "🎨 Opening HTML demos..."
	@npm run demo

# ==============================================================================
# Production
# ==============================================================================

deploy:
	@echo "🚀 Deploying to production..."
	@echo "⚠️  Ensure .env is configured for production!"
	@docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# ==============================================================================
# Help Info
# ==============================================================================

info:
	@echo ""
	@echo "📊 Platform Info:"
	@echo "  Total LOC:       ~35,000+"
	@echo "  Microservices:   4 (BACOWR, SEI-X, QC, Link Planner)"
	@echo "  Status:          65% Production Ready"
	@echo "  Documentation:   docs/"
	@echo "  Demos:           demos/"
	@echo ""
