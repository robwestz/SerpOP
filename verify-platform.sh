#!/bin/bash

# ==============================================================================
# SEO Intelligence Platform - Platform Verification Script
# ==============================================================================
#
# This script verifies that the entire platform is running correctly.
# It tests all services, APIs, and integrations.
#
# Usage:
#   ./verify-platform.sh              # Run all checks
#   ./verify-platform.sh --quick      # Only critical checks
#   ./verify-platform.sh --verbose    # Detailed output
#
# ==============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
VERBOSE=false
QUICK=false

# Parse arguments
for arg in "$@"; do
  case $arg in
    --verbose)
      VERBOSE=true
      ;;
    --quick)
      QUICK=true
      ;;
  esac
done

# Track results
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0

# Functions
print_header() {
    echo -e "${BLUE}"
    echo "=============================================================================="
    echo "$1"
    echo "=============================================================================="
    echo -e "${NC}"
}

print_section() {
    echo -e "${CYAN}"
    echo "──────────────────────────────────────────────────────────────────────────────"
    echo "  $1"
    echo "──────────────────────────────────────────────────────────────────────────────"
    echo -e "${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
    PASSED_CHECKS=$((PASSED_CHECKS + 1))
}

print_failure() {
    echo -e "${RED}✗ $1${NC}"
    FAILED_CHECKS=$((FAILED_CHECKS + 1))
}

print_info() {
    if [ "$VERBOSE" = true ]; then
        echo -e "${YELLOW}  ℹ $1${NC}"
    fi
}

check_service() {
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
    local service_name=$1
    local url=$2
    local expected_status=${3:-200}

    echo -n "Checking $service_name... "

    if curl -f -s -o /dev/null -w "%{http_code}" "$url" | grep -q "$expected_status"; then
        print_success "$service_name is responding"
        if [ "$VERBOSE" = true ]; then
            print_info "URL: $url"
            print_info "Status: $expected_status"
        fi
        return 0
    else
        print_failure "$service_name is not responding"
        if [ "$VERBOSE" = true ]; then
            print_info "URL: $url"
            print_info "Expected: $expected_status"
        fi
        return 1
    fi
}

check_docker_service() {
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
    local container_name=$1

    echo -n "Checking Docker container $container_name... "

    if docker ps | grep -q "$container_name"; then
        local status=$(docker inspect -f '{{.State.Health.Status}}' "$container_name" 2>/dev/null || echo "unknown")

        if [ "$status" = "healthy" ] || [ "$status" = "unknown" ]; then
            print_success "$container_name is running"
            if [ "$VERBOSE" = true ]; then
                print_info "Health status: $status"
            fi
            return 0
        else
            print_failure "$container_name is unhealthy (status: $status)"
            return 1
        fi
    else
        print_failure "$container_name is not running"
        return 1
    fi
}

check_database() {
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
    local db_type=$1
    local container=$2
    local command=$3

    echo -n "Checking $db_type database... "

    if docker exec "$container" sh -c "$command" > /dev/null 2>&1; then
        print_success "$db_type database is accessible"
        return 0
    else
        print_failure "$db_type database is not accessible"
        return 1
    fi
}

check_api_endpoint() {
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
    local endpoint_name=$1
    local url=$2
    local expected_pattern=$3

    echo -n "Checking API endpoint $endpoint_name... "

    local response=$(curl -s "$url")

    if echo "$response" | grep -q "$expected_pattern"; then
        print_success "$endpoint_name returns expected data"
        if [ "$VERBOSE" = true ]; then
            print_info "Response contains: $expected_pattern"
        fi
        return 0
    else
        print_failure "$endpoint_name does not return expected data"
        if [ "$VERBOSE" = true ]; then
            print_info "Response: ${response:0:100}..."
        fi
        return 1
    fi
}

