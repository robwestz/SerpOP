#!/usr/bin/env python3
"""
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   🚀 SEO INTELLIGENCE PLATFORM - BOOTSTRAP ORCHESTRATOR 🚀                   ║
║                                                                              ║
║   ETT SCRIPT FÖR ATT:                                                        ║
║   1. Scaffolda hela projektstrukturen                                        ║
║   2. Installera alla dependencies                                            ║
║   3. Starta lokala databaser                                                 ║
║   4. Konfigurera PyCharm                                                     ║
║   5. Deploya till Azure                                                      ║
║                                                                              ║
║   ANVÄNDNING:                                                                ║
║   python bootstrap.py init      # Första setup                               ║
║   python bootstrap.py dev       # Starta development                         ║
║   python bootstrap.py deploy    # Deploya till Azure                         ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
"""

import os
import sys
import json
import shutil
import asyncio
import subprocess
from pathlib import Path
from typing import List, Dict, Any, Optional
from dataclasses import dataclass
from enum import Enum

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

@dataclass
class ServiceConfig:
    """Configuration för en service."""
    name: str
    type: str  # "python" | "node"
    path: str
    port: int
    dockerfile: str
    dependencies: List[str]

SERVICES: List[ServiceConfig] = [
    ServiceConfig(
        name="backend",
        type="node",
        path="backend",
        port=3000,
        dockerfile="backend/Dockerfile",
        dependencies=[]
    ),
    ServiceConfig(
        name="frontend",
        type="node",
        path="frontend",
        port=3001,
        dockerfile="frontend/Dockerfile",
        dependencies=["backend"]
    ),
    ServiceConfig(
        name="bacowr",
        type="python",
        path="services/bacowr",
        port=8001,
        dockerfile="services/bacowr/Dockerfile",
        dependencies=[]
    ),
    ServiceConfig(
        name="sei-x",
        type="python",
        path="services/sei-x",
        port=8002,
        dockerfile="services/sei-x/Dockerfile",
        dependencies=["bacowr"]
    ),
    ServiceConfig(
        name="ml-service",
        type="python",
        path="services/ml-service",
        port=8003,
        dockerfile="services/ml-service/Dockerfile",
        dependencies=[]
    ),
]

AZURE_CONFIG = {
    "subscription": None,  # Set via env or prompt
    "resource_group": "seo-platform-rg",
    "location": "westeurope",
    "container_registry": "seoplatform",
}

# ═══════════════════════════════════════════════════════════════════════════════
# UTILITIES
# ═══════════════════════════════════════════════════════════════════════════════

class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    END = '\033[0m'
    BOLD = '\033[1m'

def print_header(text: str):
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'═' * 60}{Colors.END}")
    print(f"{Colors.HEADER}{Colors.BOLD}  {text}{Colors.END}")
    print(f"{Colors.HEADER}{Colors.BOLD}{'═' * 60}{Colors.END}\n")

def print_step(text: str):
    print(f"{Colors.CYAN}▶ {text}{Colors.END}")

def print_success(text: str):
    print(f"{Colors.GREEN}✓ {text}{Colors.END}")

def print_error(text: str):
    print(f"{Colors.RED}✗ {text}{Colors.END}")

def print_warning(text: str):
    print(f"{Colors.YELLOW}⚠ {text}{Colors.END}")

def run_command(cmd: str, cwd: Optional[str] = None, env: Optional[Dict] = None) -> bool:
    """Run a shell command."""
    try:
        full_env = {**os.environ, **(env or {})}
        result = subprocess.run(
            cmd,
            shell=True,
            cwd=cwd,
            env=full_env,
            capture_output=True,
            text=True
        )
        if result.returncode != 0:
            print_error(f"Command failed: {cmd}")
            print(result.stderr)
            return False
        return True
    except Exception as e:
        print_error(f"Exception running command: {e}")
        return False

def check_prerequisites() -> bool:
    """Check required tools are installed."""
    print_header("Checking Prerequisites")
    
    required = [
        ("docker", "Docker is required"),
        ("docker-compose", "Docker Compose is required"),
        ("node", "Node.js is required"),
        ("python3", "Python 3 is required"),
        ("poetry", "Poetry is required (pip install poetry)"),
    ]
    
    all_good = True
    for cmd, msg in required:
        if shutil.which(cmd):
            print_success(f"{cmd} found")
        else:
            print_error(f"{msg}")
            all_good = False
    
    # Optional but recommended
    optional = [
        ("az", "Azure CLI (for deployment)"),
        ("turbo", "Turborepo (for monorepo orchestration)"),
    ]
    
    for cmd, msg in optional:
        if shutil.which(cmd):
            print_success(f"{cmd} found")
        else:
            print_warning(f"{msg} not found (optional)")
    
    return all_good

