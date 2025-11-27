#!/bin/bash

# ==============================================================================
# Health Check Script - SEO Intelligence Platform
# ==============================================================================
# Checks health of all services and displays status
# ==============================================================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║    SEO Intelligence Platform - Health Check Dashboard          ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Function to check service health
check_service() {
    local name=$1
    local url=$2
    local port=$3

    printf "%-30s" "  $name"

    if curl -s -f -m 5 "$url" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ HEALTHY${NC} (Port $port)"
        return 0
    else
        echo -e "${RED}✗ DOWN${NC} (Port $port)"
        return 1
    fi
}

# Function to check port availability
check_port() {
    local port=$1
    nc -z localhost $port 2>/dev/null
    return $?
}

total_services=0
healthy_services=0

echo -e "${YELLOW}📊 Databases:${NC}"
echo "  ───────────────────────────────────"

# PostgreSQL
((total_services++))
if check_port 5432; then
    echo -e "  %-30s${GREEN}✓ RUNNING${NC} (Port 5432)" "PostgreSQL"
    ((healthy_services++))
else
    echo -e "  %-30s${RED}✗ DOWN${NC} (Port 5432)" "PostgreSQL"
fi

# Redis
((total_services++))
if check_port 6379; then
    echo -e "  %-30s${GREEN}✓ RUNNING${NC} (Port 6379)" "Redis"
    ((healthy_services++))
else
    echo -e "  %-30s${RED}✗ DOWN${NC} (Port 6379)" "Redis"
fi

# Neo4j
((total_services++))
if check_port 7474; then
    echo -e "  %-30s${GREEN}✓ RUNNING${NC} (Port 7474)" "Neo4j"
    ((healthy_services++))
else
    echo -e "  %-30s${RED}✗ DOWN${NC} (Port 7474)" "Neo4j"
fi

echo ""
echo -e "${YELLOW}🎨 Frontend & Backend:${NC}"
echo "  ───────────────────────────────────"

# Frontend
((total_services++))
if check_service "Frontend (Next.js)" "http://localhost:3000" "3000"; then
    ((healthy_services++))
fi

# Backend
((total_services++))
if check_service "Backend (NestJS)" "http://localhost:4000/health" "4000"; then
    ((healthy_services++))
fi

echo ""
echo -e "${YELLOW}🤖 Microservices:${NC}"
echo "  ───────────────────────────────────"

# BACOWR
((total_services++))
if check_service "BACOWR" "http://localhost:8001/health" "8001"; then
    ((healthy_services++))
fi

# SEI-X
((total_services++))
if check_service "SEI-X" "http://localhost:8000/health" "8000"; then
    ((healthy_services++))
fi

# QC Validator
((total_services++))
if check_service "QC Validator" "http://localhost:8002/health" "8002"; then
    ((healthy_services++))
fi

# Link Planner
((total_services++))
if check_service "Link Planner" "http://localhost:8003/health" "8003"; then
    ((healthy_services++))
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"

# Calculate percentage
percentage=$((healthy_services * 100 / total_services))

# Display summary
if [ $healthy_services -eq $total_services ]; then
    echo -e "${GREEN}✓ ALL SYSTEMS OPERATIONAL${NC}"
    echo -e "  Status: ${GREEN}$healthy_services/$total_services services healthy${NC} (${GREEN}$percentage%${NC})"
elif [ $healthy_services -gt $((total_services / 2)) ]; then
    echo -e "${YELLOW}⚠ PARTIALLY OPERATIONAL${NC}"
    echo -e "  Status: ${YELLOW}$healthy_services/$total_services services healthy${NC} (${YELLOW}$percentage%${NC})"
else
    echo -e "${RED}✗ SYSTEM DOWN${NC}"
    echo -e "  Status: ${RED}$healthy_services/$total_services services healthy${NC} (${RED}$percentage%${NC})"
fi

echo -e "${BLUE}═══════════════════════════════════════════════════════════════${NC}"
echo ""

# Service details
echo -e "${BLUE}📍 Service URLs:${NC}"
echo "  Frontend:       http://localhost:3000"
echo "  Backend API:    http://localhost:4000"
echo "  BACOWR Docs:    http://localhost:8001/docs"
echo "  SEI-X Docs:     http://localhost:8000/docs"
echo "  QC Docs:        http://localhost:8002/docs"
echo "  Link Plan Docs: http://localhost:8003/docs"
echo "  Neo4j Browser:  http://localhost:7474"
echo ""

# Exit with error if not all services are healthy
if [ $healthy_services -ne $total_services ]; then
    exit 1
fi

exit 0
