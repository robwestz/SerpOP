# 🚀 STARTPROMPT - Project Rescue & Integration

## 📋 UPPDRAG: RÄDDA OCH FÖRENA SEO-PLATTFORMEN

Du står inför ett projekt där **två databasprojekt har slagits ihop** och behöver bli **EN fungerande SEO-plattform**. Tidspressen är hög, men du har expertis och erfarenhet för att fixa detta.

### Nuvarande situation:
- **Projekt A**: `Every_Client_BacklinkDbProject` (SQLite, customer-centric)
- **Projekt B**: `seo-analyst-app` (DuckDB, analytics-centric)
- **Problem**: Överlappande scheman, olika datamodeller, ingen integration
- **Mål**: EN unified platform för databaser och dataanalys som kan användas av flera verktyg

---

## 🎯 DIN UPPGIFT (Steg-för-steg)

### STEG 1: DISCOVERY & INVENTERING (Start här!)

Börja med att göra en **fullständig inventering** av vad som finns:

#### 1.1 Kartlägg alla databaser
```bash
# Hitta alla databaser
find . -name "*.db" -o -name "*.sqlite" -o -name "*.sqlite3"

# Lista databasernas storlek och senaste ändring
ls -lh Every_Client_BacklinkDbProject/data/output/linkops*.db
ls -lh seo-analyst-app/seo_analyst.db
```

#### 1.2 Analysera scheman (båda projekten)
För varje databas:
- Lista alla tabeller
- Visa alla kolumner och datatyper
- Räkna antal rader per tabell
- Identifiera primärnycklar och relationer

**Skapa en fil:** `SCHEMA_ANALYSIS.md`
```markdown
# Schema Analysis Report

## Every_Client_BacklinkDbProject (SQLite)
### Database: linkops_history.db
- **customers** (X rows)
  - id: INTEGER PRIMARY KEY
  - canonical_root: TEXT UNIQUE
  - brand: TEXT
  - created_at: DATETIME

- **links_history** (Y rows)
  - [lista alla kolumner...]

### Customer databases (customers/*/customer.db)
- Samma schema som ovan + priority_pages
- [detaljer...]

## seo-analyst-app (DuckDB)
### Database: seo_analyst.db
- **backlinks** (Z rows)
  - [lista alla kolumner...]

- **links_history** (W rows)
  - [lista alla kolumner...]

[...fortsätt för alla tabeller...]

## ÖVERLAPP & KONFLIKTER
| Koncept | Projekt A | Projekt B | Datatyp Match? | Värden Match? |
|---------|-----------|-----------|----------------|---------------|
| Källsida | pub_page_url (TEXT) | src_url (VARCHAR) | ✅ Båda strings | ⚠️ Olika naming |
[...fyll i...]
```

#### 1.3 Analysera Python-kod
```bash
# Lista alla Python-filer och deras syfte
find . -name "*.py" | grep -E "(app|ingest|algos)" | head -20
```

**Skapa en fil:** `CODE_INVENTORY.md`
```markdown
# Code Inventory

## Data Ingestion (Adapters)
- `seo-analyst-app/ingest/adapters/ahrefs_backlinks.py` - Import Ahrefs CSV
- `seo-analyst-app/ingest/adapters/semrush_backlinks.py` - Import Semrush CSV
[...lista alla...]

## Analysis Algorithms
- `seo-analyst-app/algos/link_velocity.py` - Track link growth over time
- `seo-analyst-app/algos/anchor_policy.py` - Analyze anchor text distribution
[...lista alla...]

## Database Operations
- `Every_Client_BacklinkDbProject/app/build_all_customer_dbs.py` - Build customer DBs
[...lista alla...]

## KONFLIKTER & DUPLICERING
- Båda projekten har egna sätt att bygga databaser
- Olika naming conventions (snake_case vs camelCase)
[...identifiera alla konflikter...]
```

#### 1.4 Datakvalitets-analys
För några sample-rader från varje tabell:
- Hur ser datan ut? (exempel-rader)
- Finns NULL-värden? Var?
- Finns dubbletter?
- Finns trasiga URLs eller konstiga värden?

**Skapa en fil:** `DATA_QUALITY_REPORT.md`

---

### STEG 2: DESIGN UNIFIED SCHEMA

Baserat på din inventering, designa **det perfekta unified schema**.