# ═══════════════════════════════════════════════════════════════════════════════
# PROJECT STRUCTURE
# ═══════════════════════════════════════════════════════════════════════════════

PROJECT_STRUCTURE = """
seo-intelligence-platform/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
├── backend/                    # NestJS API
│   ├── src/
│   ├── prisma/
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
├── frontend/                   # Next.js
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── package.json
├── services/
│   ├── bacowr/                # Python - Claude API + APEX
│   │   ├── src/
│   │   │   └── bacowr/
│   │   │       ├── __init__.py
│   │   │       ├── main.py
│   │   │       └── core/
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── pyproject.toml
│   ├── sei-x/                 # Python - Semantic Engine
│   │   ├── src/
│   │   ├── tests/
│   │   ├── Dockerfile
│   │   └── pyproject.toml
│   └── ml-service/            # Python - ML Models
│       ├── src/
│       ├── models/
│       ├── tests/
│       ├── Dockerfile
│       └── pyproject.toml
├── shared/
│   ├── python/                # Shared Python utilities
│   │   ├── seo_shared/
│   │   └── pyproject.toml
│   └── typescript/            # Shared TS types
│       └── src/
├── infra/                     # Azure Infrastructure
│   ├── main.bicep
│   └── modules/
├── scripts/
│   ├── seed.py
│   └── migrate.sh
├── docker-compose.yml         # Full stack
├── docker-compose.dev.yml     # Dev databases only
├── turbo.json                 # Monorepo orchestration
├── .env.example
└── bootstrap.py               # This file
"""

def create_project_structure(root: Path):
    """Create the full project structure."""
    print_header("Creating Project Structure")
    
    directories = [
        ".github/workflows",
        "backend/src",
        "backend/prisma",
        "frontend/src",
        "frontend/public",
        "services/bacowr/src/bacowr/core",
        "services/bacowr/tests",
        "services/sei-x/src/seix/core",
        "services/sei-x/tests",
        "services/ml-service/src/ml_service",
        "services/ml-service/models",
        "services/ml-service/tests",
        "shared/python/seo_shared",
        "shared/typescript/src",
        "infra/modules",
        "scripts",
    ]
    
    for dir_path in directories:
        full_path = root / dir_path
        full_path.mkdir(parents=True, exist_ok=True)
        print_step(f"Created {dir_path}")
    
    print_success("Project structure created")

# ═══════════════════════════════════════════════════════════════════════════════
# FILE GENERATORS
# ═══════════════════════════════════════════════════════════════════════════════

def generate_docker_compose_dev(root: Path):
    """Generate docker-compose.dev.yml for local databases."""
    content = '''version: '3.8'

# Development databases only - services run locally for debugging

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: seo_platform
      POSTGRES_USER: dev
      POSTGRES_PASSWORD: devpassword
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dev -d seo_platform"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 5

  neo4j:
    image: neo4j:5-community
    environment:
      NEO4J_AUTH: neo4j/devpassword
      NEO4J_PLUGINS: '["apoc"]'
    ports:
      - "7474:7474"
      - "7687:7687"
    volumes:
      - neo4j_data:/data

  mongo:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    depends_on:
      - zookeeper
    ports:
      - "9092:9092"
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_AUTO_CREATE_TOPICS_ENABLE: "true"

  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

volumes:
  postgres_data:
  neo4j_data:
  mongo_data:
'''
    (root / "docker-compose.dev.yml").write_text(content)
    print_success("Generated docker-compose.dev.yml")

def generate_turbo_json(root: Path):
    """Generate turbo.json for monorepo orchestration."""
    content = {
        "$schema": "https://turbo.build/schema.json",
        "globalDependencies": [".env"],
        "pipeline": {
            "build": {
                "dependsOn": ["^build"],
                "outputs": ["dist/**", ".next/**", "build/**"]
            },
            "dev": {
                "cache": False,
                "persistent": True
            },
            "test": {
                "dependsOn": ["build"],
                "inputs": ["src/**", "tests/**"]
            },
            "lint": {
                "inputs": ["src/**"]
            },
            "type-check": {
                "dependsOn": ["^build"]
            }
        }
    }
    (root / "turbo.json").write_text(json.dumps(content, indent=2))
    print_success("Generated turbo.json")

