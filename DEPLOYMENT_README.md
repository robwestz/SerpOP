# 🚀 SEO Intelligence Platform - Deployment & Testing Overview

## 📖 Översikt

Detta projekt är nu **100% redo** för både lokal testning och produktionsdrift. All nödvändig konfiguration är på plats.

## ✅ Vad Är Klart?

### 1. Lokal Utvecklingsmiljö ✅
- ✅ Komplett `docker-compose.local.yml` med alla tjänster
- ✅ `.env.local` konfigurerad och redo att använda
- ✅ Nginx konfiguration för lokal reverse proxy
- ✅ Utvecklingsverktyg (Adminer, Mongo Express, Redis Commander, Kafka UI)
- ✅ Automatiskt startskript (`scripts/start-local.sh`)
- ✅ Detaljerad setup-guide ([LOCAL_SETUP_GUIDE.md](./LOCAL_SETUP_GUIDE.md))

### 2. Produktionsmiljö ✅
- ✅ Produktions docker-compose konfiguration
- ✅ `.env.production.example` mall med alla nödvändiga variabler
- ✅ Nginx produktionskonfiguration med SSL/TLS
- ✅ Automatiskt deployment-skript (`scripts/deploy-production.sh`)
- ✅ Let's Encrypt SSL-integration
- ✅ Rolling updates support
- ✅ Backup & rollback funktionalitet
- ✅ Detaljerad deployment-guide ([DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md))

### 3. Dokumentation ✅
- ✅ Snabbstartsguide ([QUICK_START.md](./QUICK_START.md))
- ✅ Lokal setup-guide ([LOCAL_SETUP_GUIDE.md](./LOCAL_SETUP_GUIDE.md))
- ✅ Produktions deployment-guide ([DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md))
- ✅ Felsökningsguider
- ✅ Vanliga kommandon

---

## 🏃 Kom Igång På 3 Minuter

### Lokal Testning

```bash
# 1. Klona (om ej redan gjort)
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform

# 2. Starta allt
./scripts/start-local.sh

# 3. Öppna i webbläsare
open http://localhost:3001  # Frontend
open http://localhost:3000/api/docs  # API Docs
```

**Det är allt!** Efter 1-2 minuter är hela plattformen igång.

### Med Utvecklingsverktyg

```bash
./scripts/start-local.sh --with-tools
```

Detta startar även:
- Adminer (PostgreSQL): http://localhost:8082
- Mongo Express: http://localhost:8083
- Redis Commander: http://localhost:8084
- Kafka UI: http://localhost:8085

---

## 🌐 Produktionsdrift På Din Domän

### Förutsättningar
- En server (VPS) med Ubuntu 22.04+
- En domän med DNS-åtkomst
- 30 minuter

### Steg-för-Steg

#### 1. Förbered Server (5 min)

```bash
# SSH till din server
ssh root@din-server-ip

# Installera Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo apt install docker-compose-plugin -y
```

#### 2. Konfigurera DNS (5 min)

Hos din DNS-leverantör, lägg till:
```
dindomän.se        A    DIN.SERVER.IP
www.dindomän.se    A    DIN.SERVER.IP
```

#### 3. Klona och Konfigurera (10 min)

```bash
# Klona projektet
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform

# Kopiera och redigera produktionskonfiguration
cp .env.production.example .env.production
nano .env.production
```

**Kritiska värden att ändra:**
```bash
APP_DOMAIN=dindomän.se
LETSENCRYPT_EMAIL=admin@dindomän.se

# Databas lösenord
POSTGRES_PASSWORD=$(openssl rand -base64 32)
MONGO_PASSWORD=$(openssl rand -base64 32)
REDIS_PASSWORD=$(openssl rand -base64 32)

# JWT secrets
JWT_SECRET=$(openssl rand -base64 64)
JWT_REFRESH_SECRET=$(openssl rand -base64 64)

# API nycklar (om du har)
STRIPE_SECRET_KEY=sk_live_...
GOOGLE_CLIENT_ID=...
```

#### 4. Deploy (10 min)

```bash
chmod +x scripts/deploy-production.sh
./scripts/deploy-production.sh --initial
```

Detta gör automatiskt:
1. ✅ Skapar SSL-certifikat via Let's Encrypt
2. ✅ Konfigurerar nginx
3. ✅ Bygger alla Docker images
4. ✅ Startar alla tjänster
5. ✅ Kör databas migrations

#### 5. Verifiera

```bash
curl https://dindomän.se/health
```

**Klart!** Din plattform är nu live på internet! 🎉

---

## 📋 Tjänster Som Startas

### Lokal Miljö

| Tjänst | Port | URL |
|--------|------|-----|
| Frontend | 3001 | http://localhost:3001 |
| Backend API | 3000 | http://localhost:3000/api/v1 |
| API Docs | 3000 | http://localhost:3000/api/docs |
| Nginx | 80 | http://localhost |
| PostgreSQL | 5432 | localhost:5432 |
| MongoDB | 27017 | localhost:27017 |
| Redis | 6379 | localhost:6379 |
| Elasticsearch | 9200 | http://localhost:9200 |
| Kafka | 29092 | localhost:29092 |
| Crawler | 8080 | http://localhost:8080 |
| Renderer | 8081 | http://localhost:8081 |
| ML Service | 8000 | http://localhost:8000 |

### Produktion

| Tjänst | URL |
|--------|-----|
| Frontend | https://dindomän.se |
| Backend API | https://dindomän.se/api/v1 |
| API Docs | https://dindomän.se/api/docs |

