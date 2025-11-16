# ⚡ Quick Start - Deploy till Produktion på 30 Minuter

Den snabbaste vägen från kod till live hosting.

---

## 🎯 Vad du behöver

- Domain-namn (t.ex. `seoplatform.com`)
- Hosting-konto (rekommenderat: Render.com eller DigitalOcean)
- Stripe-konto (för betalningar)
- 30 minuter tid

---

## 🚀 Metod 1: Render.com (Snabbast - 15 min)

### Steg 1: Skapa Render-konto (2 min)

1. Gå till [render.com](https://render.com)
2. Sign up med GitHub
3. Anslut ditt GitHub repository

### Steg 2: Deploy PostgreSQL (3 min)

1. New > PostgreSQL
2. Name: `seo-platform-db`
3. Plan: Starter ($7/month)
4. Create Database
5. **Kopiera Internal Database URL** (sparas för senare)

### Steg 3: Deploy Redis (2 min)

1. New > Redis
2. Name: `seo-platform-redis`
3. Plan: Starter ($7/month)
4. Create Redis
5. **Kopiera Internal Redis URL**

### Steg 4: Deploy Backend (5 min)

1. New > Web Service
2. Connect repository: `seo-intelligence-platform`
3. Name: `seo-platform-backend`
4. Root Directory: `backend`
5. Build Command: `npm install && npm run build`
6. Start Command: `npm run start:prod`
7. Plan: Starter ($7/month)

**Environment Variables:**
```
NODE_ENV=production
PORT=3000
DATABASE_URL=[paste Internal Database URL]
REDIS_URL=[paste Internal Redis URL]
JWT_SECRET=[generera: openssl rand -base64 32]
JWT_REFRESH_SECRET=[generera: openssl rand -base64 32]
CORS_ORIGINS=https://your-frontend-url.onrender.com
STRIPE_SECRET_KEY=sk_test_... (byt till live senare)
SMTP_HOST=smtp.sendgrid.net
SMTP_USER=apikey
SMTP_PASSWORD=[SendGrid API key]
```

8. Create Web Service
9. **Kopiera Backend URL** (t.ex. `https://seo-platform-backend.onrender.com`)

### Steg 5: Setup Database Schema (2 min)

1. Gå till PostgreSQL i Render dashboard
2. Connect (öppnar psql shell)
3. Kör:
```sql
\i /path/to/seo-platform-database-complete.sql
```

Eller via lokal terminal:
```bash
psql [External Database URL från Render]
\i seo-platform-database-complete.sql
```

### Steg 6: Deploy Frontend (5 min)

1. New > Static Site
2. Name: `seo-platform-frontend`
3. Root Directory: `frontend`
4. Build Command: `npm install && npm run build`
5. Publish Directory: `.next`
6. Plan: Free eller Starter ($7/month för custom domain)

**Environment Variables:**
```
NEXT_PUBLIC_API_URL=https://seo-platform-backend.onrender.com/api/v1
NEXT_PUBLIC_WS_URL=wss://seo-platform-backend.onrender.com
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

7. Create Static Site

### Steg 7: Konfigurera Custom Domain (5 min)

1. Gå till Frontend service > Settings
2. Custom Domain > Add Custom Domain
3. Lägg till `yourdomain.com` och `www.yourdomain.com`
4. Följ DNS-instruktioner från Render
5. Uppdatera A/CNAME records hos din domainregistrar
6. Vänta på DNS propagation (5-30 min)
7. SSL aktiveras automatiskt (gratis via Let's Encrypt)

### Steg 8: Seed Demo Data (2 min)

```bash
# Via Render Shell
# Gå till Backend service > Shell
npm run seed
```

### ✅ Klart! Din app är live på `https://yourdomain.com`

**Månadskostnad:** ~$28/month ($7×4 services)

---

## 🚀 Metod 2: DigitalOcean App Platform (20 min)

### Steg 1: Skapa DigitalOcean-konto (2 min)

1. Gå till [digitalocean.com](https://digitalocean.com)
2. Sign up (får $200 credit första 60 dagar)
3. Verifiera email

### Steg 2: Skapa Managed Database (4 min)

1. Create > Databases > PostgreSQL
2. Version: 16
3. Plan: Basic ($15/month)
4. Datacenter: Välj närmaste
5. Database name: `seo-platform`
6. Create Database Cluster
7. **Kopiera connection details**

### Steg 3: Skapa Redis (3 min)

1. Create > Databases > Redis
2. Plan: Basic ($15/month)
3. Create Redis Cluster
4. **Kopiera connection details**

### Steg 4: Deploy med App Platform (8 min)

1. Create > Apps
2. Connect GitHub repository
3. Auto-detect resources (backend + frontend)

**Backend config:**
- Name: `backend`
- Source: `/backend`
- Build: `npm install && npm run build`
- Run: `npm run start:prod`
- HTTP Port: 3000
- Plan: Basic ($12/month)

**Environment:**
```
NODE_ENV=production
DATABASE_HOST=[from step 2]
DATABASE_USER=[from step 2]
DATABASE_PASSWORD=[from step 2]
DATABASE_NAME=seo_platform
REDIS_HOST=[from step 3]
REDIS_PASSWORD=[from step 3]
JWT_SECRET=[openssl rand -base64 32]
JWT_REFRESH_SECRET=[openssl rand -base64 32]
```

**Frontend config:**
- Name: `frontend`
- Source: `/frontend`
- Build: `npm install && npm run build && npm run start`
- HTTP Port: 3000
- Plan: Basic ($12/month)

**Environment:**
```
NEXT_PUBLIC_API_URL=https://backend-[app-name].ondigitalocean.app/api/v1
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

5. Create App
6. Vänta på build & deploy (~5 min)

### Steg 5: Setup Database (2 min)

```bash
# Anslut till database
psql -h [db-host] -U doadmin -d seo_platform

# Kör schema
\i seo-platform-database-complete.sql

# Seed data
# SSH till backend app eller kör via console
npm run seed
```

### Steg 6: Custom Domain (3 min)

1. App > Settings > Domains
2. Add Domain > `yourdomain.com`
3. Update DNS records hos registrar
4. SSL aktiveras automatiskt

### ✅ Klart! Total kostnad: ~$54/month

---

## 🚀 Metod 3: Docker på VPS (Mest kontroll - 30 min)

### Steg 1: Skapa VPS (5 min)

**DigitalOcean Droplet:**
1. Create > Droplets
2. Ubuntu 22.04
3. Plan: 4GB RAM, 2 vCPUs ($24/month)
4. Add SSH key
5. Create Droplet
6. **Kopiera IP-adress**

### Steg 2: Installera Docker (3 min)

```bash
# SSH till server
ssh root@your-droplet-ip

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
apt install docker-compose-plugin -y
```

### Steg 3: Clone Repository (2 min)

```bash
git clone https://github.com/yourusername/seo-intelligence-platform.git
cd seo-intelligence-platform
```

### Steg 4: Konfigurera Environment (5 min)

```bash
# Backend
cd backend
cp .env.production .env

# Redigera med dina värden
nano .env
# Ändra:
# - JWT secrets (generera nya)
# - Database credentials
# - Redis credentials
# - Stripe keys
# - SMTP settings

# Frontend
cd ../frontend
cp .env.production .env.local
nano .env.local
# Uppdatera API URLs till din domain/IP

cd ..
```

### Steg 5: Start All Services (10 min)

```bash
# Start infrastructure
cd infrastructure/docker
docker-compose up -d

# Vänta 30 sekunder för PostgreSQL
sleep 30

# Setup database
docker exec -i seo-postgres psql -U seo_user -d seo_platform < ../../seo-platform-database-complete.sql

# Tillbaka till root och bygg apps
cd ../..

# Bygg och starta
docker-compose up -d --build

# Kontrollera status
docker-compose ps

# Följ logs
docker-compose logs -f
```

### Steg 6: Setup Nginx & SSL (5 min)

```bash
# Installera Nginx
apt install nginx certbot python3-certbot-nginx -y

# Kopiera Nginx config
cp nginx/nginx.conf /etc/nginx/sites-available/seoplatform
ln -s /etc/nginx/sites-available/seoplatform /etc/nginx/sites-enabled/

# Test config
nginx -t

# Starta Nginx
systemctl restart nginx

# Setup SSL (byt ut yourdomain.com)
certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
certbot renew --dry-run
```

### Steg 7: Seed Demo Data (2 min)

```bash
docker exec seo-platform-backend npm run seed
```

### Steg 8: Configure DNS (3 min)

Hos din domain registrar, lägg till:

```
A       @       your-droplet-ip
A       www     your-droplet-ip
A       api     your-droplet-ip
```

Vänta 5-30 minuter på DNS propagation.

### ✅ Klart! Kostnad: $24/month (bara VPS)

---

## 🎯 Post-Deployment Checklist

Efter deployment, testa:

### 1. Basic Functionality
```bash
# Test backend health
curl https://api.yourdomain.com/health

# Test frontend
curl https://yourdomain.com

# Test Swagger docs (om enabled)
# https://api.yourdomain.com/api/docs
```

### 2. User Flow
- [ ] Öppna `https://yourdomain.com`
- [ ] Gå till `/register`
- [ ] Skapa konto
- [ ] Logga in
- [ ] Skapa projekt
- [ ] Lägg till keyword
- [ ] Kontrollera dashboard

### 3. Betalningar (Test Mode)
- [ ] Gå till Subscription/Billing
- [ ] Välj plan
- [ ] Test checkout (use Stripe test card: 4242 4242 4242 4242)
- [ ] Verifiera subscription skapades

### 4. Integrations
- [ ] Test email (registration confirmation)
- [ ] Test WebSocket (notifications)
- [ ] Test API endpoints via Swagger

---

## 🔧 Common Issues & Fixes

### Issue: "Cannot connect to database"
```bash
# Kontrollera database är uppe
docker ps | grep postgres
# eller på managed DB, kontrollera connection string

# Test connection
psql -h [host] -U [user] -d [database]
```

### Issue: "CORS error in browser"
```bash
# Uppdatera backend/.env
CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

# Restart backend
docker-compose restart backend
```

### Issue: "502 Bad Gateway"
```bash
# Check backend logs
docker logs seo-platform-backend --tail 100

# Check if backend is running
docker ps | grep backend

# Restart backend
docker-compose restart backend
```

### Issue: "npm install fails"
```bash
# Clear cache
npm cache clean --force

# Remove node_modules
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

---

## 📊 Performance Tips

### 1. Enable CloudFlare (Gratis CDN + SSL)

1. Lägg till domain på cloudflare.com
2. Uppdatera nameservers hos registrar
3. SSL/TLS mode: Full (strict)
4. Auto minify: CSS, JS, HTML
5. Brotli compression: On
6. Cache Level: Standard

**Result:** 30-50% snabbare för användare globalt

### 2. Database Connection Pooling

Redan konfigurerat i TypeORM:
```typescript
max: 20 connections
connectionTimeoutMillis: 5000
```

### 3. Redis Caching

Redan implementerat för:
- API responses
- Session data
- Rate limiting

---

## 💰 Cost Comparison

| Hosting Option | Monthly Cost | Users Supported | Scaling |
|---------------|-------------|-----------------|---------|
| **Render.com** | $28 | 100-500 | Manual |
| **DigitalOcean App** | $54 | 500-2000 | Auto |
| **VPS + Docker** | $24 | 500-1000 | Manual |
| **Kubernetes** | $100+ | 1000+ | Auto |

---

## 🎉 Du är LIVE!

Din SEO Intelligence Platform är nu live och redo att ta emot betalande kunder!

### Nästa Steg:

1. **Marketing:** Skapa landing page, pitch deck
2. **Pricing:** Konfigurera planer i Stripe
3. **Demo:** Använd demo account för att visa features
4. **Support:** Setup email (support@yourdomain.com)
5. **Analytics:** Lägg till Google Analytics
6. **Monitoring:** Setup Sentry för error tracking

---

## 📞 Support

- 📖 Full docs: `/PRODUCTION_DEPLOYMENT_GUIDE.md`
- 🐛 Issues: GitHub Issues
- 💬 Questions: GitHub Discussions

**Lycka till med försäljningen! 🚀💰**