def generate_env_example(root: Path):
    """Generate .env.example."""
    content = '''# Database
DATABASE_URL=postgresql://dev:devpassword@localhost:5432/seo_platform
REDIS_URL=redis://localhost:6379
MONGODB_URL=mongodb://localhost:27017/seo_platform
NEO4J_URL=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=devpassword

# Kafka
KAFKA_BROKERS=localhost:9092

# API Keys (get your own)
ANTHROPIC_API_KEY=sk-ant-xxx
OPENAI_API_KEY=sk-xxx

# JWT
JWT_SECRET=your-super-secret-key-change-in-production

# Service URLs (for inter-service communication)
BACOWR_URL=http://localhost:8001
SEIX_URL=http://localhost:8002
ML_SERVICE_URL=http://localhost:8003
BACKEND_URL=http://localhost:3000

# Azure (for deployment)
AZURE_SUBSCRIPTION_ID=
AZURE_RESOURCE_GROUP=seo-platform-rg
AZURE_CONTAINER_REGISTRY=seoplatform.azurecr.io
'''
    (root / ".env.example").write_text(content)
    (root / ".env").write_text(content)  # Also create .env
    print_success("Generated .env.example and .env")

def generate_python_service(root: Path, service_name: str, port: int):
    """Generate a Python service scaffold."""
    service_path = root / f"services/{service_name}"
    
    # pyproject.toml
    pyproject = f'''[tool.poetry]
name = "{service_name}"
version = "0.1.0"
description = "SEO Platform - {service_name.upper()} Service"
packages = [{{include = "{service_name.replace('-', '_')}", from = "src"}}]

[tool.poetry.dependencies]
python = "^3.11"
fastapi = "^0.109.0"
uvicorn = {{extras = ["standard"], version = "^0.27.0"}}
pydantic = "^2.0"
pydantic-settings = "^2.0"
httpx = "^0.26.0"
redis = "^5.0"
opentelemetry-api = "^1.22"
opentelemetry-sdk = "^1.22"
opentelemetry-exporter-otlp = "^1.22"

[tool.poetry.group.dev.dependencies]
pytest = "^8.0"
pytest-asyncio = "^0.23"
pytest-cov = "^4.0"
black = "^24.0"
ruff = "^0.2"
mypy = "^1.0"

[build-system]
requires = ["poetry-core"]
build-backend = "poetry.core.masonry.api"

[tool.black]
line-length = 100
target-version = ["py311"]

[tool.ruff]
line-length = 100
target-version = "py311"

[tool.mypy]
python_version = "3.11"
strict = true
'''
    (service_path / "pyproject.toml").write_text(pyproject)
    
    # Main app
    module_name = service_name.replace("-", "_")
    main_py = f'''"""
{service_name.upper()} Service - SEO Intelligence Platform
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pydantic_settings import BaseSettings
import logging

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

class Settings(BaseSettings):
    """Service configuration."""
    service_name: str = "{service_name}"
    port: int = {port}
    debug: bool = True
    
    # External services
    redis_url: str = "redis://localhost:6379"
    
    class Config:
        env_file = ".env"

settings = Settings()

# ═══════════════════════════════════════════════════════════════════════════════
# LOGGING
# ═══════════════════════════════════════════════════════════════════════════════

logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(settings.service_name)

# ═══════════════════════════════════════════════════════════════════════════════
# LIFESPAN
# ═══════════════════════════════════════════════════════════════════════════════

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info(f"Starting {{settings.service_name}} on port {{settings.port}}")
    # Initialize connections here
    yield
    # Cleanup here
    logger.info(f"Shutting down {{settings.service_name}}")

# ═══════════════════════════════════════════════════════════════════════════════
# APP
# ═══════════════════════════════════════════════════════════════════════════════

app = FastAPI(
    title=f"{{settings.service_name.upper()}} API",
    description="SEO Intelligence Platform - {service_name.upper()} Service",
    version="0.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ═══════════════════════════════════════════════════════════════════════════════
# HEALTH CHECK
# ═══════════════════════════════════════════════════════════════════════════════

@app.get("/health")
async def health():
    """Health check endpoint."""
    return {{"status": "healthy", "service": settings.service_name}}

# ═══════════════════════════════════════════════════════════════════════════════
# API ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════════

class AnalyzeRequest(BaseModel):
    """Request model for analysis."""
    text: str
    options: dict = {{}}

class AnalyzeResponse(BaseModel):
    """Response model for analysis."""
    result: dict
    service: str

@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest):
    """Main analysis endpoint."""
    logger.info(f"Analyzing text: {{request.text[:50]}}...")
    
    # TODO: Implement actual logic
    result = {{
        "text_length": len(request.text),
        "processed": True
    }}
    
    return AnalyzeResponse(
        result=result,
        service=settings.service_name
    )

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=settings.port,
        reload=settings.debug
    )
'''
    src_path = service_path / f"src/{module_name}"
    src_path.mkdir(parents=True, exist_ok=True)
    (src_path / "__init__.py").write_text(f'"""SEO Platform - {service_name.upper()} Service."""\n')
    (src_path / "main.py").write_text(main_py)
    
    # Dockerfile
    dockerfile = f'''FROM python:3.11-slim AS base
WORKDIR /app

# Install poetry
RUN pip install poetry

# Copy dependency files
COPY pyproject.toml poetry.lock* ./

# Install dependencies
RUN poetry config virtualenvs.create false \\
    && poetry install --no-dev --no-interaction --no-ansi

# Copy source
COPY src/ ./src/

# Set Python path
ENV PYTHONPATH=/app/src

# Run
EXPOSE {port}
CMD ["uvicorn", "{module_name}.main:app", "--host", "0.0.0.0", "--port", "{port}"]
'''
    (service_path / "Dockerfile").write_text(dockerfile)
    
    print_success(f"Generated {service_name} service scaffold")

