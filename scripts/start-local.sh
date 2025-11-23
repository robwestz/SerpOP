#!/bin/bash

# ==============================================================================
# SEO Intelligence Platform - Local Development Startup Script
#
# This script helps you start the complete platform locally
#
# Usage:
#   ./scripts/start-local.sh [options]
#
# Options:
#   --with-tools    Start with development tools (Adminer, Mongo Express, etc.)
#   --build         Force rebuild of all containers
#   --fresh         Fresh start (remove all volumes and start from scratch)
#   --help          Show this help message
# ==============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Default options
WITH_TOOLS=false
BUILD=false
FRESH=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --with-tools)
            WITH_TOOLS=true
            shift
            ;;
        --build)
            BUILD=true
            shift
            ;;
        --fresh)
            FRESH=true
            shift
            ;;
        --help)
            head -n 20 "$0" | tail -n 15
            exit 0
            ;;
        *)
            echo -e "${RED}Unknown option: $1${NC}"
            exit 1
            ;;
    esac
done

# Banner
echo -e "${BLUE}"
echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║                                                               ║"
echo "║        SEO Intelligence Platform - Local Development         ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}Error: Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}Error: docker-compose is not installed.${NC}"
    exit 1
fi

# Navigate to project root
cd "$PROJECT_ROOT"

# Check if .env.local exists, if not copy from example
if [ ! -f .env.local ]; then
    echo -e "${YELLOW}Creating .env.local from example...${NC}"
    if [ -f .env.local.example ]; then
        cp .env.local.example .env.local
        echo -e "${GREEN}✓ Created .env.local${NC}"
        echo -e "${YELLOW}  Please review and update .env.local with your configuration${NC}"
    else
        echo -e "${RED}Error: .env.local.example not found${NC}"
        exit 1
    fi
fi

# Fresh start - remove all volumes
if [ "$FRESH" = true ]; then
    echo -e "${YELLOW}Fresh start requested - removing all volumes...${NC}"
    read -p "This will DELETE all data. Are you sure? (yes/no): " -r
    if [[ $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        docker-compose -f docker-compose.local.yml down -v
        echo -e "${GREEN}✓ Volumes removed${NC}"
    else
        echo -e "${YELLOW}Cancelled.${NC}"
        exit 0
    fi
fi

# Build containers if requested
if [ "$BUILD" = true ]; then
    echo -e "${BLUE}Building containers...${NC}"
    docker-compose -f docker-compose.local.yml build --no-cache
    echo -e "${GREEN}✓ Build complete${NC}"
fi

# Prepare docker-compose command
COMPOSE_CMD="docker-compose -f docker-compose.local.yml"

# Add profile for development tools
if [ "$WITH_TOOLS" = true ]; then
    COMPOSE_CMD="$COMPOSE_CMD --profile tools"
    echo -e "${BLUE}Starting with development tools...${NC}"
fi

# Start the platform
echo -e "${BLUE}Starting SEO Intelligence Platform...${NC}"
$COMPOSE_CMD up -d

# Wait for services to be healthy
echo -e "${BLUE}Waiting for services to be ready...${NC}"
sleep 5

# Check service health
echo -e "${BLUE}Checking service health...${NC}"

declare -a services=("postgres" "mongodb" "redis" "elasticsearch" "kafka")
for service in "${services[@]}"; do
    echo -n "  Checking $service... "

    max_attempts=30
    attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if docker-compose -f docker-compose.local.yml ps "$service" | grep -q "healthy"; then
            echo -e "${GREEN}✓${NC}"
            break
        fi

        attempt=$((attempt + 1))
        if [ $attempt -eq $max_attempts ]; then
            echo -e "${RED}✗ (timeout)${NC}"
        else
            sleep 2
        fi
    done
done

# Show status
echo ""
echo -e "${GREEN}╔═══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║                     Platform is running!                      ║${NC}"
echo -e "${GREEN}╚═══════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}Services:${NC}"
echo -e "  Frontend:       ${GREEN}http://localhost:3001${NC}"
echo -e "  Backend API:    ${GREEN}http://localhost:3000/api/v1${NC}"
echo -e "  API Docs:       ${GREEN}http://localhost:3000/api/docs${NC}"
echo -e "  Nginx Proxy:    ${GREEN}http://localhost${NC}"
echo ""
echo -e "${BLUE}Infrastructure:${NC}"
echo -e "  PostgreSQL:     ${GREEN}localhost:5432${NC}"
echo -e "  MongoDB:        ${GREEN}localhost:27017${NC}"
echo -e "  Redis:          ${GREEN}localhost:6379${NC}"
echo -e "  Elasticsearch:  ${GREEN}http://localhost:9200${NC}"
echo -e "  Kafka:          ${GREEN}localhost:29092${NC}"
echo ""

if [ "$WITH_TOOLS" = true ]; then
    echo -e "${BLUE}Development Tools:${NC}"
    echo -e "  Adminer (DB):   ${GREEN}http://localhost:8082${NC}"
    echo -e "  Mongo Express:  ${GREEN}http://localhost:8083${NC}"
    echo -e "  Redis Cmd:      ${GREEN}http://localhost:8084${NC}"
    echo -e "  Kafka UI:       ${GREEN}http://localhost:8085${NC}"
    echo ""
fi

echo -e "${BLUE}Commands:${NC}"
echo -e "  View logs:      ${YELLOW}docker-compose -f docker-compose.local.yml logs -f${NC}"
echo -e "  Stop platform:  ${YELLOW}docker-compose -f docker-compose.local.yml down${NC}"
echo -e "  Restart:        ${YELLOW}docker-compose -f docker-compose.local.yml restart${NC}"
echo ""
echo -e "${GREEN}Happy coding! 🚀${NC}"
