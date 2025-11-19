# 🚀 SEO Intelligence Platform - Lokal Setup Guide

Denna guide hjälper dig att köra hela SEO Intelligence Platform lokalt på din dator för utveckling och testning.

## 📋 Innehållsförteckning

1. [Förutsättningar](#förutsättningar)
2. [Snabbstart](#snabbstart)
3. [Detaljerad Installation](#detaljerad-installation)
4. [Tjänster och Portar](#tjänster-och-portar)
5. [Utvecklingsverktyg](#utvecklingsverktyg)
6. [Felsökning](#felsökning)
7. [Vanliga Kommandon](#vanliga-kommandon)

---

## Förutsättningar

### Obligatoriskt
- **Docker** >= 20.10.0 ([Installationsguide](https://docs.docker.com/get-docker/))
- **Docker Compose** >= 2.0.0 ([Installationsguide](https://docs.docker.com/compose/install/))
- **Git** ([Installationsguide](https://git-scm.com/downloads))
- Minst **16 GB RAM** (rekommenderat: 32 GB)
- Minst **50 GB** ledigt diskutrymme

### Valfritt
- **Node.js** >= 18.x (för lokal utveckling utan Docker)
- **PostgreSQL Client** (för direktåtkomst till databasen)
- **MongoDB Compass** (för att visa MongoDB-data)

---

## Snabbstart

### 1. Klona projektet
```bash
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform
```

### 2. Kopiera miljövariabler
```bash
cp .env.local.example .env.local
```

### 3. Starta plattformen
```bash
./scripts/start-local.sh
```

**Det är allt!** Plattformen kommer nu att starta. Efter 1-2 minuter kan du öppna:

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000/api/v1
- **API Dokumentation**: http://localhost:3000/api/docs

---

## Detaljerad Installation

### Steg 1: Förbered miljövariabler

Öppna `.env.local` och anpassa efter dina behov:

```bash
# Grundläggande konfiguration
APP_NAME=SEO Intelligence Platform
LOG_LEVEL=debug

# Portar (ändra om de kolliderar med andra tjänster)
BACKEND_PORT=3000
FRONTEND_PORT=3001
POSTGRES_PORT=5432
MONGO_PORT=27017
REDIS_PORT=6379

# Databaser (använd standardvärdena för lokal utveckling)
POSTGRES_USER=seo_user
POSTGRES_PASSWORD=seo_dev_password
POSTGRES_DB=seo_platform

MONGO_USER=seo_admin
MONGO_PASSWORD=mongo_dev_password

REDIS_PASSWORD=redis_dev_password
```

### Steg 2: Välj startmetod

#### Metod A: Med automatiskt skript (Rekommenderat)
```bash
# Standard start
./scripts/start-local.sh

# Med utvecklingsverktyg (Adminer, Mongo Express, etc.)
./scripts/start-local.sh --with-tools

# Bygg om alla containers först
./scripts/start-local.sh --build

# Helt ny start (raderar all data)
./scripts/start-local.sh --fresh
```

#### Metod B: Manuellt med Docker Compose
```bash
# Starta alla tjänster
docker-compose -f docker-compose.local.yml up -d

# Starta med utvecklingsverktyg
docker-compose -f docker-compose.local.yml --profile tools up -d

# Bygg och starta
docker-compose -f docker-compose.local.yml up -d --build
```

### Steg 3: Vänta på att tjänsterna startar

Det tar 1-2 minuter för alla tjänster att bli redo. Övervaka status:

```bash
# Visa status
docker-compose -f docker-compose.local.yml ps

# Följ loggar
docker-compose -f docker-compose.local.yml logs -f

# Följ specifik tjänst
docker-compose -f docker-compose.local.yml logs -f backend
```

### Steg 4: Verifiera installation

Kontrollera att alla tjänster är igång:

```bash
# Kontrollera backend health
curl http://localhost:3000/health

# Kontrollera frontend
curl http://localhost:3001

# Kontrollera PostgreSQL
docker-compose -f docker-compose.local.yml exec postgres pg_isready

# Kontrollera MongoDB
docker-compose -f docker-compose.local.yml exec mongodb mongosh --eval "db.adminCommand('ping')"

# Kontrollera Redis
docker-compose -f docker-compose.local.yml exec redis redis-cli -a redis_dev_password ping
```

---

## Tjänster och Portar

### Applikationstjänster

| Tjänst | Port | URL | Beskrivning |
|--------|------|-----|-------------|
| **Frontend** | 3001 | http://localhost:3001 | Next.js frontend applikation |
| **Backend** | 3000 | http://localhost:3000 | NestJS backend API |
| **API Docs** | 3000 | http://localhost:3000/api/docs | Swagger/OpenAPI dokumentation |
| **Nginx** | 80/443 | http://localhost | Reverse proxy |
| **Crawler** | 8080 | http://localhost:8080 | Go crawler service |
| **Renderer** | 8081 | http://localhost:8081 | JavaScript rendering service |
| **ML Service** | 8000 | http://localhost:8000 | Python ML/AI service |

### Infrastrukturtjänster

| Tjänst | Port | Credentials | Beskrivning |
|--------|------|-------------|-------------|
| **PostgreSQL** | 5432 | seo_user / seo_dev_password | Huvuddatabas |
| **MongoDB** | 27017 | seo_admin / mongo_dev_password | Crawl data |
| **Redis** | 6379 | - / redis_dev_password | Cache & sessions |
| **Elasticsearch** | 9200 | - | Sökmotor |
| **Kafka** | 29092 | - | Message queue |

### Utvecklingsverktyg (--with-tools)

| Verktyg | Port | URL | Beskrivning |
|---------|------|-----|-------------|
| **Adminer** | 8082 | http://localhost:8082 | PostgreSQL admin |
| **Mongo Express** | 8083 | http://localhost:8083 | MongoDB admin |
| **Redis Commander** | 8084 | http://localhost:8084 | Redis admin |
| **Kafka UI** | 8085 | http://localhost:8085 | Kafka admin |

---

## Utvecklingsverktyg

### Starta med utvecklingsverktyg

```bash
./scripts/start-local.sh --with-tools
```

### Adminer (PostgreSQL)
- **URL**: http://localhost:8082
- **System**: PostgreSQL
- **Server**: postgres
- **Username**: seo_user
- **Password**: seo_dev_password
- **Database**: seo_platform

### Mongo Express
- **URL**: http://localhost:8083
- **Username**: admin
- **Password**: admin

### Redis Commander
- **URL**: http://localhost:8084
- Ansluter automatiskt till Redis

### Kafka UI
- **URL**: http://localhost:8085
- Visar topics, meddelanden, consumer groups

---

## Felsökning

### Problem: Port redan används

```bash
# Kontrollera vilken process som använder porten
lsof -i :3000

# Ändra port i .env.local
BACKEND_PORT=3010
```

### Problem: Container startar inte

```bash
# Visa loggar för felsökning
docker-compose -f docker-compose.local.yml logs service-name

# Återskapa container
docker-compose -f docker-compose.local.yml up -d --force-recreate service-name
```

### Problem: Databaskoppling misslyckas

```bash
# Kontrollera att databasen är igång
docker-compose -f docker-compose.local.yml ps postgres

# Återstarta databasen
docker-compose -f docker-compose.local.yml restart postgres

# Kontrollera health
docker-compose -f docker-compose.local.yml exec postgres pg_isready
```

### Problem: Slut på diskutrymme

```bash
# Rensa oanvända Docker-resurser
docker system prune -a

# Rensa volumes (VARNING: raderar data)
docker volume prune
```

### Problem: Frontend kan inte nå backend

```bash
# Kontrollera att backend är igång
curl http://localhost:3000/health

# Kontrollera CORS-inställningar i .env.local
CORS_ORIGINS=http://localhost:3001,http://localhost:80,http://localhost
```

### Problem: Elasticsearch startar inte (Linux)

```bash
# Öka vm.max_map_count
sudo sysctl -w vm.max_map_count=262144

# Permanent
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf
```

### Återställ allt (Nuclear option)

```bash
# Stoppa allt
docker-compose -f docker-compose.local.yml down

# Ta bort alla volumes (raderar ALL data)
docker-compose -f docker-compose.local.yml down -v

# Starta från scratch
./scripts/start-local.sh --fresh
```

---

## Vanliga Kommandon

### Starta och stoppa

```bash
# Starta alla tjänster
docker-compose -f docker-compose.local.yml up -d

# Stoppa alla tjänster (behåller data)
docker-compose -f docker-compose.local.yml down

# Stoppa och ta bort volumes (raderar data)
docker-compose -f docker-compose.local.yml down -v

# Starta om alla tjänster
docker-compose -f docker-compose.local.yml restart

# Starta om specifik tjänst
docker-compose -f docker-compose.local.yml restart backend
```

### Loggar

```bash
# Visa alla loggar
docker-compose -f docker-compose.local.yml logs

# Följ loggar live
docker-compose -f docker-compose.local.yml logs -f

# Följ specifik tjänst
docker-compose -f docker-compose.local.yml logs -f backend

# Visa senaste 100 raderna
docker-compose -f docker-compose.local.yml logs --tail=100
```

### Shell-åtkomst

```bash
# Öppna shell i backend
docker-compose -f docker-compose.local.yml exec backend sh

# Öppna shell i frontend
docker-compose -f docker-compose.local.yml exec frontend sh

# Öppna PostgreSQL shell
docker-compose -f docker-compose.local.yml exec postgres psql -U seo_user -d seo_platform

# Öppna MongoDB shell
docker-compose -f docker-compose.local.yml exec mongodb mongosh -u seo_admin -p mongo_dev_password

# Öppna Redis CLI
docker-compose -f docker-compose.local.yml exec redis redis-cli -a redis_dev_password
```

### Databas

```bash
# Kör migrations
docker-compose -f docker-compose.local.yml exec backend npm run migration:run

# Återställ databas
docker-compose -f docker-compose.local.yml exec backend npm run migration:revert

# Seed data
docker-compose -f docker-compose.local.yml exec backend npm run seed

# Backup PostgreSQL
docker-compose -f docker-compose.local.yml exec postgres pg_dump -U seo_user seo_platform > backup.sql

# Återställ PostgreSQL
cat backup.sql | docker-compose -f docker-compose.local.yml exec -T postgres psql -U seo_user -d seo_platform
```

### Bygg och uppdatera

```bash
# Bygg om alla images
docker-compose -f docker-compose.local.yml build

# Bygg utan cache
docker-compose -f docker-compose.local.yml build --no-cache

# Bygg specifik tjänst
docker-compose -f docker-compose.local.yml build backend

# Pull senaste images
docker-compose -f docker-compose.local.yml pull
```

### Övervakning

```bash
# Visa status
docker-compose -f docker-compose.local.yml ps

# Visa resursanvändning
docker stats

# Visa nätverk
docker network ls

# Visa volumes
docker volume ls
```

---

## Nästa Steg

När du har plattformen igång lokalt:

1. **Utforska API:et**: http://localhost:3000/api/docs
2. **Testa frontend**: http://localhost:3001
3. **Kör tester**: `docker-compose -f docker-compose.local.yml exec backend npm test`
4. **Läs arkitekturdokumentation**: [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md)
5. **Se produktionsguide**: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)

---

## Support

- **Issues**: https://github.com/robwestz/seo-intelligence-platform/issues
- **Dokumentation**: [README.md](./README.md)
- **API Docs**: http://localhost:3000/api/docs (när servern körs)

---

**Lycka till med utvecklingen! 🚀**
