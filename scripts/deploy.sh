#!/bin/bash

###############################################################################
# SEO Intelligence Platform - Production Deployment Script
# Version: 1.0.0
# Description: Automated production deployment with health checks
###############################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Header
echo ""
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║                                                                ║"
echo "║       SEO Intelligence Platform - Production Deployment       ║"
echo "║                                                                ║"
echo "║                   100k+ LOC Enterprise Frontend                ║"
echo "║                                                                ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

log_info "Project root: $PROJECT_ROOT"
echo ""

###############################################################################
# Step 1: Pre-deployment Checks
###############################################################################

log_info "Step 1/7: Running pre-deployment checks..."

# Check if .env.production exists
if [ ! -f "$PROJECT_ROOT/frontend/.env.production" ]; then
    log_error ".env.production not found!"
    log_info "Please create frontend/.env.production with production settings"
    exit 1
fi

log_success "Environment configuration found"

# Check Docker
if ! command -v docker &> /dev/null; then
    log_error "Docker is not installed"
    exit 1
fi

log_success "Docker OK"

# Check Docker Compose
if ! command -v docker-compose &> /dev/null; then
    log_error "Docker Compose is not installed"
    exit 1
fi

log_success "Docker Compose OK"

echo ""

###############################################################################
# Step 2: Build Docker Images
###############################################################################

log_info "Step 2/7: Building Docker images..."
log_info "This may take several minutes..."

cd "$PROJECT_ROOT"

docker-compose build --no-cache

if [ $? -eq 0 ]; then
    log_success "Docker images built successfully"
else
    log_error "Failed to build Docker images"
    exit 1
fi

echo ""

###############################################################################
# Step 3: Database Migrations
###############################################################################

log_info "Step 3/7: Running database migrations..."

# Check if backend exists
if [ -d "$PROJECT_ROOT/backend" ]; then
    docker-compose run --rm backend npm run migrate:latest

    if [ $? -eq 0 ]; then
        log_success "Database migrations completed"
    else
        log_error "Database migrations failed"
        exit 1
    fi
else
    log_info "No backend found, skipping migrations"
fi

echo ""

###############################################################################
# Step 4: Start Services
###############################################################################

log_info "Step 4/7: Starting services..."

docker-compose up -d

if [ $? -eq 0 ]; then
    log_success "Services started successfully"
else
    log_error "Failed to start services"
    exit 1
fi

echo ""

###############################################################################
# Step 5: Health Checks
###############################################################################

log_info "Step 5/7: Running health checks..."
log_info "Waiting for services to be ready..."

# Wait for frontend
FRONTEND_READY=false
for i in {1..30}; do
    if curl -f http://localhost:3000/api/health &> /dev/null; then
        FRONTEND_READY=true
        break
    fi
    sleep 2
done

if [ "$FRONTEND_READY" = true ]; then
    log_success "Frontend is healthy"
else
    log_error "Frontend health check failed"
    docker-compose logs frontend
    exit 1
fi

# Wait for backend (if exists)
if [ -d "$PROJECT_ROOT/backend" ]; then
    BACKEND_READY=false
    for i in {1..30}; do
        if curl -f http://localhost:4000/health &> /dev/null; then
            BACKEND_READY=true
            break
        fi
        sleep 2
    done

    if [ "$BACKEND_READY" = true ]; then
        log_success "Backend is healthy"
    else
        log_error "Backend health check failed"
        docker-compose logs backend
        exit 1
    fi
fi

echo ""

###############################################################################
# Step 6: Smoke Tests
###############################################################################

log_info "Step 6/7: Running smoke tests..."

# Test frontend homepage
if curl -f http://localhost:3000 &> /dev/null; then
    log_success "Frontend homepage accessible"
else
    log_warning "Frontend homepage test failed"
fi

# Test API endpoint
if curl -f http://localhost:4000/api/v1/health &> /dev/null; then
    log_success "API endpoint accessible"
else
    log_warning "API endpoint test failed"
fi

echo ""

###############################################################################
# Step 7: Deployment Summary
###############################################################################

log_info "Step 7/7: Generating deployment summary..."

echo ""
echo "╔════════════════════════════════════════════════════════════════╗"
echo "║                                                                ║"
echo "║                  DEPLOYMENT SUCCESSFUL! ✓                      ║"
echo "║                                                                ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

log_success "SEO Intelligence Platform is now running in production!"
echo ""

echo "📊 Deployment Summary:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Frontend:     http://localhost:3000"
echo "  Backend API:  http://localhost:4000"
echo "  Database:     PostgreSQL on port 5432"
echo "  Cache:        Redis on port 6379"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

echo "🔧 Management Commands:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  View logs:       docker-compose logs -f"
echo "  Stop services:   docker-compose down"
echo "  Restart:         docker-compose restart"
echo "  View status:     docker-compose ps"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

echo "📈 Monitoring:"
echo "  - Check service health: docker-compose ps"
echo "  - View resource usage:  docker stats"
echo "  - Check logs:           docker-compose logs -f [service]"
echo ""

log_info "Deployment completed at: $(date)"
echo ""
