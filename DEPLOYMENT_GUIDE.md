# 🚀 SEO Intelligence Platform - Produktions Deployment Guide

Denna guide beskriver hur du deployar SEO Intelligence Platform till produktion på din egen server eller molntjänst.

## 📋 Innehållsförteckning

1. [Översikt](#översikt)
2. [Förutsättningar](#förutsättningar)
3. [Infrastruktur Setup](#infrastruktur-setup)
4. [Initial Deployment](#initial-deployment)
5. [SSL/TLS Konfiguration](#ssltls-konfiguration)
6. [Domänkonfiguration](#domänkonfiguration)
7. [Uppdatera Deployment](#uppdatera-deployment)
8. [Skalning](#skalning)
9. [Backup och Återställning](#backup-och-återställning)
10. [Övervakning](#övervakning)
11. [Säkerhet](#säkerhet)

---

## Översikt

Plattformen kan deployас på flera sätt:

1. **Självhostad** - På din egen server (VPS, dedikerad server)
2. **Cloud Provider** - AWS, Azure, Google Cloud, DigitalOcean
3. **Kubernetes** - För enterprise-skalning
4. **Docker Swarm** - För mellanstor skalning

Denna guide fokuserar på **självhostad deployment** med Docker Compose.

---

## Förutsättningar

### Server Krav

**Minimum (för testmiljö):**
- 4 CPU cores
- 16 GB RAM
- 100 GB SSD
- Ubuntu 22.04 LTS eller senare

**Rekommenderat (för produktion):**
- 8+ CPU cores
- 32+ GB RAM
- 500+ GB SSD (NVMe)
- Ubuntu 22.04 LTS

### Mjukvara

```bash
# Uppdatera systemet
sudo apt update && sudo apt upgrade -y

# Installera Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Installera Docker Compose
sudo apt install docker-compose-plugin

# Verifiera installation
docker --version
docker compose version
```

### Domän

- En registrerad domän (t.ex. `dindomän.se`)
- DNS-konfiguration med åtkomst
- A-record som pekar till serverns IP

### Externa Tjänster

För produktion rekommenderas externa hanterade tjänster:

- **PostgreSQL**: AWS RDS, Azure Database, eller DigitalOcean Managed Database
- **MongoDB**: MongoDB Atlas, AWS DocumentDB
- **Redis**: AWS ElastiCache, Redis Cloud
- **Email**: SendGrid, AWS SES, Mailgun
- **Storage**: AWS S3, Azure Blob Storage

---

## Infrastruktur Setup

### 1. Skapa användare för deployment

```bash
# Skapa deployment användare
sudo adduser deploy
sudo usermod -aG docker deploy
sudo usermod -aG sudo deploy

# Byt till deploy användare
su - deploy
```

### 2. Sätt upp firewall

```bash
# Aktivera UFW
sudo ufw enable

# Tillåt SSH
sudo ufw allow 22/tcp

# Tillåt HTTP och HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Verifiera
sudo ufw status
```

### 3. Konfigurera externa databaser (om använt)

#### PostgreSQL (AWS RDS exempel)

```bash
# Skapa RDS instance via AWS Console eller CLI
aws rds create-db-instance \
    --db-instance-identifier seo-platform-db \
    --db-instance-class db.t3.medium \
    --engine postgres \
    --engine-version 16.1 \
    --master-username seo_admin \
    --master-user-password "SecurePassword123!" \
    --allocated-storage 100 \
    --storage-type gp3 \
    --backup-retention-period 7 \
    --multi-az

# Notera endpoint URL från output
```

#### MongoDB Atlas

1. Gå till https://cloud.mongodb.com
2. Skapa ny cluster
3. Skapa database user
4. Whitelist serverns IP
5. Kopiera connection string

#### Redis (AWS ElastiCache exempel)

```bash
# Skapa Redis cluster
aws elasticache create-cache-cluster \
    --cache-cluster-id seo-platform-redis \
    --cache-node-type cache.t3.medium \
    --engine redis \
    --engine-version 7.0 \
    --num-cache-nodes 1 \
    --security-group-ids sg-xxxxx

# Notera endpoint från output
```

---

## Initial Deployment

### 1. Klona projektet

```bash
cd /home/deploy
git clone https://github.com/robwestz/seo-intelligence-platform.git
cd seo-intelligence-platform
```

### 2. Konfigurera miljövariabler

```bash
# Kopiera produktionsmall
cp .env.production.example .env.production

# Redigera med dina credentials
nano .env.production
```

**Viktiga inställningar att uppdatera:**

```bash
# Domän
APP_DOMAIN=dindomän.se
LETSENCRYPT_EMAIL=admin@dindomän.se

# Databaser (externa)
POSTGRES_HOST=din-rds-endpoint.region.rds.amazonaws.com
POSTGRES_PASSWORD=DittSäkraLösenord

MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/seo_crawl_data

REDIS_HOST=din-redis.cache.amazonaws.com
REDIS_PASSWORD=DittRedisLösenord

# JWT Secrets (generera starka nycklar)
JWT_SECRET=$(openssl rand -base64 64)
JWT_REFRESH_SECRET=$(openssl rand -base64 64)

# API Nycklar
STRIPE_SECRET_KEY=sk_live_...
GOOGLE_CLIENT_ID=...
# etc.
```

### 3. Kör deployment-skriptet

```bash
# Gör skriptet körbart
chmod +x scripts/deploy-production.sh

# Initial deployment
./scripts/deploy-production.sh --initial
```

Detta kommer att:
1. Sätta upp SSL-certifikat via Let's Encrypt
2. Konfigurera nginx
3. Bygga Docker images
4. Starta alla tjänster
5. Köra databas migrations

### 4. Verifiera deployment

```bash
# Kontrollera att alla containers körs
docker-compose -f infrastructure/docker/docker-compose.prod.yml ps

# Kontrollera loggar
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs

# Testa backend
curl https://api.dindomän.se/health

# Testa frontend
curl https://dindomän.se
```

---

## SSL/TLS Konfiguration

### Automatisk SSL med Let's Encrypt (Rekommenderat)

Let's Encrypt konfigureras automatiskt av deployment-skriptet.

**Förnya certifikat manuellt:**
```bash
sudo certbot renew
```

**Automatisk förnyelse:**
```bash
# Lägg till cron job
sudo crontab -e

# Lägg till:
0 0 * * * certbot renew --quiet && docker-compose -f /home/deploy/seo-intelligence-platform/infrastructure/docker/docker-compose.prod.yml exec nginx nginx -s reload
```

### Anpassade SSL-certifikat

Om du har egna certifikat:

```bash
# Kopiera certifikat
sudo cp your-cert.pem infrastructure/nginx/ssl/fullchain.pem
sudo cp your-key.pem infrastructure/nginx/ssl/privkey.pem
sudo cp your-chain.pem infrastructure/nginx/ssl/chain.pem

# Sätt rättigheter
sudo chmod 644 infrastructure/nginx/ssl/*.pem
sudo chown deploy:deploy infrastructure/nginx/ssl/*.pem

# Ladda om nginx
docker-compose -f infrastructure/docker/docker-compose.prod.yml exec nginx nginx -s reload
```

---

## Domänkonfiguration

### DNS Setup

Konfigurera följande DNS-records hos din domänleverantör:

```
# Huvud domän
dindomän.se          A     DIN.SERVER.IP.ADRESS

# WWW
www.dindomän.se      A     DIN.SERVER.IP.ADRESS
# eller CNAME
www.dindomän.se      CNAME dindomän.se

# API subdomain (valfritt)
api.dindomän.se      A     DIN.SERVER.IP.ADRESS

# App subdomain (valfritt)
app.dindomän.se      A     DIN.SERVER.IP.ADRESS
```

### Nginx Konfiguration för Subdomains

Om du använder subdomains, uppdatera `infrastructure/nginx/production.conf`:

```nginx
# API subdomain
server {
    listen 443 ssl http2;
    server_name api.dindomän.se;

    # SSL certifikat
    ssl_certificate /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    location / {
        proxy_pass http://backend;
        # ... proxy headers
    }
}

# Main app
server {
    listen 443 ssl http2;
    server_name dindomän.se www.dindomän.se;

    location / {
        proxy_pass http://frontend;
        # ... proxy headers
    }
}
```

---

## Uppdatera Deployment

### Standard Uppdatering

```bash
# Navigera till projektet
cd /home/deploy/seo-intelligence-platform

# Pull senaste ändringar
git pull origin main

# Kör uppdatering
./scripts/deploy-production.sh --update --backup
```

Detta gör:
1. Skapar backup av databaser
2. Bygger nya Docker images
3. Kör rolling update (minimal downtime)
4. Kör databas migrations
5. Rensar gamla images

### Zero-Downtime Update

För verkligt zero-downtime, använd Blue-Green deployment:

```bash
# Starta nya versionen på alternativa portar
docker-compose -f infrastructure/docker/docker-compose.prod.yml \
    -p seo-platform-green up -d

# Testa nya versionen
curl http://localhost:3002/health

# Byt i nginx
# Uppdatera upstream i nginx.conf
docker-compose -f infrastructure/docker/docker-compose.prod.yml exec nginx nginx -s reload

# Ta bort gamla versionen
docker-compose -f infrastructure/docker/docker-compose.prod.yml \
    -p seo-platform-blue down
```

---

## Skalning

### Horisontell Skalning med Docker Compose

```bash
# Skala specifika tjänster
docker-compose -f infrastructure/docker/docker-compose.prod.yml \
    up -d --scale backend=3 --scale frontend=3

# Skala crawler för högre genomströmning
docker-compose -f infrastructure/docker/docker-compose.prod.yml \
    up -d --scale crawler=10
```

### Load Balancing

Nginx hanterar automatiskt load balancing mellan replicas.

För avancerad load balancing, använd HAProxy eller Traefik.

### Kubernetes Deployment

För enterprise-skalning:

```bash
# Skapa Kubernetes manifests
kubectl create namespace seo-platform

# Deploy med Helm (exempel)
helm install seo-platform ./infrastructure/k8s/helm-chart \
    --namespace seo-platform \
    --set replicaCount=5
```

---

## Backup och Återställning

### Automatiska Backups

```bash
# Skapa backup-skript
cat > /home/deploy/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/home/deploy/backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

# Backup PostgreSQL
docker-compose -f /home/deploy/seo-intelligence-platform/infrastructure/docker/docker-compose.prod.yml \
    exec -T postgres pg_dump -U seo_admin seo_platform_prod \
    > "$BACKUP_DIR/postgres.sql"

# Backup till S3
aws s3 sync "$BACKUP_DIR" s3://seo-platform-backups/

# Rensa gamla backups (behåll 30 dagar)
find /home/deploy/backups -type d -mtime +30 -exec rm -rf {} \;
EOF

chmod +x /home/deploy/backup.sh

# Schemalägg med cron
crontab -e
# Lägg till: 0 2 * * * /home/deploy/backup.sh
```

### Manuell Backup

```bash
./scripts/deploy-production.sh --backup
```

### Återställning

```bash
# Från backup
./scripts/deploy-production.sh --rollback

# Eller manuellt
cat backup.sql | docker-compose -f infrastructure/docker/docker-compose.prod.yml \
    exec -T postgres psql -U seo_admin -d seo_platform_prod
```

---

## Övervakning

### Health Checks

```bash
# Automatiska health checks via cron
cat > /home/deploy/health-check.sh << 'EOF'
#!/bin/bash
if ! curl -f https://dindomän.se/health > /dev/null 2>&1; then
    echo "Health check failed!" | mail -s "SEO Platform Down" admin@dindomän.se
    docker-compose -f /home/deploy/seo-intelligence-platform/infrastructure/docker/docker-compose.prod.yml restart
fi
EOF

chmod +x /home/deploy/health-check.sh
crontab -e
# Lägg till: */5 * * * * /home/deploy/health-check.sh
```

### Loggar

```bash
# Centraliserad loggning
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs -f

# Exportera till fil
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs \
    > /var/log/seo-platform.log

# Använd log rotation
sudo apt install logrotate
```

### Metrics med Prometheus + Grafana

```bash
# Lägg till i docker-compose.prod.yml
cd infrastructure/monitoring
docker-compose up -d

# Öppna Grafana
open http://server-ip:3030
```

---

## Säkerhet

### Säkerhetschecklista

- [ ] Använd starka lösenord och secrets
- [ ] Aktivera firewall (UFW)
- [ ] SSL/TLS certifikat konfigurerade
- [ ] Regelbundna säkerhetsuppdateringar
- [ ] Rate limiting aktiverat
- [ ] CORS korrekt konfigurerad
- [ ] Secrets i miljövariabler (aldrig i kod)
- [ ] Regelbundna backups
- [ ] Övervakning och alerts
- [ ] 2FA för admin-konton

### Hårdning

```bash
# Automatiska säkerhetsuppdateringar
sudo apt install unattended-upgrades
sudo dpkg-reconfigure --priority=low unattended-upgrades

# Fail2ban för SSH-skydd
sudo apt install fail2ban
sudo systemctl enable fail2ban

# Disable root login
sudo nano /etc/ssh/sshd_config
# Sätt: PermitRootLogin no
sudo systemctl restart sshd
```

### Secrets Management

För produktion, använd secrets management:

- **AWS Secrets Manager**
- **Azure Key Vault**
- **HashiCorp Vault**

---

## Vanliga Problem

### Problem: 502 Bad Gateway

```bash
# Kontrollera backend
docker-compose -f infrastructure/docker/docker-compose.prod.yml logs backend

# Starta om backend
docker-compose -f infrastructure/docker/docker-compose.prod.yml restart backend
```

### Problem: SSL-certifikat inte förnyat

```bash
# Manuell förnyelse
sudo certbot renew --force-renewal

# Kopiera nya certifikat
sudo cp /etc/letsencrypt/live/dindomän.se/* infrastructure/nginx/ssl/

# Ladda om nginx
docker-compose -f infrastructure/docker/docker-compose.prod.yml exec nginx nginx -s reload
```

### Problem: Databasen går full

```bash
# Kontrollera diskutrymme
df -h

# Rensa gamla loggar
docker system prune -a

# Öka volym-storlek (om möjligt)
# eller migrera till extern databas
```

---

## Support och Nästa Steg

- **Lokal utveckling**: [LOCAL_SETUP_GUIDE.md](./LOCAL_SETUP_GUIDE.md)
- **API Dokumentation**: https://dindomän.se/api/docs
- **GitHub Issues**: https://github.com/robwestz/seo-intelligence-platform/issues

---

**Lycka till med din produktion! 🎉**
