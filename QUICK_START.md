# ⚡ SEO Intelligence Platform - Snabbstart

Kom igång på **3 minuter** med hela plattformen!

## 🎯 Översikt

Denna guide hjälper dig att snabbt:
- ✅ Köra hela plattformen lokalt (utveckling)
- ✅ Deploya till produktion på din domän

---

## 🏃 Lokal Utveckling - 3 Steg

### Steg 1: Klona och konfigurera (30 sekunder)

```bash
# Klona projektet
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform

# Kopiera miljövariabler
cp .env.local.example .env.local
```

### Steg 2: Starta plattformen (30 sekunder)

```bash
./scripts/start-local.sh
```

### Steg 3: Öppna i webbläsaren (5 sekunder)

- **Frontend**: http://localhost:3001
- **API Dokumentation**: http://localhost:3000/api/docs
- **Nginx**: http://localhost

**Klart!** 🎉

---

## 🌐 Produktion - 5 Steg

### Steg 1: Server (5 minuter)

```bash
# Uppdatera system
sudo apt update && sudo apt upgrade -y

# Installera Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Installera Docker Compose
sudo apt install docker-compose-plugin -y
```

### Steg 2: DNS (2 minuter)

Konfigurera DNS hos din domänleverantör:

```
dindomän.se        A    DIN.SERVER.IP
www.dindomän.se    A    DIN.SERVER.IP
```

### Steg 3: Klona och konfigurera (3 minuter)

```bash
# Klona projektet
cd /home/deploy
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform

# Konfigurera produktion
cp .env.production.example .env.production
nano .env.production  # Uppdatera med dina credentials
```

**Viktiga inställningar:**
```bash
APP_DOMAIN=dindomän.se
LETSENCRYPT_EMAIL=admin@dindomän.se
POSTGRES_PASSWORD=DittSäkraLösenord
JWT_SECRET=$(openssl rand -base64 64)
```

### Steg 4: Deploy (10 minuter)

```bash
chmod +x scripts/deploy-production.sh
./scripts/deploy-production.sh --initial
```

Detta sätter automatiskt upp:
- ✅ SSL-certifikat (Let's Encrypt)
- ✅ Nginx reverse proxy
- ✅ Alla Docker containers
- ✅ Databas migrations

### Steg 5: Verifiera (1 minut)

```bash
# Kontrollera status
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

# Testa
curl https://dindomän.se/health
```

**Live!** 🚀

---

## 📊 Vad Får Du?

### Applikationstjänster

| Service | Lokal | Produktion | Beskrivning |
|---------|-------|------------|-------------|
| **Frontend** | :3001 | https://dindomän.se | Next.js React app |
| **Backend API** | :3000 | https://dindomän.se/api | NestJS REST API |
| **API Docs** | :3000/api/docs | /api/docs | Swagger/OpenAPI |
| **Crawler** | :8080 | - | Go web crawler |
| **ML Service** | :8000 | - | Python AI/ML |

### Databaser

- **PostgreSQL** - Huvuddatabas
- **MongoDB** - Crawl data
- **Redis** - Cache & sessions
- **Elasticsearch** - Sökmotor
- **Kafka** - Message queue

### Utvecklingsverktyg (Lokal)

```bash
# Starta med verktyg
./scripts/start-local.sh --with-tools
```

- **Adminer** (PostgreSQL): http://localhost:8082
- **Mongo Express**: http://localhost:8083
- **Redis Commander**: http://localhost:8084
- **Kafka UI**: http://localhost:8085

---

## 🔧 Vanliga Kommandon

### Lokal Utveckling

```bash
# Starta
./scripts/start-local.sh

# Starta med utvecklingsverktyg
./scripts/start-local.sh --with-tools

# Stoppa
docker-compose -f docker-compose.local.yml down

# Visa loggar
docker-compose -f docker-compose.local.yml logs -f

# Starta om
docker-compose -f docker-compose.local.yml restart

# Ny start (raderar data)
./scripts/start-local.sh --fresh
```

### Produktion

```bash
# Uppdatera
./scripts/deploy-production.sh --update --backup

# Rollback
./scripts/deploy-production.sh --rollback

# Backup
./scripts/deploy-production.sh --backup

# Visa status
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

# Loggar
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f
```

---

## 🆘 Snabb Felsökning

### Port redan använd

```bash
# Ändra port i .env.local
BACKEND_PORT=3010
FRONTEND_PORT=3011
```

### Container startar inte

```bash
# Visa loggar
docker-compose -f docker-compose.local.yml logs service-name

# Återskapa
docker-compose -f docker-compose.local.yml up -d --force-recreate service-name
```

### Elasticsearch startar inte (Linux)

```bash
sudo sysctl -w vm.max_map_count=262144
```

### Återställ allt

```bash
docker-compose -f docker-compose.local.yml down -v
./scripts/start-local.sh --fresh
```

---

## 📚 Djupdykning

### För Utveckling
- **Detaljerad Lokal Guide**: [LOCAL_SETUP_GUIDE.md](./LOCAL_SETUP_GUIDE.md)
- **Arkitektur**: [FRONTEND_ARCHITECTURE.md](./FRONTEND_ARCHITECTURE.md)
- **API Dokumentation**: http://localhost:3000/api/docs

### För Produktion
- **Deployment Guide**: [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- **Säkerhet**: Se säkerhetssektion i deployment guide
- **Skalning**: Se skalningssektion i deployment guide

---

## ✨ Funktioner

### ✅ Komplett SEO-plattform
- Multi-tenant SaaS arkitektur
- Keyword research & tracking
- Competitor analysis
- Content optimization
- Backlink monitoring
- Technical SEO audit

### ✅ Integrationer
- Google Search Console
- Google Analytics 4
- Google Ads
- Ahrefs, SEMrush, Moz

### ✅ Advanced Features
- AI-powered insights (ML-service)
- Real-time collaboration
- Custom dashboards
- White-label ready
- API & webhooks
- Bulk operations

### ✅ Enterprise-Grade
- 173,000+ lines of code
- Production-ready
- Scalable architecture
- Full test coverage
- Comprehensive documentation

---

## 🎯 Nästa Steg

1. ✅ Starta plattformen lokalt
2. 📖 Utforska API-dokumentationen
3. 🔧 Konfigurera integrationer (Google, Stripe, etc.)
4. 🚀 Deploy till produktion
5. 📊 Konfigurera övervakning
6. 🔒 Säkra din installation

---

## 💡 Tips

**Lokal utveckling:**
- Använd `--with-tools` för utvecklingsverktyg
- Kör `docker stats` för att övervaka resurser
- Använd `docker-compose logs -f service-name` för debugging

**Produktion:**
- Använd externa hanterade databaser (AWS RDS, MongoDB Atlas)
- Sätt upp automatiska backups
- Konfigurera monitoring (Sentry, DataDog)
- Använd CDN för statiska filer (CloudFront, Cloudflare)

---

## 🤝 Support

- **GitHub Issues**: https://github.com/robwestz/seo-intelligence-platform/issues
- **Dokumentation**: [README.md](./README.md)
- **Email**: support@dindomän.se

---

**Lycka till! 🚀**

_SEO Intelligence Platform - Enterprise-Grade SEO Suite_