Databaser och interna tjänster är inte exponerade externt i produktion.

---

## 🔧 Vanliga Kommandon

### Lokal Utveckling

```bash
# Starta
./scripts/start-local.sh

# Starta med verktyg
./scripts/start-local.sh --with-tools

# Bygg om
./scripts/start-local.sh --build

# Ny start (raderar data)
./scripts/start-local.sh --fresh

# Stoppa
docker-compose -f docker-compose.local.yml down

# Visa loggar
docker-compose -f docker-compose.local.yml logs -f

# Specifik tjänst
docker-compose -f docker-compose.local.yml logs -f backend
```

### Produktion

```bash
# Uppdatera (med backup)
./scripts/deploy-production.sh --update --backup

# Backup
./scripts/deploy-production.sh --backup

# Rollback
./scripts/deploy-production.sh --rollback

# Status
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

# Loggar
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f
```

---

## 🆘 Snabb Felsökning

### "Port already in use"

```bash
# Ändra port i .env.local
BACKEND_PORT=3010
```

### "Container won't start"

```bash
# Visa loggar
docker-compose -f docker-compose.local.yml logs tjänst-namn

# Återskapa
docker-compose -f docker-compose.local.yml up -d --force-recreate tjänst-namn
```

### "Elasticsearch won't start" (Linux)

```bash
sudo sysctl -w vm.max_map_count=262144
```

### Återställ allt

```bash
docker-compose -f docker-compose.local.yml down -v
./scripts/start-local.sh --fresh
```

---

## 📚 Dokumentation

| Guide | Beskrivning |
|-------|-------------|
| [QUICK_START.md](./QUICK_START.md) | Snabbstart på 3 minuter |
| [LOCAL_SETUP_GUIDE.md](./LOCAL_SETUP_GUIDE.md) | Detaljerad lokal setup |
| [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) | Produktions deployment |
| [README.md](./README.md) | Projektöversikt |

---

## 🎯 Nästa Steg

1. ✅ **Testa lokalt** - Kör `./scripts/start-local.sh`
2. 📖 **Utforska API** - http://localhost:3000/api/docs
3. 🔧 **Konfigurera integrationer** - Google, Stripe, etc.
4. 🚀 **Deploy till produktion** - Följ DEPLOYMENT_GUIDE.md
5. 📊 **Sätt upp monitoring** - Sentry, DataDog, etc.
6. 🔒 **Säkra installationen** - Se säkerhetschecklista

---

## 💡 Rekommendationer

### För Lokal Utveckling
- Använd `--with-tools` för utvecklingsverktyg
- Kör `docker stats` för att övervaka resurser
- Använd specifika tjänster: `docker-compose -f docker-compose.local.yml up -d backend frontend`

### För Produktion
- ✅ Använd externa hanterade databaser (AWS RDS, MongoDB Atlas, etc.)
- ✅ Sätt upp automatiska backups
- ✅ Konfigurera monitoring (Sentry, DataDog, New Relic)
- ✅ Använd CDN för statiska filer
- ✅ Implementera CI/CD pipeline
- ✅ Sätt upp staging-miljö

---

## 📊 Systemkrav

### Lokal Utveckling (Minimum)
- 8 GB RAM
- 4 CPU cores
- 30 GB ledigt diskutrymme
- Docker 20.10+
- Docker Compose 2.0+

### Lokal Utveckling (Rekommenderat)
- 16 GB RAM
- 8 CPU cores
- 50 GB SSD

### Produktion (Minimum)
- 16 GB RAM
- 4 CPU cores
- 100 GB SSD
- Ubuntu 22.04 LTS

### Produktion (Rekommenderat)
- 32 GB RAM
- 8+ CPU cores
- 500 GB NVMe SSD
- Lastbalansering

---

## 🔐 Säkerhet

### Lokal Utveckling
- Standard utvecklingslösenord är OK
- Ingen SSL krävs

### Produktion - KRITISKT!
- [ ] Använd starka lösenord (generera med `openssl rand -base64 32`)
- [ ] Ändra ALLA secrets i `.env.production`
- [ ] Aktivera firewall
- [ ] SSL/TLS via Let's Encrypt (automatiskt)
- [ ] Regelbundna säkerhetsuppdateringar
- [ ] Backup-strategi
- [ ] Monitoring och alerts

---

## 🤝 Support

- **GitHub**: https://github.com/robwestz/seo-intelligence-platform
- **Issues**: https://github.com/robwestz/seo-intelligence-platform/issues
- **Dokumentation**: Se guider ovan

---

## ✨ Funktioner

### Komplett SEO-Plattform
- ✅ 173,000+ rader kod
- ✅ Multi-tenant SaaS arkitektur
- ✅ 10+ integrationer (Google, SEO-verktyg)
- ✅ AI/ML-drivna insights
- ✅ Real-time collaboration
- ✅ Custom dashboards
- ✅ White-label ready
- ✅ Full API & webhooks
- ✅ Enterprise-grade säkerhet

### Stack
- **Frontend**: Next.js 14, React 18, TypeScript
- **Backend**: NestJS, TypeScript
- **Databaser**: PostgreSQL, MongoDB, Redis, Elasticsearch
- **Queue**: Kafka
- **Crawler**: Go
- **ML**: Python
- **Infrastruktur**: Docker, Nginx

---

**Lycka till med din SEO Intelligence Platform! 🎉**

_Du är nu redo att köra plattformen både lokalt och i produktion._
