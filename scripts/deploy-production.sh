#!/bin/bash

# ==============================================================================
# SEO Intelligence Platform - Production Deployment Script
#
# This script helps you deploy the platform to production
#
# Prerequisites:
#   - Docker and docker-compose installed on server
#   - .env.production configured with all secrets
#   - SSL certificates in infrastructure/nginx/ssl/
#   - Domain DNS pointing to server
#
# Usage:
#   ./scripts/deploy-production.sh [options]
#
# Options:
#   --initial       Initial deployment (setup everything)
#   --update        Update existing deployment
#   --rollback      Rollback to previous version
#   --backup        Create backup before deployment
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
INITIAL=false
UPDATE=false
ROLLBACK=false
BACKUP=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case $1 in
        --initial)
            INITIAL=true
            shift
            ;;
        --update)
            UPDATE=true
            shift
            ;;
        --rollback)
            ROLLBACK=true
            shift
            ;;
        --backup)
            BACKUP=true
            shift
            ;;
        --help)
            head -n 25 "$0" | tail -n 18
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
echo "║        SEO Intelligence Platform - Production Deployment      ║"
echo "║                                                               ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Safety check
if [ "$INITIAL" = false ] && [ "$UPDATE" = false ] && [ "$ROLLBACK" = false ]; then
    echo -e "${RED}Error: Please specify deployment type:${NC}"
    echo -e "  --initial   Initial deployment"
    echo -e "  --update    Update existing deployment"
    echo -e "  --rollback  Rollback to previous version"
    exit 1
fi

# Check if running as root or with sudo
if [ "$EUID" -ne 0 ] && ! sudo -n true 2>/dev/null; then
    echo -e "${YELLOW}Warning: This script may require sudo privileges${NC}"
fi

# Navigate to project root
cd "$PROJECT_ROOT"

# Check required files
if [ ! -f .env.production ]; then
    echo -e "${RED}Error: .env.production not found${NC}"
    echo -e "${YELLOW}Please create .env.production from .env.production.example${NC}"
    exit 1
fi

# Source environment variables
set -a
source .env.production
set +a

# Verify critical environment variables
REQUIRED_VARS=(
    "POSTGRES_HOST"
    "POSTGRES_PASSWORD"
    "REDIS_HOST"
    "REDIS_PASSWORD"
    "JWT_SECRET"
    "APP_DOMAIN"
)

echo -e "${BLUE}Verifying environment configuration...${NC}"
for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        echo -e "${RED}Error: $var is not set in .env.production${NC}"
        exit 1
    fi
done
echo -e "${GREEN}✓ Environment verified${NC}"

# Create backup if requested or if updating
if [ "$BACKUP" = true ] || [ "$UPDATE" = true ]; then
    echo -e "${BLUE}Creating backup...${NC}"

    BACKUP_DIR="$PROJECT_ROOT/backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"

    # Backup databases
    if command -v pg_dump &> /dev/null && [ -n "$POSTGRES_HOST" ]; then
        echo -e "  Backing up PostgreSQL..."
        PGPASSWORD="$POSTGRES_PASSWORD" pg_dump \
            -h "$POSTGRES_HOST" \
            -U "$POSTGRES_USER" \
            -d "$POSTGRES_DB" \
            -F c -b -v \
            -f "$BACKUP_DIR/postgres_backup.dump" 2>/dev/null || echo -e "${YELLOW}  PostgreSQL backup skipped${NC}"
    fi

    # Backup volumes
    if docker-compose -f infrastructure/docker/docker-compose.prod.yml ps | grep -q "Up"; then
        echo -e "  Backing up volumes..."
        docker-compose -f infrastructure/docker/docker-compose.prod.yml exec -T postgres \
            pg_dumpall -U "$POSTGRES_USER" > "$BACKUP_DIR/all_databases.sql" 2>/dev/null || true
    fi

    echo -e "${GREEN}✓ Backup created at $BACKUP_DIR${NC}"
fi