#### 2.1 Principer för unified schema:
1. **Konsekventa namn**: Välj ONE naming convention (snake_case rekommenderat)
2. **Standardkolumner**: Alla tabeller får: `id`, `created_at`, `updated_at`, `source`
3. **Metadata**: Lägg till: `data_quality_score`, `raw_json` för flexibilitet
4. **Relationer**: Tydliga foreign keys med ON DELETE CASCADE
5. **Indices**: Optimera för de vanligaste queries
6. **Denormalisering**: OK för analytiska tabeller (speed > normalization)

**Skapa en fil:** `UNIFIED_SCHEMA.sql`
```sql
-- UNIFIED SCHEMA v1.0
-- Combines best of Both projects + improvements

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- ============================================
-- CORE ENTITIES
-- ============================================

CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  canonical_root TEXT UNIQUE NOT NULL,
  brand TEXT,
  industry TEXT,  -- NEW: För segmentering
  tier TEXT,      -- NEW: 'premium', 'standard', 'trial'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- BACKLINK DATA (Unified från båda projekten)
-- ============================================

CREATE TABLE backlinks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,

  -- Identifiers
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  -- URLs & Domains (STANDARDIZED NAMING)
  source_url TEXT NOT NULL,        -- Källsida (f.d. pub_page_url / src_url)
  source_domain TEXT NOT NULL,     -- Källa-domän (f.d. pub_domain / src_domain)
  target_url TEXT NOT NULL,        -- Målsida (konsistent i båda)
  target_domain TEXT NOT NULL,     -- Mål-domän (konsistent i båda)

  -- Link properties
  anchor_text TEXT,
  anchor_type TEXT,               -- 'exact', 'partial', 'branded', 'generic', 'url'
  rel_attribute TEXT,             -- 'dofollow', 'nofollow', 'ugc', 'sponsored'
  link_type TEXT,                 -- 'text', 'image', 'redirect'

  -- Context & Metadata
  language TEXT,
  context_excerpt TEXT,           -- Text runt länken
  topic_tags TEXT,                -- Comma-separated tags

  -- SEO Metrics (from external sources)
  domain_rating INTEGER,          -- DR från Ahrefs
  domain_authority INTEGER,       -- DA från Moz
  spam_score INTEGER,             -- Spam score

  -- Temporal tracking
  published_at DATE,              -- När publicerades innehållet?
  first_seen DATE,                -- När såg vi länken första gången?
  last_seen DATE,                 -- När såg vi den senast?

  -- Data provenance
  source TEXT NOT NULL,           -- 'ahrefs', 'semrush', 'manual', 'api'
  import_batch_id TEXT,           -- För att spåra importer

  -- Standardkolumner
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  -- Metadata & Quality
  data_quality_score REAL,        -- 0.0-1.0, beräknas automatiskt
  is_active BOOLEAN DEFAULT 1,    -- Är länken fortfarande live?

  -- Raw data (flexibilitet för framtiden)
  raw_json JSON                   -- Originaldata från källa
);

-- Indices för snabba queries
CREATE INDEX idx_backlinks_customer ON backlinks(customer_id);
CREATE INDEX idx_backlinks_source_domain ON backlinks(source_domain);
CREATE INDEX idx_backlinks_target_domain ON backlinks(target_domain);
CREATE INDEX idx_backlinks_first_seen ON backlinks(first_seen);
CREATE INDEX idx_backlinks_source ON backlinks(source);
CREATE INDEX idx_backlinks_is_active ON backlinks(is_active);

-- Unique constraint (prevent duplicates)
CREATE UNIQUE INDEX uq_backlinks_natural ON backlinks(
  customer_id,
  source_url,
  target_url,
  anchor_text,
  first_seen
);

-- ============================================
-- REFERRING DOMAINS (Aggregated)
-- ============================================

CREATE TABLE referring_domains (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  domain TEXT NOT NULL,

  -- Metrics
  total_backlinks INTEGER DEFAULT 0,
  domain_rating INTEGER,
  domain_authority INTEGER,
  spam_score INTEGER,

  -- Temporal
  first_seen DATE,
  last_seen DATE,

  -- Provenance
  source TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(customer_id, domain)
);

CREATE INDEX idx_referring_domains_customer ON referring_domains(customer_id);

-- ============================================
-- PRIORITY PAGES (Target URLs we care about)
-- ============================================

CREATE TABLE priority_pages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  url TEXT NOT NULL,
  priority_score REAL NOT NULL DEFAULT 0.5,  -- 0.0-1.0

  -- Metadata
  page_type TEXT,           -- 'product', 'category', 'blog', 'landing'
  target_keywords TEXT,     -- Comma-separated
  intent TEXT,              -- 'commercial', 'informational', 'navigational'

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(customer_id, url)
);

-- ============================================
-- GSC PERFORMANCE DATA
-- ============================================

CREATE TABLE gsc_performance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  date DATE NOT NULL,
  url TEXT NOT NULL,
  query TEXT NOT NULL,

  clicks INTEGER DEFAULT 0,
  impressions INTEGER DEFAULT 0,
  ctr REAL,
  position REAL,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(customer_id, date, url, query)
);

CREATE INDEX idx_gsc_customer_date ON gsc_performance(customer_id, date);
CREATE INDEX idx_gsc_url ON gsc_performance(url);

-- ============================================
-- PAGESPEED DATA
-- ============================================

CREATE TABLE pagespeed (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  url TEXT NOT NULL,
  strategy TEXT NOT NULL,  -- 'mobile' or 'desktop'
  measured_at TIMESTAMP NOT NULL,

  -- Core Web Vitals
  lcp_ms INTEGER,  -- Largest Contentful Paint
  fid_ms INTEGER,  -- First Input Delay
  cls REAL,        -- Cumulative Layout Shift

  -- Score
  performance_score REAL,  -- 0-100

  raw_json JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pagespeed_customer_url ON pagespeed(customer_id, url);

-- ============================================
-- ANALYTICS & COMPUTED TABLES
-- ============================================

-- Snabb aggregering för dashboards
CREATE TABLE daily_stats (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  date DATE NOT NULL,

  total_backlinks INTEGER DEFAULT 0,
  new_backlinks INTEGER DEFAULT 0,
  lost_backlinks INTEGER DEFAULT 0,
  referring_domains INTEGER DEFAULT 0,
  new_referring_domains INTEGER DEFAULT 0,

  avg_domain_rating REAL,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(customer_id, date)
);

-- ============================================
-- VIEWS för enklare queries
-- ============================================

CREATE VIEW v_backlink_summary AS
SELECT
  customer_id,
  target_domain,
  COUNT(*) as total_backlinks,
  COUNT(DISTINCT source_domain) as referring_domains,
  COUNT(DISTINCT anchor_text) as unique_anchors,
  MIN(first_seen) as first_backlink_date,
  MAX(last_seen) as latest_backlink_date
FROM backlinks
WHERE is_active = 1
GROUP BY customer_id, target_domain;

CREATE VIEW v_anchor_distribution AS
SELECT
  customer_id,
  anchor_type,
  COUNT(*) as count,
  COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY customer_id) as percentage
FROM backlinks
WHERE is_active = 1 AND anchor_text IS NOT NULL
GROUP BY customer_id, anchor_type;
```