def generate_makefile(root: Path):
    """Generate Makefile for common commands."""
    content = '''# SEO Intelligence Platform - Makefile

.PHONY: help init dev dev-db dev-all test lint format build deploy clean

help:
	@echo "Available commands:"
	@echo "  make init       - Initialize project (install all dependencies)"
	@echo "  make dev-db     - Start development databases"
	@echo "  make dev        - Start all services in development mode"
	@echo "  make test       - Run all tests"
	@echo "  make lint       - Run linters"
	@echo "  make format     - Format code"
	@echo "  make build      - Build all containers"
	@echo "  make deploy     - Deploy to Azure"
	@echo "  make clean      - Clean build artifacts"

init:
	@echo "Installing Python services..."
	cd services/bacowr && poetry install
	cd services/sei-x && poetry install
	cd services/ml-service && poetry install
	cd shared/python && poetry install
	@echo "Installing Node services..."
	cd backend && npm install
	cd frontend && npm install
	@echo "✓ All dependencies installed"

dev-db:
	docker-compose -f docker-compose.dev.yml up -d
	@echo "Waiting for databases to be ready..."
	@sleep 5
	@echo "✓ Databases ready"

dev-bacowr:
	cd services/bacowr && poetry run uvicorn src.bacowr.main:app --reload --port 8001

dev-seix:
	cd services/sei-x && poetry run uvicorn src.seix.main:app --reload --port 8002

dev-ml:
	cd services/ml-service && poetry run uvicorn src.ml_service.main:app --reload --port 8003

dev-backend:
	cd backend && npm run start:dev

dev-frontend:
	cd frontend && npm run dev

dev: dev-db
	@echo "Starting all services..."
	@echo "Run these in separate terminals:"
	@echo "  make dev-bacowr"
	@echo "  make dev-seix"
	@echo "  make dev-ml"
	@echo "  make dev-backend"
	@echo "  make dev-frontend"

test:
	cd services/bacowr && poetry run pytest
	cd services/sei-x && poetry run pytest
	cd services/ml-service && poetry run pytest
	cd backend && npm test
	cd frontend && npm test

lint:
	cd services/bacowr && poetry run ruff check src/
	cd services/sei-x && poetry run ruff check src/
	cd services/ml-service && poetry run ruff check src/
	cd backend && npm run lint
	cd frontend && npm run lint

format:
	cd services/bacowr && poetry run black src/
	cd services/sei-x && poetry run black src/
	cd services/ml-service && poetry run black src/

build:
	docker-compose build

deploy:
	@echo "Deploying to Azure..."
	python bootstrap.py deploy

clean:
	rm -rf services/bacowr/.venv
	rm -rf services/sei-x/.venv
	rm -rf services/ml-service/.venv
	rm -rf backend/node_modules
	rm -rf frontend/node_modules
	rm -rf frontend/.next
	docker-compose down -v
'''
    (root / "Makefile").write_text(content)
    print_success("Generated Makefile")

