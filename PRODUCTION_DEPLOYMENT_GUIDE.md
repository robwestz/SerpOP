# 🚀 SEO Intelligence Platform - Production Deployment Guide

## Komplett guide för att deploya till live hosting och sälja till kunder

Denna guide täcker ALLT du behöver för att få systemet live i produktion och börja sälja till kunder.

---

## 📋 Innehåll

1. [Förberedelser](#förberedelser)
2. [Hosting-alternativ](#hosting-alternativ)
3. [Databas-setup](#databas-setup)
4. [Environment Variables](#environment-variables)
5. [Docker Deployment](#docker-deployment)
6. [Kubernetes Deployment](#kubernetes-deployment)
7. [CI/CD Setup](#cicd-setup)
8. [SSL/HTTPS Setup](#sslhttps-setup)
9. [DNS & Domain](#dns--domain)
10. [Monitoring & Logging](#monitoring--logging)
11. [Backup & Disaster Recovery](#backup--disaster-recovery)
12. [Performance Optimization](#performance-optimization)
13. [Security Checklist](#security-checklist)
14. [Go-Live Checklist](#go-live-checklist)

---

## 🎯 Förberedelser

### Vad du behöver ha klart:

- ✅ Domain-namn (t.ex. `seoplatform.com`)
- ✅ Hosting-provider vald (se alternativ nedan)
- ✅ SSL-certifikat (Let's Encrypt eller köpt)
- ✅ SMTP-konto för emails (Gmail, SendGrid, AWS SES)
- ✅ Stripe-konto för betalningar (Production mode)
- ✅ Monitoring-konto (Sentry, New Relic - valfritt)

### Tekniska krav:

- **Server:** Minimum 4 CPU cores, 8GB RAM
- **Database:** PostgreSQL 16+ med minst 20GB storage
- **Cache:** Redis 7+ med 2GB RAM
- **Storage:** 50GB+ SSD för applikation och logs

---

## 🏢 Hosting-alternativ

### Option 1: DigitalOcean (Rekommenderat för start)

**Fördelar:**
- Enkelt att sätta upp
- Bra priser ($50-100/månad för start)
- Managed PostgreSQL och Redis
- Built-in monitoring

**Setup:**
1. Skapa DigitalOcean-konto
2. Skapa Droplet (Ubuntu 22.04, 4GB RAM, 2 vCPUs)
3. Skapa Managed PostgreSQL Database
4. Skapa Managed Redis
5. Konfigurera DNS
6. Deploy via Docker eller Kubernetes

**Kostnad:** ~$80/månad (Droplet + Database + Redis)

---

### Option 2: AWS (För skalning)

**Fördelar:**
- Högst skalbarhet
- Professionell infrastruktur
- Omfattande tjänster

**Setup:**
1. ECS/EKS för containers
2. RDS PostgreSQL
3. ElastiCache Redis
4. CloudFront CDN
5. Route53 DNS
6. S3 för static files

**Terraform finns i:** `infrastructure/terraform/aws/`

**Kostnad:** ~$150-300/månad (beroende på trafik)

---

### Option 3: Render.com (Snabbast att komma igång)

**Fördelar:**
- Noll konfiguration
- Auto-deploy från GitHub
- Free SSL
- Managed PostgreSQL

**Setup:**
1. Anslut GitHub repo
2. Skapa Web Service (Backend)
3. Skapa Static Site (Frontend)
4. Skapa PostgreSQL Database
5. Skapa Redis
6. Konfigurera environment variables

**Kostnad:** ~$60/månad (Starter plan)

---

### Option 4: Kubernetes (Production-grade)

**Fördelar:**
- Högst kontroll
- Auto-scaling
- High availability
- Zero-downtime deploys

**Setup:**
Använd våra Helm charts:
```bash
cd infrastructure/helm/seo-platform
helm install seo-platform . -f values-prod.yaml
```

**Hosting för K8s:**
- DigitalOcean Kubernetes: ~$100/månad
- AWS EKS: ~$150/månad
- Google GKE: ~$150/månad

---

## 🗄️ Databas-setup

### Steg 1: Skapa PostgreSQL Database

**För Managed Database (DigitalOcean/AWS RDS):**
```bash
# Anslut till din database
psql -h your-db-host -U doadmin -d defaultdb

# Skapa database
CREATE DATABASE seo_platform;

# Skapa användare
CREATE USER seo_user WITH PASSWORD 'strong_password_here';

# Ge rättigheter
GRANT ALL PRIVILEGES ON DATABASE seo_platform TO seo_user;

# Anslut till ny database
\c seo_platform

# Kör schema
\i seo-platform-database-complete.sql
```

### Steg 2: Verifiera Schema

```bash
psql -h your-db-host -U seo_user -d seo_platform

# Lista alla tabeller
\dt

# Kontrollera extensions
\dx
```

Du bör se:
- ✅ 42+ tabeller
- ✅ Extensions: uuid-ossp, pgcrypto, pg_trgm, btree_gin

### Steg 3: Kör Migrations (alternativ)

```bash
cd backend
npm run migration:run
```

### Steg 4: Seed Demo Data

```bash
cd backend
npm run seed
```

Detta skapar:
- Demo admin: `admin@demo.seoplatform.com` / `Demo123!@#`
- 2 projekt
- 8 keywords med ranking data
- 4 backlinks
- 3 competitors
- 1 audit med issues

---

## ⚙️ Environment Variables

### Backend (.env.production)

**Kritiska variabler att sätta:**

```bash
# Application
NODE_ENV=production
PORT=3000

# Database (från din hosting provider)
DATABASE_HOST=your-db-host.db.ondigitalocean.com
DATABASE_PORT=25060
DATABASE_USER=seo_user
DATABASE_PASSWORD=your_secure_password
DATABASE_NAME=seo_platform
DATABASE_SSL=true

# JWT Secrets (GENERERA NYA!)
JWT_SECRET=$(openssl rand -base64 32)
JWT_REFRESH_SECRET=$(openssl rand -base64 32)

# Redis (från din hosting provider)
REDIS_HOST=your-redis-host
REDIS_PORT=25061
REDIS_PASSWORD=your_redis_password
REDIS_TLS_ENABLED=true

# CORS (ditt domain)
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Frontend URL
FRONTEND_URL=https://yourdomain.com

# Email (t.ex. SendGrid)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your_sendgrid_api_key
SMTP_FROM=noreply@yourdomain.com

# Stripe (Production keys)
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PUBLISHABLE_KEY=pk_live_...

# Monitoring (valfritt)
SENTRY_DSN=https://...@sentry.io/...

# Swagger (disable i production)
SWAGGER_ENABLED=false
```

### Frontend (.env.production)

```bash
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
NEXT_PUBLIC_WS_URL=wss://api.yourdomain.com
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
NEXT_PUBLIC_ENVIRONMENT=production
```

---

## 🐳 Docker Deployment

### Option A: Docker Compose (Enkel VPS)

**1. Förbered servern:**

```bash
# SSH till din server
ssh root@your-server-ip

# Installera Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Installera Docker Compose
apt install docker-compose-plugin

# Klona repo
git clone https://github.com/yourusername/seo-intelligence-platform.git
cd seo-intelligence-platform
```

**2. Konfigurera environment:**

```bash
# Backend
cd backend
cp .env.production .env
# Redigera .env med dina production-värden
nano .env

# Frontend
cd ../frontend
cp .env.production .env.local
# Redigera .env.local
nano .env.local

# Tillbaka till root
cd ..
```

**3. Starta med Docker Compose:**

```bash
# Bygg images
docker-compose -f docker-compose.yml build

# Starta alla services
docker-compose -f docker-compose.yml up -d

# Kontrollera status
docker-compose ps

# Se logs
docker-compose logs -f
```

**4. Kör database migrations:**

```bash
# Kör schema
docker exec -i seo-platform-db psql -U seo_user -d seo_platform < seo-platform-database-complete.sql

# Seed demo data
docker exec seo-platform-backend npm run seed
```

**5. Verifiera:**

```bash
curl http://localhost:3000/api/v1/health
# Bör returnera: {"status":"ok"}

curl http://localhost:3001
# Bör returnera: Frontend HTML
```

---

### Option B: Separata Docker Containers

**1. Bygg backend:**

```bash
cd backend
docker build -t seo-backend:latest .
docker run -d \
  --name seo-backend \
  -p 3000:3000 \
  --env-file .env \
  seo-backend:latest
```

**2. Bygg frontend:**

```bash
cd frontend
docker build -t seo-frontend:latest .
docker run -d \
  --name seo-frontend \
  -p 3001:3000 \
  --env-file .env.local \
  seo-frontend:latest
```

---

## ☸️ Kubernetes Deployment

**För production-grade deployment med auto-scaling:**

### 1. Installera kubectl och helm

```bash
# macOS
brew install kubectl helm

# Ubuntu
snap install kubectl --classic
snap install helm --classic
```

### 2. Konfigurera kubectl

```bash
# DigitalOcean
doctl kubernetes cluster kubeconfig save your-cluster-name

# AWS
aws eks update-kubeconfig --name your-cluster-name

# Verifiera
kubectl get nodes
```

### 3. Skapa namespace

```bash
kubectl create namespace seo-platform
```

### 4. Skapa secrets

```bash
# Database credentials
kubectl create secret generic db-credentials \
  --from-literal=host=your-db-host \
  --from-literal=password=your-db-password \
  -n seo-platform

# JWT secrets
kubectl create secret generic jwt-secrets \
  --from-literal=secret=$(openssl rand -base64 32) \
  --from-literal=refresh-secret=$(openssl rand -base64 32) \
  -n seo-platform

# Stripe keys
kubectl create secret generic stripe-keys \
  --from-literal=secret-key=sk_live_... \
  --from-literal=webhook-secret=whsec_... \
  -n seo-platform
```

### 5. Deploy med Helm

```bash
cd infrastructure/helm/seo-platform

# Redigera values-prod.yaml med dina värden
nano values-prod.yaml

# Deploy
helm install seo-platform . \
  -f values-prod.yaml \
  -n seo-platform

# Verifiera
kubectl get pods -n seo-platform
kubectl get services -n seo-platform
```

### 6. Setup Ingress (för HTTPS)

```bash
# Installera Nginx Ingress Controller
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx
helm install nginx-ingress ingress-nginx/ingress-nginx -n seo-platform

# Installera cert-manager för Let's Encrypt
kubectl apply -f https://github.com/cert-manager/cert-manager/releases/download/v1.13.0/cert-manager.yaml
```

---

## 🔄 CI/CD Setup

### GitHub Actions (Rekommenderat)

**Filer finns redan i:** `.github/workflows/`

**1. Konfigurera secrets i GitHub:**

Gå till: `Settings > Secrets and variables > Actions`

Lägg till:
- `DOCKER_USERNAME`
- `DOCKER_PASSWORD`
- `DIGITALOCEAN_ACCESS_TOKEN` (eller AWS_ACCESS_KEY_ID, etc.)
- `KUBE_CONFIG` (base64-enkodad kubeconfig)
- `PRODUCTION_ENV` (innehåll av .env.production)

**2. Trigger deployment:**

```bash
# Push till main branch triggar auto-deploy
git push origin main

# Eller skapa release
git tag v1.0.0
git push origin v1.0.0
```

**3. Övervaka deployment:**

GitHub > Actions > Se workflow-status

---

## 🔒 SSL/HTTPS Setup

### Option 1: Let's Encrypt (Gratis, automatiskt)

**Med Nginx:**

```bash
# Installera certbot
apt install certbot python3-certbot-nginx

# Generera certifikat
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal sätts upp automatiskt
certbot renew --dry-run
```

**Med Kubernetes:**

Cert-manager hanterar detta automatiskt (se K8s-sektion)

### Option 2: CloudFlare (Gratis + CDN)

1. Lägg till domain i CloudFlare
2. Uppdatera nameservers hos din domainregistrar
3. Aktivera "Full (strict)" SSL/TLS mode
4. CloudFlare hanterar certifikaten automatiskt

**Fördelar:**
- Gratis SSL
- Gratis CDN
- DDoS-skydd
- Cache


---

## 🌐 DNS & Domain

### DNS Records att skapa:

```
A       @               your-server-ip
A       www             your-server-ip
A       api             your-server-ip
CNAME   www             yourdomain.com
TXT     @               "v=spf1 include:_spf.google.com ~all"
```

### För Kubernetes med Load Balancer:

```bash
# Hämta Load Balancer IP
kubectl get svc nginx-ingress -n seo-platform

# Uppdatera DNS
A       @               load-balancer-ip
A       www             load-balancer-ip
A       api             load-balancer-ip
```

---

## 📊 Monitoring & Logging

### Setup Sentry (Error Tracking)

1. Skapa konto på sentry.io
2. Skapa projekt
3. Lägg till DSN i environment variables:

```bash
SENTRY_DSN=https://...@sentry.io/...
NEXT_PUBLIC_SENTRY_DSN=https://...@sentry.io/...
```

### Setup Prometheus & Grafana (Metrics)

```bash
cd infrastructure/monitoring

# Deploy Prometheus
kubectl apply -f prometheus/

# Deploy Grafana
kubectl apply -f grafana/

# Access Grafana
kubectl port-forward -n monitoring svc/grafana 3000:3000
# Open: http://localhost:3000
# Login: admin / admin
```

### Logs med Loki

```bash
# Deploy Loki
kubectl apply -f loki/

# Logs via Grafana
# Grafana > Explore > Loki data source
```

---

## 💾 Backup & Disaster Recovery

### Automated Database Backups

**Script:** `infrastructure/scripts/backup.sh`

```bash
#!/bin/bash
# Kör dagligen via cron

# Backup database
BACKUP_FILE="backup-$(date +%Y%m%d-%H%M%S).sql"
pg_dump -h $DB_HOST -U $DB_USER $DB_NAME > $BACKUP_FILE

# Upload till S3 (eller DigitalOcean Spaces)
aws s3 cp $BACKUP_FILE s3://your-backup-bucket/

# Rensa gamla backups (behåll 30 dagar)
find . -name "backup-*.sql" -mtime +30 -delete
```

**Setup cron:**

```bash
# Redigera crontab
crontab -e

# Lägg till (kör varje natt kl 02:00)
0 2 * * * /path/to/backup.sh
```

### Disaster Recovery Plan

1. **Database:** Återställ från senaste backup
2. **Application:** Deploy från GitHub (auto-rebuild)
3. **Files/Uploads:** Återställ från S3/Spaces
4. **RTO (Recovery Time Objective):** < 1 timme
5. **RPO (Recovery Point Objective):** < 24 timmar

---

## ⚡ Performance Optimization

### 1. Enable Redis Caching

Redan konfigurerat i backend - verifiera att det fungerar:

```bash
# Test Redis connection
redis-cli -h your-redis-host -p 25061 -a your-redis-password ping
# Bör returnera: PONG
```

### 2. CDN Setup

**CloudFlare (Rekommenderat):**
- Sätts upp automatiskt när du använder CloudFlare DNS
- Cache för statiska assets (JS, CSS, images)
- Gratis!

**AWS CloudFront:**
- Konfigurera distribution för frontend
- Cacha `/static/*`, `/_next/*`

### 3. Database Optimization

```sql
-- Kör för att optimera queries
ANALYZE;

-- Setup connection pooling (redan konfigurerat i TypeORM)
-- Max 20 connections per default
```

### 4. Next.js Optimization

```bash
# Frontend är redan optimerad med:
# - Image optimization
# - Code splitting
# - Server-side rendering
# - Static generation där möjligt
```

---

## 🔐 Security Checklist

### Pre-Launch Security:

- [ ] Alla secrets i environment variables (ej i kod)
- [ ] HTTPS/SSL aktiverat
- [ ] CORS konfigurerad med rätt domains
- [ ] Rate limiting aktiverat
- [ ] Helmet.js för security headers
- [ ] Database över SSL/TLS
- [ ] Redis över SSL/TLS
- [ ] JWT secrets slumpmässigt genererade (32+ chars)
- [ ] Bcrypt rounds >= 10
- [ ] Swagger disabled i production (`SWAGGER_ENABLED=false`)
- [ ] File upload limits satta
- [ ] Input validation på alla endpoints
- [ ] XSS protection enabled
- [ ] CSRF protection för forms
- [ ] SQL injection prevention (TypeORM parametrized queries)

### Post-Launch Monitoring:

- [ ] Sentry för error tracking
- [ ] Log aggregation (Loki/CloudWatch)
- [ ] Uptime monitoring (UptimeRobot, Pingdom)
- [ ] Security scanning (Snyk, dependabot)
- [ ] DDoS protection (CloudFlare)

---

## ✅ Go-Live Checklist

### 1 Vecka Före Launch:

- [ ] Produktionsdatabas uppsatt och testad
- [ ] Alla environment variables konfigurerade
- [ ] SSL-certifikat installerat
- [ ] DNS-records konfigurerade
- [ ] Backup-system testat
- [ ] Monitoring setup komplett
- [ ] Load testing genomfört
- [ ] Security audit genomförd

### 1 Dag Före Launch:

- [ ] Final backup av staging data
- [ ] Test av production deployment
- [ ] Verifiera alla integrations fungerar
- [ ] Test email-leverans
- [ ] Test Stripe-betalningar (test mode)
- [ ] Kontrollera alla externa API-nycklar

### Launch Day:

- [ ] Deploy till production
- [ ] Kör database migrations
- [ ] Seed demo data (för demos till kunder)
- [ ] Smoke test alla kritiska features:
  - [ ] User registration
  - [ ] Login
  - [ ] Project creation
  - [ ] Keyword tracking
  - [ ] Audit run
  - [ ] Subscription signup
  - [ ] Payment processing
- [ ] Aktivera Stripe live mode
- [ ] Aktivera monitoring & alerts
- [ ] Uppdatera status page

### Post-Launch:

- [ ] Monitor logs första 24h
- [ ] Verifiera backups körs
- [ ] Test från olika devices/browsers
- [ ] Performance monitoring
- [ ] Customer support setup

---

## 🎯 Recommended Hosting Setup (För att komma igång snabbt)

### Budget-Friendly Start ($80/månad):

**DigitalOcean:**
- Droplet: 4GB RAM, 2 vCPUs ($24/mån)
- Managed PostgreSQL: 2GB RAM ($15/mån)
- Managed Redis: 1GB RAM ($15/mån)
- Spaces (storage): 250GB ($5/mån)
- CloudFlare: Free (SSL + CDN)

**Total: ~$60/månad** (kan hantera 100-1000 användare)

### Professional Setup ($150/månad):

**DigitalOcean Kubernetes:**
- K8s Cluster: 3 nodes, 4GB each ($72/mån)
- Managed PostgreSQL: 4GB RAM ($55/mån)
- Managed Redis: 2GB RAM ($30/mån)
- Load Balancer ($12/mån)
- Monitoring ($10/mån)

**Total: ~$180/månad** (kan hantera 1000-10,000 användare)

---

## 📞 Support & Troubleshooting

### Common Issues:

**Problem:** Database connection errors
**Solution:**
```bash
# Kontrollera connection string
echo $DATABASE_HOST
# Testa connection
psql -h $DATABASE_HOST -U $DATABASE_USER -d $DATABASE_NAME
```

**Problem:** CORS errors
**Solution:**
```bash
# Uppdatera CORS_ORIGINS i backend/.env
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
```

**Problem:** 502 Bad Gateway
**Solution:**
```bash
# Kontrollera backend status
docker logs seo-platform-backend
# Eller i K8s:
kubectl logs -n seo-platform deployment/backend
```

---

## 🎉 Du är nu redo för LIVE!

Efter att ha följt denna guide har du:

✅ En fullt fungerande production deployment
✅ HTTPS/SSL säkerhet
✅ Automated backups
✅ Monitoring & error tracking
✅ Auto-scaling capability
✅ Demo data för customer demos

### Nästa steg: Sälja till kunder!

1. **Setup demo-miljö:** Använd seed data för att visa features
2. **Pricing plans:** Konfigurera i Stripe Dashboard
3. **Marketing site:** Bygg landing page (eller använd white-label features)
4. **Documentation:** Skapa customer-facing docs
5. **Support:** Setup support email/system

---

**Lycka till med försäljningen! 🚀**

*För frågor eller support, se dokumentation i `/docs` eller kontakta dev team.*