**Skapa också:** `SCHEMA_MAPPING.md`
```markdown
# Mapping från gamla scheman till nytt

## links_history (Projekt A) → backlinks (Unified)
| Gamla kolumn | Ny kolumn | Transformation |
|--------------|-----------|----------------|
| pub_page_url | source_url | Ingen |
| pub_domain | source_domain | Ingen |
| target_url | target_url | Ingen |
| ... | ... | ... |

## backlinks (Projekt B) → backlinks (Unified)
| Gamla kolumn | Ny kolumn | Transformation |
|--------------|-----------|----------------|
| src_url | source_url | Ingen |
| dst_url | target_url | Ingen |
| ... | ... | ... |
```

---

### STEG 3: MIGRATION PLAN

**Skapa en fil:** `MIGRATION_PLAN.md`

```markdown
# Migration Plan

## Fas 1: Preparation (Day 1)
- [x] Schema analysis complete
- [x] Unified schema designed
- [ ] Backup alla databaser
- [ ] Skapa test environment
- [ ] Skriv migration scripts

## Fas 2: Data Migration (Day 2-3)
### 2.1 SQLite → Unified
- [ ] Migrate customers table
- [ ] Migrate links_history → backlinks
- [ ] Validate data integrity
- [ ] Performance test

### 2.2 DuckDB → Unified
- [ ] Migrate backlinks → unified backlinks
- [ ] Migrate GSC data
- [ ] Migrate PageSpeed data
- [ ] Validate & test

### 2.3 Deduplication
- [ ] Identify duplicates across sources
- [ ] Merge strategy för duplikater
- [ ] Quality scoring för konfliktlösning

## Fas 3: Code Updates (Day 3-4)
- [ ] Update all import scripts
- [ ] Update all analysis modules
- [ ] Update API endpoints
- [ ] Update GUI

## Fas 4: Testing (Day 4-5)
- [ ] Unit tests
- [ ] Integration tests
- [ ] Performance tests
- [ ] User acceptance testing

## Fas 5: Deployment (Day 5)
- [ ] Final backup
- [ ] Cutover to new schema
- [ ] Monitor for errors
- [ ] Deprecate old code

## Rollback Plan
If things go wrong:
1. Stop all services
2. Restore from backup
3. Investigate issue
4. Fix and retry
```