def generate_github_workflow(root: Path):
    """Generate GitHub Actions workflow."""
    content = '''name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

env:
  AZURE_CONTAINER_REGISTRY: seoplatform.azurecr.io
  RESOURCE_GROUP: seo-platform-rg

jobs:
  # ═══════════════════════════════════════════════════════════════════════
  # LINT & TEST
  # ═══════════════════════════════════════════════════════════════════════
  
  lint-python:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [bacowr, sei-x, ml-service]
    steps:
      - uses: actions/checkout@v4
      
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      
      - name: Install Poetry
        run: pip install poetry
      
      - name: Install dependencies
        run: |
          cd services/${{ matrix.service }}
          poetry install
      
      - name: Lint
        run: |
          cd services/${{ matrix.service }}
          poetry run ruff check src/
      
      - name: Type check
        run: |
          cd services/${{ matrix.service }}
          poetry run mypy src/

  test-python:
    runs-on: ubuntu-latest
    needs: [lint-python]
    strategy:
      matrix:
        service: [bacowr, sei-x, ml-service]
    services:
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: test_db
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
        ports:
          - 5432:5432
    steps:
      - uses: actions/checkout@v4
      
      - name: Set up Python
        uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      
      - name: Install Poetry
        run: pip install poetry
      
      - name: Install dependencies
        run: |
          cd services/${{ matrix.service }}
          poetry install
      
      - name: Test
        run: |
          cd services/${{ matrix.service }}
          poetry run pytest --cov=src --cov-report=xml
      
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          files: services/${{ matrix.service }}/coverage.xml

  # ═══════════════════════════════════════════════════════════════════════
  # BUILD
  # ═══════════════════════════════════════════════════════════════════════
  
  build:
    runs-on: ubuntu-latest
    needs: [test-python]
    if: github.ref == 'refs/heads/main'
    strategy:
      matrix:
        service: [bacowr, sei-x, ml-service, backend, frontend]
    steps:
      - uses: actions/checkout@v4
      
      - name: Login to Azure Container Registry
        uses: azure/docker-login@v1
        with:
          login-server: ${{ env.AZURE_CONTAINER_REGISTRY }}
          username: ${{ secrets.ACR_USERNAME }}
          password: ${{ secrets.ACR_PASSWORD }}
      
      - name: Determine Dockerfile path
        id: dockerfile
        run: |
          if [[ "${{ matrix.service }}" == "backend" ]] || [[ "${{ matrix.service }}" == "frontend" ]]; then
            echo "path=${{ matrix.service }}/Dockerfile" >> $GITHUB_OUTPUT
            echo "context=${{ matrix.service }}" >> $GITHUB_OUTPUT
          else
            echo "path=services/${{ matrix.service }}/Dockerfile" >> $GITHUB_OUTPUT
            echo "context=services/${{ matrix.service }}" >> $GITHUB_OUTPUT
          fi
      
      - name: Build and push
        run: |
          docker build \\
            -t ${{ env.AZURE_CONTAINER_REGISTRY }}/${{ matrix.service }}:${{ github.sha }} \\
            -t ${{ env.AZURE_CONTAINER_REGISTRY }}/${{ matrix.service }}:latest \\
            -f ${{ steps.dockerfile.outputs.path }} \\
            ${{ steps.dockerfile.outputs.context }}
          docker push ${{ env.AZURE_CONTAINER_REGISTRY }}/${{ matrix.service }}:${{ github.sha }}
          docker push ${{ env.AZURE_CONTAINER_REGISTRY }}/${{ matrix.service }}:latest

  # ═══════════════════════════════════════════════════════════════════════
  # DEPLOY
  # ═══════════════════════════════════════════════════════════════════════
  
  deploy:
    runs-on: ubuntu-latest
    needs: [build]
    if: github.ref == 'refs/heads/main'
    environment: production
    steps:
      - uses: actions/checkout@v4
      
      - name: Azure Login
        uses: azure/login@v1
        with:
          creds: ${{ secrets.AZURE_CREDENTIALS }}
      
      - name: Deploy to Container Apps
        run: |
          az containerapp update \\
            --name seo-backend \\
            --resource-group ${{ env.RESOURCE_GROUP }} \\
            --image ${{ env.AZURE_CONTAINER_REGISTRY }}/backend:${{ github.sha }}
          
          az containerapp update \\
            --name seo-bacowr \\
            --resource-group ${{ env.RESOURCE_GROUP }} \\
            --image ${{ env.AZURE_CONTAINER_REGISTRY }}/bacowr:${{ github.sha }}
          
          az containerapp update \\
            --name seo-seix \\
            --resource-group ${{ env.RESOURCE_GROUP }} \\
            --image ${{ env.AZURE_CONTAINER_REGISTRY }}/sei-x:${{ github.sha }}
          
          az containerapp update \\
            --name seo-ml-service \\
            --resource-group ${{ env.RESOURCE_GROUP }} \\
            --image ${{ env.AZURE_CONTAINER_REGISTRY }}/ml-service:${{ github.sha }}
      
      - name: Smoke test
        run: |
          sleep 30
          curl -f https://seo-backend.azurecontainerapps.io/health
          curl -f https://seo-bacowr.azurecontainerapps.io/health
          curl -f https://seo-seix.azurecontainerapps.io/health
'''
    workflow_path = root / ".github/workflows"
    workflow_path.mkdir(parents=True, exist_ok=True)
    (workflow_path / "ci-cd.yml").write_text(content)
    print_success("Generated GitHub Actions workflow")

