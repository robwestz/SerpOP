#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Setting up SEO Intelligence Platform development environment...${NC}"

# Install backend dependencies
echo -e "${GREEN}📦 Installing backend dependencies...${NC}"
cd /workspace/backend
npm install

# Install frontend dependencies
echo -e "${GREEN}📦 Installing frontend dependencies...${NC}"
cd /workspace/frontend
npm install

# Install BACOWR Python dependencies
echo -e "${GREEN}🐍 Installing BACOWR dependencies...${NC}"
cd /workspace/services/bacowr
pip install -r requirements.txt

# Download spaCy models
echo -e "${GREEN}📚 Downloading spaCy language models...${NC}"
python -m spacy download en_core_web_sm

# Create .env files if they don't exist
echo -e "${GREEN}⚙️  Setting up environment files...${NC}"
cd /workspace

if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env 2>/dev/null || echo "DATABASE_URL=postgresql://postgres:postgres@localhost:5432/seo_platform" > backend/.env
    echo "REDIS_URL=redis://localhost:6379" >> backend/.env
    echo "BACOWR_SERVICE_URL=http://localhost:8001" >> backend/.env
fi

if [ ! -f frontend/.env.local ]; then
    cp frontend/.env.example frontend/.env.local 2>/dev/null || echo "NEXT_PUBLIC_API_URL=http://localhost:3000" > frontend/.env.local
fi

if [ ! -f services/bacowr/.env ]; then
    cp services/bacowr/.env.example services/bacowr/.env
fi

# Run database migrations
echo -e "${GREEN}🗄️  Running database migrations...${NC}"
cd /workspace/backend
npm run migration:run || echo "⚠️  Migrations will run on first backend start"

echo -e "${BLUE}✅ Development environment setup complete!${NC}"
echo ""
echo -e "${GREEN}To start the development servers:${NC}"
echo "  Backend:  cd backend && npm run start:dev"
echo "  Frontend: cd frontend && npm run dev"
echo "  BACOWR:   cd services/bacowr && python api/main.py"
echo ""
echo -e "${GREEN}Happy coding! 🎉${NC}"