---

### STEG 4: KREATIVA ANALYSER (DIN TID ATT GLÄNSA!)

Nu när data är unified, bygg **snillrika analyser** som ger värde:

**Skapa en fil:** `ANALYSIS_MODULES.md`

```markdown
# Analysis Modules - Creative Data Insights

## 1. Link Velocity & Momentum
**Fråga**: Hur snabbt växer vår backlink-profil? Accelererar eller bromsar vi?

**Metrics:**
- Links per day/week/month
- Delta (förändring från föregående period)
- Acceleration (förändring i förändring)
- Velocity jämfört med konkurrenter

**Visualization:**
- Time-series graf med trendlinje
- Acceleration bars (grön = snabbare, röd = långsammare)

## 2. Topical Authority Heatmap
**Fråga**: Inom vilka topics har vi starkast länkprofil?

**Method:**
1. Extract topics från anchor text + referring domain content
2. Cluster länkar i topic groups
3. Beräkna authority score per topic (antal × kvalitet)
4. Visualisera som heatmap

**Visualization:**
- Bubble chart (storlek = antal länkar, färg = avg DR)
- Network graph över topic relationships

## 3. Anchor Text Risk Score
**Fråga**: Riskerar vi en penalty för vår anchor-strategi?

**Factors:**
- Exact match ratio (red flag om >30%)
- Diversity score (Shannon entropy)
- Temporal clustering (många exact match samtidigt = red flag)
- Comparison mot naturliga profiler

**Visualization:**
- Risk gauge (0-100)
- Distribution pie chart
- Timeline av anchor changes

## 4. Competitor Gap Analysis
**Fråga**: Vilka länkar har konkurrenterna som vi inte har?

**Method:**
1. Ladda competitor backlinks
2. Identifiera unika domains (deras - våra)
3. Prioritera baserat på DR × Relevans
4. Generera outreach lista

**Output:**
- CSV med top 100 opportunities
- Prioriteringsmatrix (värde × svårighet)

## 5. Link Quality Decay Detection
**Fråga**: Försämras våra länkars kvalitet över tid?

**Method:**
1. Spåra DR/DA för referring domains monthly
2. Identifiera domains med fallande metrics
3. Alert om kvalitetslänkar blir spam-sites

**Visualization:**
- Sankey diagram (hög kvalitet → låg kvalitet flow)

## 6. PageSpeed × Backlinks Correlation
**Fråga**: Vilka av våra långsamma sidor får mest länkar?

**Insight**: Kanske dessa sidor rankar högt men skulle rankas ÄNNU högre med bättre speed!

**Method:**
1. Join backlinks × pagespeed data
2. Identifiera pages med många länkar MEN dålig PageSpeed
3. Calculate "speed opportunity score"

**Output:**
- Priority list för speed optimization

## 7. Seasonal Pattern Detection
**Fråga**: Finns säsongsmönster i vår link acquisition?

**Method:**
- Decompose time-series (trend + seasonal + residual)
- Identify recurring patterns
- Predict next spike/dip

**Visualization:**
- Seasonal decomposition plots

## 8. Content-Link Alignment
**Fråga**: Matchar vår anchor text-strategi användarnas sökningar?

**Method:**
1. Compare anchor texts vs GSC queries
2. Identify mismatches
3. Recommend anchor adjustments

**Insight**: Om folk söker "best headphones 2025" men våra anchors säger "wireless earbuds" → mismatch!

## 9. Link Diversity Index
**Fråga**: Hur diversifierad är vår länkprofil?

**Factors:**
- Geographic diversity (TLDs, languages)
- Topic diversity (different niches)
- Type diversity (blogs, news, directories, etc.)
- Quality diversity (mix av DR levels)

**Output:**
- Diversity score 0-100
- Recommendations för förbättring

## 10. Automated Insight Generator
**Magic feature**: Systemet hittar insights automatiskt!

**Method:**
- Run statistical tests för anomalies
- Compare mot historical patterns
- Compare mot benchmarks
- Generate natural language insights

**Output:**
```
"🚨 Alert: Your link velocity decreased 35% this month compared to last month."
"✨ Insight: 80% of your new links this week are from .edu domains (usually 10%). Great job!"
"⚠️ Warning: 5 of your top referring domains have decreased DR by >10 points."
```
```

