# Guide: Integrera Externa Repos i SEO Intelligence Platform

## Sammanfattning

Du vill integrera **BACOWR** och **SEI-X** från dina separata repositories till detta projekt. Det finns flera strategier för att göra detta, och valet beror på hur du vill hantera framtida uppdateringar.

## Nuvarande Struktur

SEO Intelligence Platform har redan platshållare för dessa tjänster:

```
seo-intelligence-platform/
├── services/
│   ├── bacowr/          # Platshållare för AI content generation
│   │   ├── api/
│   │   ├── config/
│   │   ├── core/
│   │   └── ...
│   └── sei-x/           # Platshållare för semantic intelligence
│       ├── algorithms/
│       ├── api/
│       ├── core/
│       └── ...
└── ...
```

## Rekommenderade Strategier

### Strategi 1: Direkt Kopiering (Enklast) ✅ **REKOMMENDERAD**

**Fördelar:**
- Enkel implementation
- All kod i en plats
- Inga externa beroenden
- Fullständig kontroll

**Nackdelar:**
- Manuell synkronisering om du uppdaterar ursprungsrepos

**Hur du gör:**

```bash
# 1. Klona dina separata repos till en temporär plats
cd /tmp
git clone https://github.com/robwestz/BACOWR
git clone https://github.com/robwestz/SEI-X

# 2. Ta bort .git mappen (för att inte skapa submodule)
rm -rf /tmp/BACOWR/.git
rm -rf /tmp/SEI-X/.git

# 3. Kopiera innehållet till services/
# OBS: Ta först backup av befintliga platshållare
cd /path/to/seo-intelligence-platform
mv services/bacowr services/bacowr.backup
mv services/sei-x services/sei-x.backup

# 4. Kopiera nya repos
cp -r /tmp/BACOWR services/bacowr
cp -r /tmp/SEI-X services/sei-x

# 5. Jämför och migrera eventuell konfiguration från backup
# Titta speciellt på .env.example, Dockerfile, requirements.txt

# 6. Commita ändringarna
git add services/bacowr services/sei-x
git commit -m "feat: Integrate full BACOWR and SEI-X implementations"
```

---

### Strategi 2: Git Subtree (Avancerat)

**Fördelar:**
- Behåller git-historik
- Kan synka med ursprungsrepo
- Ingen separat konfiguration

**Nackdelar:**
- Mer komplex git-hantering
- Kan bli förvirrande med commits

**Hur du gör:**

```bash
# Lägg till BACOWR som subtree
git subtree add --prefix=services/bacowr-full https://github.com/robwestz/BACOWR main --squash

# Lägg till SEI-X som subtree
git subtree add --prefix=services/sei-x-full https://github.com/robwestz/SEI-X main --squash

# För att uppdatera senare:
git subtree pull --prefix=services/bacowr-full https://github.com/robwestz/BACOWR main --squash
```

---

### Strategi 3: Git Submodules (Avancerat)

**Fördelar:**
- Tydlig separation
- Enkelt att uppdatera till senaste version
- Referenser till specifika commits

**Nackdelar:**
- Kräver extra steg vid kloning (`git clone --recursive`)
- Kan vara förvirrande för nya utvecklare
- CI/CD konfiguration blir mer komplex

**Hur du gör:**

```bash
# Lägg till BACOWR som submodule
git submodule add https://github.com/robwestz/BACOWR services/bacowr-module

# Lägg till SEI-X som submodule
git submodule add https://github.com/robwestz/SEI-X services/sei-x-module

# Commita .gitmodules
git add .gitmodules services/bacowr-module services/sei-x-module
git commit -m "feat: Add BACOWR and SEI-X as submodules"
```

---

## Integrationskonfiguration

### Docker Compose Integration

Efter att du kopierat repos behöver du säkerställa att `docker-compose.local.yml` konfigureras korrekt:

```yaml
services:
  bacowr:
    build:
      context: ./services/bacowr
      dockerfile: Dockerfile
    ports:
      - "8001:8001"
    environment:
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
    volumes:
      - ./services/bacowr:/app
    depends_on:
      - redis
      - postgres

  sei-x:
    build:
      context: ./services/sei-x
      dockerfile: Dockerfile
    ports:
      - "8002:8002"
    volumes:
      - ./services/sei-x:/app
    depends_on:
      - redis
```

### Backend Integration (NestJS)

Backend-modulerna finns redan i:
- `backend/src/modules/bacowr/` - Gateway för BACOWR API
- `backend/src/modules/sei-x/` - Gateway för SEI-X API

