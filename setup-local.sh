#!/bin/bash

# ==============================================================================
# SEO Intelligence Platform - Local Development Setup Script
# ==============================================================================
#
# This script sets up your local development environment with one command.
#
# Usage:
#   ./setup-local.sh              # Setup core services (Backend + Frontend + DBs)
#   ./setup-local.sh --full       # Setup everything including ML and Crawler
#   ./setup-local.sh --with-tools # Setup with development tools (pgAdmin, etc)
#   ./setup-local.sh --clean      # Clean everything and start fresh
#
# ==============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
print_header() {
    echo -e "${BLUE}"
    echo "=============================================================================="
    echo "$1"
    echo "=============================================================================="
    echo -e "${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

check_requirements() {
    print_header "Checking Requirements"

    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker Desktop."
        exit 1
    fi
    print_success "Docker is installed"

    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose."
        exit 1
    fi
    print_success "Docker Compose is installed"

    # Check if Docker is running
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker Desktop."
        exit 1
    fi
    print_success "Docker is running"
}

setup_env_file() {
    print_header "Setting Up Environment Variables"

    if [ ! -f .env.local ]; then
        if [ -f .env.local.example ]; then
            cp .env.local.example .env.local
            print_success "Created .env.local from .env.local.example"
            print_warning "Please edit .env.local and add your API keys before continuing"
            print_warning "Press Enter to continue after editing, or Ctrl+C to exit..."
            read -r
        else
            print_error ".env.local.example not found"
            exit 1
        fi
    else
        print_success ".env.local already exists"
    fi
}

start_services() {
    print_header "Starting Docker Services"

    # Determine which profile to use
    PROFILE_FLAGS=""

    if [ "$1" == "--full" ]; then
        print_warning "Starting ALL services (this may take 10-15 minutes on first run)..."
        PROFILE_FLAGS="--profile with-ml --profile with-crawler --profile with-tools"
    elif [ "$1" == "--with-tools" ]; then
        print_warning "Starting core services with development tools..."
        PROFILE_FLAGS="--profile with-tools"
    elif [ "$1" == "--with-ml" ]; then
        print_warning "Starting core services with ML service..."
        PROFILE_FLAGS="--profile with-ml"
    else
        print_warning "Starting core services (Backend + Frontend + Databases)..."
        print_warning "This may take 5-10 minutes on first run..."
    fi

    # Pull images first (faster feedback)
    echo ""
    echo "Pulling Docker images..."
    docker-compose -f docker-compose.dev.yml $PROFILE_FLAGS pull

    # Build and start services
    echo ""
    echo "Building and starting services..."
    docker-compose -f docker-compose.dev.yml $PROFILE_FLAGS up -d --build

    print_success "Services started"
}

wait_for_services() {
    print_header "Waiting for Services to be Ready"

    echo "This may take 2-3 minutes..."
    sleep 10

    # Wait for PostgreSQL
    echo -n "Waiting for PostgreSQL..."
    until docker exec seo-dev-postgres pg_isready -U seo_user -d seo_platform > /dev/null 2>&1; do
        echo -n "."
        sleep 2
    done
    echo " ✓"

    # Wait for MongoDB
    echo -n "Waiting for MongoDB..."
    until docker exec seo-dev-mongodb mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; do
        echo -n "."
        sleep 2
    done
    echo " ✓"

    # Wait for Redis
    echo -n "Waiting for Redis..."
    until docker exec seo-dev-redis redis-cli -a dev_password_123 ping > /dev/null 2>&1; do
        echo -n "."
        sleep 2
    done
    echo " ✓"

    # Wait for Backend
    echo -n "Waiting for Backend API..."
    until curl -f http://localhost:3000/health > /dev/null 2>&1; do
        echo -n "."
        sleep 3
    done
    echo " ✓"

    # Wait for Frontend
    echo -n "Waiting for Frontend..."
    until curl -f http://localhost:3001 > /dev/null 2>&1; do
        echo -n "."
        sleep 3
    done
    echo " ✓"

    print_success "All services are ready!"
}

run_migrations() {
    print_header "Running Database Migrations"

    # Run backend migrations
    echo "Running backend database migrations..."
    docker exec seo-dev-backend npm run migration:run || true

    print_success "Migrations completed"
}

seed_database() {
    print_header "Seeding Database (Optional)"

    echo "Do you want to seed the database with test data? (y/n)"
    read -r response

    if [[ "$response" =~ ^[Yy]$ ]]; then
        echo "Seeding database..."
        docker exec seo-dev-backend npm run seed || true
        print_success "Database seeded"
    else
        print_warning "Skipping database seeding"
    fi
}

show_access_info() {
    print_header "Setup Complete! 🎉"

    echo ""
    echo -e "${GREEN}Your SEO Intelligence Platform is now running!${NC}"
    echo ""
    echo "Access the application:"
    echo "  Frontend:        ${BLUE}http://localhost:3001${NC}"
    echo "  Backend API:     ${BLUE}http://localhost:3000${NC}"
    echo "  API Docs:        ${BLUE}http://localhost:3000/api/docs${NC}"
    echo "  GraphQL:         ${BLUE}http://localhost:3000/graphql${NC}"
    echo ""
    echo "Development Tools:"
    echo "  PgAdmin:         ${BLUE}http://localhost:5050${NC} (if --with-tools was used)"
    echo "  Mongo Express:   ${BLUE}http://localhost:8081${NC} (if --with-tools was used)"
    echo "  Redis Commander: ${BLUE}http://localhost:8082${NC} (if --with-tools was used)"
    echo ""
    echo "Database Connections:"
    echo "  PostgreSQL:      ${BLUE}localhost:5432${NC} (user: seo_user, pass: dev_password_123)"
    echo "  MongoDB:         ${BLUE}localhost:27017${NC} (user: admin, pass: dev_password_123)"
    echo "  Redis:           ${BLUE}localhost:6379${NC} (pass: dev_password_123)"
    echo ""
    echo "Useful Commands:"
    echo "  View logs:       ${YELLOW}docker-compose -f docker-compose.dev.yml logs -f [service]${NC}"
    echo "  Stop services:   ${YELLOW}docker-compose -f docker-compose.dev.yml down${NC}"
    echo "  Restart service: ${YELLOW}docker-compose -f docker-compose.dev.yml restart [service]${NC}"
    echo ""
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "  1. Edit ${BLUE}.env.local${NC} and add your API keys (Google, Stripe, etc.)"
    echo "  2. Restart services: ${YELLOW}docker-compose -f docker-compose.dev.yml restart backend${NC}"
    echo "  3. Create your first user account in the frontend"
    echo ""
}

clean_everything() {
    print_header "Cleaning Everything"

    echo -e "${RED}WARNING: This will delete all Docker containers, volumes, and data!${NC}"
    echo "Are you sure? (type 'yes' to confirm)"
    read -r response

    if [ "$response" != "yes" ]; then
        print_warning "Clean cancelled"
        exit 0
    fi

    echo "Stopping and removing all containers..."
    docker-compose -f docker-compose.dev.yml --profile with-ml --profile with-crawler --profile with-tools down -v

    echo "Removing Docker volumes..."
    docker volume rm seo_dev_postgres_data 2>/dev/null || true
    docker volume rm seo_dev_mongodb_data 2>/dev/null || true
    docker volume rm seo_dev_redis_data 2>/dev/null || true
    docker volume rm seo_dev_ml_models 2>/dev/null || true
    docker volume rm seo_dev_pgadmin_data 2>/dev/null || true
    docker volume rm seo_dev_zookeeper_data 2>/dev/null || true

    print_success "Everything cleaned!"
    echo "You can now run ./setup-local.sh to start fresh"
}

# Main execution
main() {
    if [ "$1" == "--clean" ]; then
        clean_everything
        exit 0
    fi

    check_requirements
    setup_env_file
    start_services "$1"
    wait_for_services
    run_migrations
    seed_database
    show_access_info
}

# Run main function
main "$@"