def generate_pycharm_config(root: Path):
    """Generate PyCharm run configurations."""
    idea_path = root / ".idea/runConfigurations"
    idea_path.mkdir(parents=True, exist_ok=True)
    
    for service in SERVICES:
        if service.type != "python":
            continue
        
        module_name = service.name.replace("-", "_")
        config = f'''<component name="ProjectRunConfigurationManager">
  <configuration default="false" name="{service.name}" type="PythonConfigurationType" factoryName="Python">
    <module name="{service.name}" />
    <option name="INTERPRETER_OPTIONS" value="" />
    <option name="PARENT_ENVS" value="true" />
    <envs>
      <env name="PYTHONPATH" value="$PROJECT_DIR$/services/{service.name}/src:$PROJECT_DIR$/shared/python" />
    </envs>
    <option name="SDK_HOME" value="" />
    <option name="WORKING_DIRECTORY" value="$PROJECT_DIR$/services/{service.name}" />
    <option name="IS_MODULE_SDK" value="false" />
    <option name="ADD_CONTENT_ROOTS" value="true" />
    <option name="ADD_SOURCE_ROOTS" value="true" />
    <option name="SCRIPT_NAME" value="-m" />
    <option name="PARAMETERS" value="uvicorn {module_name}.main:app --reload --port {service.port}" />
    <option name="SHOW_COMMAND_LINE" value="false" />
    <option name="EMULATE_TERMINAL" value="true" />
    <option name="MODULE_MODE" value="true" />
    <option name="REDIRECT_INPUT" value="false" />
    <option name="INPUT_FILE" value="" />
    <method v="2" />
  </configuration>
</component>
'''
        (idea_path / f"{service.name}.xml").write_text(config)
    
    # Compound config to run all Python services
    compound = '''<component name="ProjectRunConfigurationManager">
  <configuration default="false" name="All Python Services" type="CompoundRunConfigurationType">
    <toRun name="bacowr" type="PythonConfigurationType" />
    <toRun name="sei-x" type="PythonConfigurationType" />
    <toRun name="ml-service" type="PythonConfigurationType" />
    <method v="2" />
  </configuration>
</component>
'''
    (idea_path / "All_Python_Services.xml").write_text(compound)
    
    print_success("Generated PyCharm run configurations")

# ═══════════════════════════════════════════════════════════════════════════════
# COMMANDS
# ═══════════════════════════════════════════════════════════════════════════════