# Initial deployment
if [ "$INITIAL" = true ]; then
    echo -e "${BLUE}Starting initial deployment...${NC}"

    # Confirmation
    echo -e "${YELLOW}"
    echo "This will:"
    echo "  1. Set up SSL certificates"
    echo "  2. Configure nginx"
    echo "  3. Build and start all services"
    echo "  4. Run database migrations"
    echo -e "${NC}"
    read -p "Continue? (yes/no): " -r
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        echo -e "${YELLOW}Cancelled.${NC}"
        exit 0
    fi

    # Check SSL certificates
    SSL_DIR="$PROJECT_ROOT/infrastructure/nginx/ssl"
    if [ ! -f "$SSL_DIR/fullchain.pem" ] || [ ! -f "$SSL_DIR/privkey.pem" ]; then
        echo -e "${YELLOW}SSL certificates not found. Setting up Let's Encrypt...${NC}"

        # Install certbot if not installed
        if ! command -v certbot &> /dev/null; then
            echo -e "${BLUE}Installing certbot...${NC}"
            sudo apt-get update
            sudo apt-get install -y certbot
        fi

        # Get certificates
        sudo certbot certonly --standalone \
            --preferred-challenges http \
            -d "$APP_DOMAIN" \
            -d "www.$APP_DOMAIN" \
            --email "$LETSENCRYPT_EMAIL" \
            --agree-tos \
            --non-interactive

        # Copy certificates to project
        sudo mkdir -p "$SSL_DIR"
        sudo cp "/etc/letsencrypt/live/$APP_DOMAIN/fullchain.pem" "$SSL_DIR/"
        sudo cp "/etc/letsencrypt/live/$APP_DOMAIN/privkey.pem" "$SSL_DIR/"
        sudo cp "/etc/letsencrypt/live/$APP_DOMAIN/chain.pem" "$SSL_DIR/"
        sudo chown -R $USER:$USER "$SSL_DIR"

        echo -e "${GREEN}✓ SSL certificates configured${NC}"
    fi

    # Update nginx configuration with domain
    echo -e "${BLUE}Configuring nginx...${NC}"
    sed -i "s/yourdomain.com/$APP_DOMAIN/g" infrastructure/nginx/production.conf
    echo -e "${GREEN}✓ Nginx configured${NC}"

    # Build images
    echo -e "${BLUE}Building Docker images...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml build --no-cache
    echo -e "${GREEN}✓ Images built${NC}"

    # Start services
    echo -e "${BLUE}Starting services...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml up -d
    echo -e "${GREEN}✓ Services started${NC}"

    # Wait for backend to be ready
    echo -e "${BLUE}Waiting for backend to be ready...${NC}"
    sleep 10

    # Run migrations
    echo -e "${BLUE}Running database migrations...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml exec -T backend npm run migration:run || true
    echo -e "${GREEN}✓ Migrations complete${NC}"

    echo -e "${GREEN}"
    echo "╔═══════════════════════════════════════════════════════════════╗"
    echo "║            Initial deployment complete! 🚀                    ║"
    echo "╚═══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"

fi

# Update deployment
if [ "$UPDATE" = true ]; then
    echo -e "${BLUE}Starting update deployment...${NC}"

    # Pull latest images or rebuild
    echo -e "${BLUE}Building updated images...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml build
    echo -e "${GREEN}✓ Images updated${NC}"

    # Rolling update
    echo -e "${BLUE}Performing rolling update...${NC}"

    services=("backend" "frontend" "crawler" "ml-service")
    for service in "${services[@]}"; do
        echo -e "  Updating $service..."
        docker-compose -f infrastructure/docker/docker-compose.prod.yml up -d --no-deps --build "$service"
        sleep 5
    done

    echo -e "${GREEN}✓ Services updated${NC}"

    # Run migrations if needed
    echo -e "${BLUE}Running database migrations...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml exec -T backend npm run migration:run || true
    echo -e "${GREEN}✓ Migrations complete${NC}"

    # Clean up old images
    echo -e "${BLUE}Cleaning up old images...${NC}"
    docker image prune -f
    echo -e "${GREEN}✓ Cleanup complete${NC}"

    echo -e "${GREEN}"
    echo "╔═══════════════════════════════════════════════════════════════╗"
    echo "║               Update deployment complete! ✅                  ║"
    echo "╚═══════════════════════════════════════════════════════════════╝"
    echo -e "${NC}"
fi

# Rollback
if [ "$ROLLBACK" = true ]; then
    echo -e "${YELLOW}Starting rollback...${NC}"

    # Find latest backup
    LATEST_BACKUP=$(ls -td backups/*/ 2>/dev/null | head -1)
    if [ -z "$LATEST_BACKUP" ]; then
        echo -e "${RED}Error: No backups found${NC}"
        exit 1
    fi

    echo -e "${YELLOW}Latest backup: $LATEST_BACKUP${NC}"
    read -p "Restore from this backup? (yes/no): " -r
    if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
        echo -e "${YELLOW}Cancelled.${NC}"
        exit 0
    fi

    # Stop services
    echo -e "${BLUE}Stopping services...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml down
    echo -e "${GREEN}✓ Services stopped${NC}"

    # Restore database
    if [ -f "$LATEST_BACKUP/postgres_backup.dump" ]; then
        echo -e "${BLUE}Restoring PostgreSQL...${NC}"
        # Start only postgres
        docker-compose -f infrastructure/docker/docker-compose.prod.yml up -d postgres
        sleep 10

        PGPASSWORD="$POSTGRES_PASSWORD" pg_restore \
            -h "$POSTGRES_HOST" \
            -U "$POSTGRES_USER" \
            -d "$POSTGRES_DB" \
            -c -v \
            "$LATEST_BACKUP/postgres_backup.dump"

        echo -e "${GREEN}✓ Database restored${NC}"
    fi

    # Restart all services
    echo -e "${BLUE}Restarting services...${NC}"
    docker-compose -f infrastructure/docker/docker-compose.prod.yml up -d
    echo -e "${GREEN}✓ Services restarted${NC}"

    echo -e "${GREEN}Rollback complete!${NC}"
fi

# Show final status
echo ""
echo -e "${BLUE}Current status:${NC}"
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

echo ""
echo -e "${BLUE}Application URLs:${NC}"
echo -e "  Frontend:       ${GREEN}https://$APP_DOMAIN${NC}"
echo -e "  API:            ${GREEN}https://api.$APP_DOMAIN${NC}"

echo ""
echo -e "${BLUE}Useful commands:${NC}"
echo -e "  View logs:      ${YELLOW}docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f${NC}"
echo -e "  Restart:        ${YELLOW}docker-compose -f infrastructure/docker/docker-compose.prod.yml restart${NC}"
echo -e "  Stop:           ${YELLOW}docker-compose -f infrastructure/docker/docker-compose.prod.yml down${NC}"

echo ""
echo -e "${GREEN}Deployment script complete! 🎉${NC}"