---

### STEG 5: IMPLEMENTATION PRIORITIES

**DU BEHÖVER INTE GÖRA ALLT DAG 1!**

#### Must-Have (Vecka 1):
- [ ] Unified schema deployment
- [ ] Data migration scripts
- [ ] Basic API endpoints (CRUD operations)
- [ ] 3 core analysis modules:
  1. Link Velocity
  2. Anchor Risk Analysis
  3. Basic Dashboard

#### Should-Have (Vecka 2):
- [ ] 5 more analysis modules
- [ ] Enhanced visualizations
- [ ] Automated insights
- [ ] Export functionality

#### Nice-to-Have (Vecka 3+):
- [ ] Advanced correlations
- [ ] Predictive analytics
- [ ] Alerting system
- [ ] Multi-customer comparison

---

## 🛠️ KONKRETA NÄSTA STEG (BÖRJA NU!)

### 1. Kör inventeringen
```bash
# Skapa workspace för analysen
mkdir -p docs/integration_analysis
cd docs/integration_analysis

# Analysera SQLite databaser
sqlite3 ../../Every_Client_BacklinkDbProject/data/output/linkops_history.db ".schema" > sqlite_schema.txt
sqlite3 ../../Every_Client_BacklinkDbProject/data/output/linkops_history.db "SELECT COUNT(*) FROM customers" > sqlite_row_counts.txt

# Lista alla Python-filer
find ../.. -name "*.py" -path "*/app/*" -o -path "*/ingest/*" -o -path "*/algos/*" > python_files.txt
```

### 2. Skapa analysrapporter
Fyll i alla filer jag nämnde ovan:
- `SCHEMA_ANALYSIS.md`
- `CODE_INVENTORY.md`
- `DATA_QUALITY_REPORT.md`

### 3. Designa unified schema
- `UNIFIED_SCHEMA.sql`
- `SCHEMA_MAPPING.md`

### 4. Plan migration
- `MIGRATION_PLAN.md`

### 5. Pitch kreativa analyser
- `ANALYSIS_MODULES.md`

---

## 💡 QUESTIONS TO ANSWER

När du går igenom projektet, svara på dessa:

1. **Datavolym**: Hur mycket data har vi? (antal kunder, länkar, domains)
2. **Datakvalitet**: Hur bra är datan? Missing values? Inconsistencies?
3. **Överlapp**: Hur mycket data är duplicerad mellan projekten?
4. **Dependencies**: Vilken kod är aktiv vs legacy?
5. **API usage**: Vilka endpoints används mest?
6. **Performance**: Några bottlenecks i nuvarande kod?
7. **Priorities**: Vad är MEST kritiskt för användarna?

---

## 🎯 FRAMGÅNGSKRITERIER

Du är **klar** när:
- ✅ EN unified databas som innehåller ALL relevant data
- ✅ Tydlig dokumentation över schema + mappings
- ✅ Migration scripts som kan köras säkert
- ✅ Minst 5 kraftfulla analyser implementerade
- ✅ API + Dashboard fungerar med nya schemat
- ✅ All kod är testad och dokumenterad
- ✅ Stakeholders är nöjda!

---

## 🚦 LÅT OSS BÖRJA!

**Din första uppgift:**

"Kör en fullständig inventering av projektet enligt STEG 1 ovan. Skapa alla analysrapporter (SCHEMA_ANALYSIS.md, CODE_INVENTORY.md, DATA_QUALITY_REPORT.md). Var noggrann och grundlig. Detta är grunden för all migration."

**När du är klar**, kom tillbaka så designar vi unified schema tillsammans!

**Lycka till! 🎪 Du har detta! 🚀**