def cmd_init():
    """Initialize the project."""
    print_header("Initializing SEO Intelligence Platform")
    
    root = Path.cwd()
    
    if not check_prerequisites():
        print_error("Please install missing prerequisites and try again")
        sys.exit(1)
    
    create_project_structure(root)
    generate_docker_compose_dev(root)
    generate_turbo_json(root)
    generate_env_example(root)
    generate_makefile(root)
    generate_github_workflow(root)
    generate_pycharm_config(root)
    
    # Generate Python services
    for service in SERVICES:
        if service.type == "python":
            generate_python_service(root, service.name, service.port)
    
    print_header("Installation Complete!")
    print(f"""
{Colors.GREEN}Next steps:{Colors.END}

1. Copy your existing code into the structure
2. Update .env with your API keys
3. Run: {Colors.CYAN}make init{Colors.END}
4. Run: {Colors.CYAN}make dev{Colors.END}

For Azure deployment:
1. Create Azure resources (or run: {Colors.CYAN}az deployment sub create --location westeurope --template-file infra/main.bicep{Colors.END})
2. Add secrets to GitHub repository
3. Push to main branch

{Colors.YELLOW}Happy coding! 🚀{Colors.END}
""")

def cmd_dev():
    """Start development environment."""
    print_header("Starting Development Environment")
    
    print_step("Starting databases...")
    run_command("docker-compose -f docker-compose.dev.yml up -d")
    
    print_step("Waiting for databases to be ready...")
    import time
    time.sleep(5)
    
    print_success("Databases started!")
    print(f"""
{Colors.GREEN}Run these commands in separate terminals:{Colors.END}

  {Colors.CYAN}make dev-bacowr{Colors.END}    # Port 8001
  {Colors.CYAN}make dev-seix{Colors.END}      # Port 8002
  {Colors.CYAN}make dev-ml{Colors.END}        # Port 8003
  {Colors.CYAN}make dev-backend{Colors.END}   # Port 3000
  {Colors.CYAN}make dev-frontend{Colors.END}  # Port 3001

Or open in PyCharm and run "All Python Services" configuration.
""")

def cmd_deploy():
    """Deploy to Azure."""
    print_header("Deploying to Azure")
    
    # Check Azure CLI
    if not shutil.which("az"):
        print_error("Azure CLI not found. Install from: https://docs.microsoft.com/cli/azure/install-azure-cli")
        sys.exit(1)
    
    # Check login
    print_step("Checking Azure login...")
    result = subprocess.run("az account show", shell=True, capture_output=True)
    if result.returncode != 0:
        print_step("Logging in to Azure...")
        run_command("az login")
    
    print_step("Building containers...")
    for service in SERVICES:
        print_step(f"Building {service.name}...")
        run_command(f"docker build -t {AZURE_CONFIG['container_registry']}.azurecr.io/{service.name}:latest -f {service.dockerfile} .")
    
    print_step("Pushing to Azure Container Registry...")
    run_command(f"az acr login --name {AZURE_CONFIG['container_registry']}")
    for service in SERVICES:
        run_command(f"docker push {AZURE_CONFIG['container_registry']}.azurecr.io/{service.name}:latest")
    
    print_step("Deploying to Container Apps...")
    # This would update the container apps - simplified for now
    print_warning("Full deployment requires Azure resources to be provisioned first")
    print(f"""
Run this to provision Azure resources:
  {Colors.CYAN}az deployment sub create --location {AZURE_CONFIG['location']} --template-file infra/main.bicep{Colors.END}
""")

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

def main():
    if len(sys.argv) < 2:
        print(f"""
{Colors.HEADER}SEO Intelligence Platform - Bootstrap Orchestrator{Colors.END}

Usage:
  python bootstrap.py <command>

Commands:
  {Colors.CYAN}init{Colors.END}     Initialize project structure and dependencies
  {Colors.CYAN}dev{Colors.END}      Start development environment
  {Colors.CYAN}deploy{Colors.END}   Deploy to Azure
  {Colors.CYAN}help{Colors.END}     Show this help

Examples:
  python bootstrap.py init    # First-time setup
  python bootstrap.py dev     # Daily development
  python bootstrap.py deploy  # Ship to production
""")
        sys.exit(0)
    
    command = sys.argv[1]
    
    if command == "init":
        cmd_init()
    elif command == "dev":
        cmd_dev()
    elif command == "deploy":
        cmd_deploy()
    elif command == "help":
        main()
    else:
        print_error(f"Unknown command: {command}")
        sys.exit(1)

if __name__ == "__main__":
    main()