# Main verification
main() {
    print_header "SEO Intelligence Platform - Verification"

    echo "Starting platform verification..."
    echo "Quick mode: $QUICK"
    echo "Verbose mode: $VERBOSE"
    echo ""

    # 1. Check Docker Services
    print_section "1. Docker Services"

    check_docker_service "seo-dev-postgres"
    check_docker_service "seo-dev-mongodb"
    check_docker_service "seo-dev-redis"
    check_docker_service "seo-dev-backend"
    check_docker_service "seo-dev-frontend"

    if [ "$QUICK" = false ]; then
        # Check optional services if they're running
        docker ps | grep -q "seo-dev-ml-service" && check_docker_service "seo-dev-ml-service"
        docker ps | grep -q "seo-dev-crawler" && check_docker_service "seo-dev-crawler"
        docker ps | grep -q "seo-dev-kafka" && check_docker_service "seo-dev-kafka"
    fi

    # 2. Check Databases
    print_section "2. Database Connectivity"

    check_database "PostgreSQL" "seo-dev-postgres" "pg_isready -U seo_user"
    check_database "MongoDB" "seo-dev-mongodb" "mongosh --eval 'db.adminCommand({ping:1})' --quiet"
    check_database "Redis" "seo-dev-redis" "redis-cli -a dev_password_123 ping"

    # 3. Check Application Services
    print_section "3. Application Services"

    check_service "Backend Health Check" "http://localhost:3000/health"
    check_service "Frontend" "http://localhost:3001"

    if [ "$QUICK" = false ]; then
        check_service "Backend API Docs" "http://localhost:3000/api/docs"
        check_service "GraphQL Endpoint" "http://localhost:3000/graphql"

        # Check ML service if running
        if docker ps | grep -q "seo-dev-ml-service"; then
            check_service "ML Service Health" "http://localhost:8000/health"
        fi
    fi

    # 4. Check API Endpoints
    print_section "4. API Endpoints"

    # Health endpoint should return status
    check_api_endpoint "Health Status" "http://localhost:3000/health" "ok\\|healthy\\|status"

    if [ "$QUICK" = false ]; then
        # Check that GraphQL playground is accessible
        check_api_endpoint "GraphQL Playground" "http://localhost:3000/graphql" "GraphQL\\|apollo\\|playground"

        # Check API documentation
        check_api_endpoint "API Documentation" "http://localhost:3000/api/docs" "swagger\\|openapi\\|api"
    fi

    # 5. Check Database Tables
    if [ "$QUICK" = false ]; then
        print_section "5. Database Schema"

        TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
        echo -n "Checking PostgreSQL tables exist... "

        local table_count=$(docker exec seo-dev-postgres psql -U seo_user -d seo_platform -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | xargs)

        if [ "$table_count" -gt 0 ]; then
            print_success "Database has $table_count tables"
        else
            print_failure "No tables found in database (run migrations?)"
        fi

        # Check for key tables
        TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
        echo -n "Checking essential tables... "

        local user_table=$(docker exec seo-dev-postgres psql -U seo_user -d seo_platform -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user';" 2>/dev/null | xargs)

        if [ "$user_table" = "1" ]; then
            print_success "Essential tables exist"
        else
            print_failure "Essential tables missing (run migrations and seed)"
        fi
    fi

    # 6. Performance Checks
    if [ "$QUICK" = false ]; then
        print_section "6. Performance Checks"

        TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
        echo -n "Checking backend response time... "

        local response_time=$(curl -o /dev/null -s -w '%{time_total}\n' http://localhost:3000/health)
        local response_ms=$(echo "$response_time * 1000" | bc)

        if (( $(echo "$response_time < 1.0" | bc -l) )); then
            print_success "Backend responds in ${response_ms}ms"
        else
            print_failure "Backend is slow (${response_ms}ms)"
        fi

        TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
        echo -n "Checking frontend response time... "

        response_time=$(curl -o /dev/null -s -w '%{time_total}\n' http://localhost:3001)
        response_ms=$(echo "$response_time * 1000" | bc)

        if (( $(echo "$response_time < 2.0" | bc -l) )); then
            print_success "Frontend responds in ${response_ms}ms"
        else
            print_failure "Frontend is slow (${response_ms}ms)"
        fi
    fi

    # 7. Integration Checks
    if [ "$QUICK" = false ]; then
        print_section "7. Integration Readiness"

        TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
        echo -n "Checking environment variables... "

        if docker exec seo-dev-backend sh -c 'test -n "$DATABASE_URL"' 2>/dev/null; then
            print_success "Environment variables are set"
        else
            print_failure "Environment variables may be missing"
        fi

        TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
        echo -n "Checking API keys configuration... "

        # Check if .env.local exists
        if [ -f ".env.local" ]; then
            print_success ".env.local file exists"
            if [ "$VERBOSE" = true ]; then
                print_info "Check .env.local for API keys (Google, Stripe, etc.)"
            fi
        else
            print_failure ".env.local file not found"
        fi
    fi

    # Summary
    print_header "Verification Summary"

    echo "Total Checks: $TOTAL_CHECKS"
    echo -e "${GREEN}Passed: $PASSED_CHECKS${NC}"
    echo -e "${RED}Failed: $FAILED_CHECKS${NC}"
    echo ""

    local pass_rate=$((PASSED_CHECKS * 100 / TOTAL_CHECKS))

    if [ $FAILED_CHECKS -eq 0 ]; then
        echo -e "${GREEN}🎉 All checks passed! Platform is ready.${NC}"
        echo ""
        echo "Next steps:"
        echo "  1. Access frontend: http://localhost:3001"
        echo "  2. Login with test account: admin@example.com / Admin123!"
        echo "  3. Start developing!"
        return 0
    elif [ $pass_rate -ge 80 ]; then
        echo -e "${YELLOW}⚠️  Most checks passed ($pass_rate%). Platform is mostly functional.${NC}"
        echo ""
        echo "Some optional services may not be running."
        echo "Core functionality should work."
        return 0
    else
        echo -e "${RED}❌ Many checks failed ($pass_rate%). Platform may not be ready.${NC}"
        echo ""
        echo "Troubleshooting:"
        echo "  1. Check Docker Desktop is running"
        echo "  2. Run: docker-compose -f docker-compose.dev.yml logs"
        echo "  3. Try: ./setup-local.sh --clean"
        return 1
    fi
}

# Run verification
main
exit_code=$?

echo ""
echo "Verification complete."

exit $exit_code