Dessa behöver konfigureras med rätt URL:er i `.env`:

```env
BACOWR_API_URL=http://localhost:8001
SEI_X_API_URL=http://localhost:8002
```

---

## Filstrukturjämförelse

### BACOWR Original vs Platshållare

| Original (BACOWR repo)    | Platshållare (services/bacowr) |
|---------------------------|-------------------------------|
| `/api/`                   | ✓ `/api/`                    |
| `/config/`                | ✓ `/config/`                 |
| `/src/`                   | → Saknas (core logic)         |
| `/frontend/`              | → Saknas                      |
| `/schemas/`               | → Saknas                      |
| `/storage/`               | → Saknas                      |
| `/tests/`                 | → Saknas                      |
| `main.py`                 | → Saknas                      |

### SEI-X Original vs Platshållare

| Original (SEI-X repo)     | Platshållare (services/sei-x) |
|---------------------------|-------------------------------|
| `/sie_x/`                 | → `/core/` (liknande)         |
| `/admin-dashboard/`       | → Saknas                      |
| `/demo/`                  | → Saknas                      |
| `/sdk/`                   | → Saknas                      |
| `/use_cases/`             | → Saknas                      |

---

## Rekommenderad Handlingsplan

### Steg 1: Backup

```bash
# Skapa backup av nuvarande platshållare
mkdir -p backups/services
cp -r services/bacowr backups/services/bacowr-placeholder
cp -r services/sei-x backups/services/sei-x-placeholder
```

### Steg 2: Kopiera repos (Strategi 1)

```bash
# Temporär kloning och kopiering
cd /tmp
git clone --depth 1 https://github.com/robwestz/BACOWR
git clone --depth 1 https://github.com/robwestz/SEI-X

# Ta bort git-mappar
rm -rf BACOWR/.git SEI-X/.git

# Flytta till projekt
rm -rf /path/to/seo-intelligence-platform/services/bacowr
rm -rf /path/to/seo-intelligence-platform/services/sei-x
mv BACOWR /path/to/seo-intelligence-platform/services/bacowr
mv SEI-X /path/to/seo-intelligence-platform/services/sei-x
```

### Steg 3: Verifiera integration

```bash
cd /path/to/seo-intelligence-platform

# Testa BACOWR
cd services/bacowr
pip install -r requirements.txt
# Verifiera att Python-filerna finns och kan importeras
python -c "import os; assert os.path.exists('main.py') or os.path.exists('api/main.py'), 'Main file missing'; print('BACOWR OK')"

# Testa SEI-X  
cd ../sei-x
pip install -r requirements.txt
# Verifiera att sie_x-paketet finns och kan importeras
python -c "import os; assert os.path.exists('sie_x/__init__.py'), 'sie_x package missing'; print('SEI-X OK')"
```

### Steg 4: Docker build test

```bash
cd /path/to/seo-intelligence-platform

# Bygga Docker images
docker build -t bacowr:local services/bacowr
docker build -t sei-x:local services/sei-x
```

### Steg 5: Commita

```bash
git add services/bacowr services/sei-x
git commit -m "feat: Replace placeholders with full BACOWR and SEI-X implementations"
git push
```

---

## Viktiga Filer att Kontrollera

Efter integrationen, kontrollera att dessa filer fungerar:

### BACOWR
- [ ] `services/bacowr/api/main.py` - FastAPI app
- [ ] `services/bacowr/requirements.txt` - Python dependencies
- [ ] `services/bacowr/Dockerfile` - Container build
- [ ] `services/bacowr/.env.example` - Miljövariabler

### SEI-X
- [ ] `services/sei-x/sie_x/__init__.py` - Python package
- [ ] `services/sei-x/requirements.txt` - Python dependencies
- [ ] `services/sei-x/Dockerfile` - Container build

---

## Sammanfattning

**Rekommendation:** Använd **Strategi 1 (Direkt Kopiering)** för enkelhetens skull. Detta ger dig:

1. All kod på en plats
2. Enkel deployment
3. Inga submodule-komplikationer
4. Behåller möjligheten att manuellt synka vid behov

Om du sedan gör ändringar i de integrerade versionerna som du vill pusha tillbaka till ursprungsrepos, kan du göra det manuellt genom att kopiera relevanta filer.

---

*Guide skapad: 2025-11-27*
*Gäller: BACOWR och SEI-X integration i SEO Intelligence Platform*
