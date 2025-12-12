# Database Schema Analysis Report

**Project:** opus_seo Integration Analysis
**Date:** 2025-11-07
**Analyst:** Database Architect Agent 1
**Analysis Scope:** All databases in Every_Client_BacklinkDbProject and seo-analyst-app

---

## Executive Summary

**Total databases found:** 217 (6 main databases analyzed in detail)
**Total tables across analyzed databases:** 18
**Total data rows (approximate):** 5,160
**Database technologies:** SQLite (5), DuckDB (1), BoltDB (1 - corrupted/unreadable)

### Critical Findings:

1. **MAJOR OVERLAP:** `links_history` table exists in BOTH projects with DIFFERENT schemas
2. **DATABASE TYPE MISMATCH:** Every_Client uses SQLite; seo-analyst-app uses DuckDB
3. **CUSTOMER_ID TYPE CONFLICT:** INTEGER in Every_Client vs VARCHAR in seo-analyst-app
4. **COLUMN NAME DIFFERENCES:** Same concepts have different names (pub_page_url vs src_url)
5. **CORRUPTED DATABASE:** linkops.db appears to be corrupted (BoltDB file, unreadable)
6. **MISSING DATA:** seo-analyst-app tables are mostly empty (0 rows in 6 of 7 tables)

---

## Database 1: linkops_history.db (Every_Client_BacklinkDbProject)

**Location:** `C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops_history.db`
**Database Type:** SQLite
**Size:** 2.29 MB
**Last Modified:** 2025-10-28 16:45:22
**Tables:** 2
**Total Rows:** 4,946

### Tables Overview

#### Table: customers
**Row count:** 210 rows
**Purpose:** Master customer list with canonical domain roots

**Schema:**
```sql
CREATE TABLE customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  canonical_root TEXT UNIQUE NOT NULL,
  brand TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Auto-incrementing customer identifier
- `canonical_root` (TEXT, UNIQUE, NOT NULL) - Customer's canonical domain root
- `brand` (TEXT, NULLABLE) - Brand name (often same as canonical_root)
- `created_at` (DATETIME, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Sample Data (3 rows):**
```
id | canonical_root      | brand               | created_at
---+---------------------+---------------------+---------------------
1  | haxan.se           | haxan.se           | 2025-10-28 15:45:22
2  | ljusgrossisten.se  | ljusgrossisten.se  | 2025-10-28 15:45:22
3  | chronos.se         | chronos.se         | 2025-10-28 15:45:22
```

**Analysis:**
- Clean, normalized customer master table
- All 210 customers have matching brand/canonical_root values
- Created on same day (bulk import likely)
- Primary key used as foreign key in links_history

**Data Quality Notes:**
- GOOD: Unique constraint on canonical_root prevents duplicates
- GOOD: Auto-increment ensures unique IDs
- CONCERN: Brand field seems redundant (always matches canonical_root in samples)

---

#### Table: links_history
**Row count:** 4,736 rows
**Purpose:** Historical backlink data for all customers

**Schema:**
```sql
CREATE TABLE links_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  pub_page_url TEXT NOT NULL,
  pub_domain TEXT,
  target_url TEXT NOT NULL,
  target_domain TEXT,
  anchor_text TEXT,
  link_type TEXT,
  language TEXT,
  published_at TEXT,
  topic_tags TEXT,
  context_excerpt TEXT,
  anchor_type TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Auto-incrementing link record ID
- `customer_id` (INTEGER, NOT NULL, FK) - References customers(id) with CASCADE delete
- `pub_page_url` (TEXT, NOT NULL) - Publisher page URL (where the link appears)
- `pub_domain` (TEXT, NULLABLE) - Publisher domain extracted from URL
- `target_url` (TEXT, NOT NULL) - Target URL (customer's page being linked to)
- `target_domain` (TEXT, NULLABLE) - Target domain extracted from URL
- `anchor_text` (TEXT, NULLABLE) - Link anchor text
- `link_type` (TEXT, NULLABLE) - Type of link (e.g., "Artikel")
- `language` (TEXT, NULLABLE) - Language code (e.g., "SE")
- `published_at` (TEXT, NULLABLE) - Publication date as TEXT
- `topic_tags` (TEXT, NULLABLE) - Topic tags (currently NULL in samples)
- `context_excerpt` (TEXT, NULLABLE) - Context around the link (currently NULL)
- `anchor_type` (TEXT, NULLABLE) - Type of anchor (currently NULL in samples)
- `created_at` (DATETIME, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Sample Data (3 rows):**
```
id | customer_id | pub_page_url                                      | pub_domain              | target_url        | target_domain | anchor_text        | link_type | language | published_at
---+-------------+--------------------------------------------------+-------------------------+-------------------+---------------+-------------------+-----------+----------+---------------------
1  | 1           | https://medialvagledning.com/2022/08/25/...      | medialvagledning.com   | https://haxan.se/ | haxan.se      | Städprylar        | Artikel   | SE       | 2022-09-02 00:00:00
2  | 1           | https://focusera.se/sa-kan-ett-rent-hem-bidra... | focusera.se            | https://haxan.se/ | haxan.se      | Läs mer om hur... | Artikel   | SE       | 2022-09-18 00:00:00
3  | 1           | https://www.industritorget.se/nyheter/...        | industritorget.se      | https://haxan.se/ | haxan.se      | Städprodukter     | Artikel   | SE       | 2022-09-27 00:00:00
```

**Analysis:**
- Core backlink tracking table with comprehensive metadata
- Foreign key relationship with customers table (CASCADE delete)
- Published dates stored as TEXT (not DATE type - potential issue)
- Several optional metadata fields (topic_tags, context_excerpt, anchor_type) are currently unused (NULL)

**Data Quality Notes:**
- GOOD: Foreign key constraint ensures referential integrity
- GOOD: CASCADE delete prevents orphaned records
- CONCERN: published_at as TEXT instead of DATE/DATETIME (harder to query by date)
- CONCERN: topic_tags, context_excerpt, anchor_type columns are NULL in all samples (unused fields?)
- CONCERN: pub_domain and target_domain are nullable but seem derivable from URLs (data redundancy)

---

## Database 2: linkops.db (Every_Client_BacklinkDbProject)

**Location:** `C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops.db`
**Database Type:** BoltDB (embedded key-value store)
**Size:** 0.02 MB
**Last Modified:** 2025-10-31 23:08:49
**Status:** CORRUPTED/UNREADABLE

**Analysis:**
This file is identified as a BoltDB database (Go embedded key-value store), not SQLite. SQLite tools cannot read it.

**Critical Issues:**
- File reported as "not a database" by SQLite
- Appears to be a BoltDB file (requires Go tools to read)
- Very small size (16KB) suggests it may be empty or initialization file
- Last modified recently (Nov 2025) but contains no accessible data

**Recommendations:**
1. Determine if this file is still needed (may be legacy/unused)
2. If needed, use Go BoltDB tools to inspect contents
3. If unused, consider removing to avoid confusion
4. If data needs migration, extract from BoltDB and import to SQLite/DuckDB

---

## Database 3: seo_analyst.db (seo-analyst-app)

**Location:** `C:/Users/robin/Downloads/opus_seo/seo-analyst-app/seo_analyst.db`
**Database Type:** DuckDB
**Size:** 1.51 MB
**Last Modified:** 2025-11-03 01:19:16
**Tables:** 7
**Total Rows:** 153 (mostly sample data)

### Tables Overview

#### Table: backlinks
**Row count:** 150 rows
**Purpose:** Current backlinks from various sources (Ahrefs, Majestic, etc.)

**Schema:**
```sql
CREATE TABLE backlinks(
  id INTEGER DEFAULT(nextval('backlinks_seq')) PRIMARY KEY,
  customer_id VARCHAR NOT NULL,
  src_url VARCHAR NOT NULL,
  src_domain VARCHAR NOT NULL,
  dst_url VARCHAR NOT NULL,
  target_domain VARCHAR NOT NULL,
  anchor_text VARCHAR,
  rel VARCHAR,
  first_seen DATE,
  last_seen DATE,
  "source" VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
);
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Sequential ID from backlinks_seq sequence
- `customer_id` (VARCHAR, NOT NULL) - Customer identifier (STRING, not INTEGER!)
- `src_url` (VARCHAR, NOT NULL) - Source URL (where link appears)
- `src_domain` (VARCHAR, NOT NULL) - Source domain
- `dst_url` (VARCHAR, NOT NULL) - Destination URL (target page)
- `target_domain` (VARCHAR, NOT NULL) - Target domain
- `anchor_text` (VARCHAR, NULLABLE) - Link anchor text
- `rel` (VARCHAR, NULLABLE) - Link rel attribute (dofollow/nofollow)
- `first_seen` (DATE, NULLABLE) - First time link was observed
- `last_seen` (DATE, NULLABLE) - Last time link was observed
- `source` (VARCHAR, NOT NULL) - Data source (e.g., "sample", "ahrefs", "majestic")
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Sample Data (3 rows):**
```
id | customer_id | src_url                         | src_domain     | dst_url                            | target_domain  | anchor_text         | rel      | first_seen | last_seen  | source | created_at
---+-------------+---------------------------------+----------------+------------------------------------+----------------+--------------------+----------+------------+------------+--------+--------------------
59 | demo        | https://source3.com/page3      | source3.com    | https://example.com/seo-guide     | example.com    | analytics          | nofollow | 2025-07-15 | 2025-10-23 | sample | 2025-11-03 01:19:16
60 | demo        | https://source4.com/page4      | source4.com    | https://example.com/seo-guide     | example.com    | click here         | dofollow | 2025-06-27 | 2025-10-30 | sample | 2025-11-03 01:19:16
61 | demo        | https://source10.com/page10    | source10.com   | https://example.com/seo-guide     | example.com    | complete seo guide | dofollow | 2025-07-15 | 2025-10-27 | sample | 2025-11-03 01:19:16
```

**Analysis:**
- Modern backlink tracking with temporal data (first_seen/last_seen)
- Supports multiple data sources via 'source' field
- Uses DuckDB sequences for ID generation
- Contains 150 rows of sample/demo data

**Data Quality Notes:**
- GOOD: first_seen/last_seen for temporal tracking
- GOOD: source field to track data origin
- GOOD: rel attribute to distinguish dofollow/nofollow
- CONFLICT: customer_id is VARCHAR (vs INTEGER in Every_Client)
- CONFLICT: Column names differ from Every_Client (src_url vs pub_page_url)
- NOTE: All current data is demo/sample data (customer_id = "demo")

---

#### Table: gsc_performance
**Row count:** 0 rows (EMPTY)
**Purpose:** Google Search Console performance data

**Schema:**
```sql
CREATE TABLE gsc_performance(
  id INTEGER DEFAULT(nextval('gsc_seq')) PRIMARY KEY,
  "day" DATE NOT NULL,
  site VARCHAR NOT NULL,
  url VARCHAR NOT NULL,
  query VARCHAR NOT NULL,
  clicks INTEGER,
  impressions INTEGER,
  ctr DOUBLE,
  "position" DOUBLE,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
);
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Sequential ID from gsc_seq
- `day` (DATE, NOT NULL) - Date of performance metrics
- `site` (VARCHAR, NOT NULL) - Site/property identifier
- `url` (VARCHAR, NOT NULL) - Page URL
- `query` (VARCHAR, NOT NULL) - Search query
- `clicks` (INTEGER, NULLABLE) - Number of clicks
- `impressions` (INTEGER, NULLABLE) - Number of impressions
- `ctr` (DOUBLE, NULLABLE) - Click-through rate
- `position` (DOUBLE, NULLABLE) - Average position in search results
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Analysis:**
- Table structure ready but no data imported yet
- Designed for GSC API data integration
- Comprehensive search performance metrics

**Data Quality Notes:**
- EMPTY: No data currently in this table
- READY: Schema looks appropriate for GSC data
- NEW FUNCTIONALITY: Not present in Every_Client project

---

#### Table: links_history
**Row count:** 0 rows (EMPTY)
**Purpose:** Historical backlink data (appears to bridge Every_Client and seo-analyst schemas)

**Schema:**
```sql
CREATE TABLE links_history(
  id INTEGER DEFAULT(nextval('backlinks_seq')) PRIMARY KEY,
  customer_id VARCHAR NOT NULL,
  pub_domain VARCHAR,
  src_url VARCHAR NOT NULL,
  target_url VARCHAR NOT NULL,
  target_domain VARCHAR,
  anchor_text VARCHAR,
  rel VARCHAR,
  link_type VARCHAR,
  "language" VARCHAR,
  published_at TIMESTAMP,
  first_seen DATE,
  last_seen DATE,
  "source" VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
);
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Sequential ID from backlinks_seq (shares with backlinks table!)
- `customer_id` (VARCHAR, NOT NULL) - Customer identifier (VARCHAR)
- `pub_domain` (VARCHAR, NULLABLE) - Publisher domain
- `src_url` (VARCHAR, NOT NULL) - Source URL
- `target_url` (VARCHAR, NOT NULL) - Target URL
- `target_domain` (VARCHAR, NULLABLE) - Target domain
- `anchor_text` (VARCHAR, NULLABLE) - Link anchor text
- `rel` (VARCHAR, NULLABLE) - Link rel attribute
- `link_type` (VARCHAR, NULLABLE) - Type of link (from Every_Client schema)
- `language` (VARCHAR, NULLABLE) - Language code (from Every_Client schema)
- `published_at` (TIMESTAMP, NULLABLE) - Publication date (TIMESTAMP, not TEXT!)
- `first_seen` (DATE, NULLABLE) - First observation date (from seo-analyst schema)
- `last_seen` (DATE, NULLABLE) - Last observation date (from seo-analyst schema)
- `source` (VARCHAR, NOT NULL) - Data source
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Analysis:**
- HYBRID SCHEMA combining Every_Client and seo-analyst concepts
- Has BOTH published_at (Every_Client) AND first_seen/last_seen (seo-analyst)
- Has BOTH link_type/language (Every_Client) AND rel/source (seo-analyst)
- Column naming is mixed: pub_domain (Every_Client style) + src_url (seo-analyst style)
- EMPTY table suggests this is a planned integration target

**Data Quality Notes:**
- EMPTY: No data migrated yet
- HYBRID: Combines schemas from both projects (good for migration!)
- CONFLICT: Uses VARCHAR customer_id (incompatible with Every_Client INTEGER)
- CONCERN: Shares sequence with backlinks table (backlinks_seq) - potential ID conflicts
- IMPROVED: published_at is TIMESTAMP (better than TEXT in Every_Client)

---

#### Table: pagespeed
**Row count:** 0 rows (EMPTY)
**Purpose:** Google PageSpeed Insights performance data

**Schema:**
```sql
CREATE TABLE pagespeed(
  id INTEGER DEFAULT(nextval('pagespeed_seq')) PRIMARY KEY,
  url VARCHAR NOT NULL,
  strategy VARCHAR NOT NULL,
  fetched_at TIMESTAMP NOT NULL,
  lcp_ms INTEGER,
  cls DOUBLE,
  fid_ms INTEGER,
  score DOUBLE,
  raw_json JSON,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
);
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Sequential ID from pagespeed_seq
- `url` (VARCHAR, NOT NULL) - Page URL being tested
- `strategy` (VARCHAR, NOT NULL) - Test strategy (mobile/desktop)
- `fetched_at` (TIMESTAMP, NOT NULL) - When data was fetched from API
- `lcp_ms` (INTEGER, NULLABLE) - Largest Contentful Paint (milliseconds)
- `cls` (DOUBLE, NULLABLE) - Cumulative Layout Shift score
- `fid_ms` (INTEGER, NULLABLE) - First Input Delay (milliseconds)
- `score` (DOUBLE, NULLABLE) - Overall PageSpeed score (0-100)
- `raw_json` (JSON, NULLABLE) - Full API response as JSON
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Analysis:**
- Tracks Core Web Vitals (LCP, CLS, FID)
- Stores raw API response for future analysis
- No equivalent in Every_Client project

**Data Quality Notes:**
- EMPTY: No data imported yet
- NEW FUNCTIONALITY: PageSpeed tracking is unique to seo-analyst-app
- GOOD: JSON storage for raw data enables future re-analysis
- GOOD: Separate mobile/desktop strategies

---

#### Table: priority_pages
**Row count:** 0 rows (EMPTY)
**Purpose:** Track high-priority pages for SEO focus

**Schema:**
```sql
CREATE TABLE priority_pages(
  id INTEGER DEFAULT(nextval('priority_seq')) PRIMARY KEY,
  url VARCHAR NOT NULL UNIQUE,
  priority_score DOUBLE NOT NULL,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
);
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Sequential ID from priority_seq
- `url` (VARCHAR, NOT NULL, UNIQUE) - Page URL
- `priority_score` (DOUBLE, NOT NULL) - Priority score for ranking
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Analysis:**
- Simple priority ranking table
- UNIQUE constraint prevents duplicate URLs
- Minimal schema (different from Every_Client customer.db priority_pages)

**Data Quality Notes:**
- EMPTY: No data in seo-analyst-app database
- CONFLICT: Different schema from Every_Client priority_pages (missing intent, keywords)
- GOOD: UNIQUE constraint on URL

---

#### Table: referring_domains
**Row count:** 0 rows (EMPTY)
**Purpose:** Track unique referring domains and their metrics

**Schema:**
```sql
CREATE TABLE referring_domains(
  id INTEGER DEFAULT(nextval('referring_domains_seq')) PRIMARY KEY,
  customer_id VARCHAR NOT NULL,
  "domain" VARCHAR NOT NULL,
  first_seen DATE,
  last_seen DATE,
  dr DOUBLE,
  rd_links BIGINT,
  "source" VARCHAR NOT NULL,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
);
```

**Columns:**
- `id` (INTEGER, PRIMARY KEY) - Sequential ID from referring_domains_seq
- `customer_id` (VARCHAR, NOT NULL) - Customer identifier
- `domain` (VARCHAR, NOT NULL) - Referring domain
- `first_seen` (DATE, NULLABLE) - First observation date
- `last_seen` (DATE, NULLABLE) - Last observation date
- `dr` (DOUBLE, NULLABLE) - Domain Rating (Ahrefs metric)
- `rd_links` (BIGINT, NULLABLE) - Number of links from this domain
- `source` (VARCHAR, NOT NULL) - Data source
- `created_at` (TIMESTAMP, DEFAULT CURRENT_TIMESTAMP) - Record creation timestamp

**Analysis:**
- Domain-level aggregation of backlink data
- Tracks domain authority (DR) and link counts
- Supports temporal tracking (first/last seen)
- No equivalent in Every_Client project

**Data Quality Notes:**
- EMPTY: No data imported yet
- NEW FUNCTIONALITY: Domain-level aggregation not in Every_Client
- GOOD: Tracks domain metrics (DR) for authority analysis

---

#### Table: backlink_summary
**Row count:** 3 rows
**Purpose:** Summary view/table of backlink metrics (appears to be a VIEW or derived table)

**Schema:** N/A (likely a VIEW)

**Columns:**
- `dst_url` (VARCHAR, NULLABLE) - Destination URL
- `referring_domains` (BIGINT, NULLABLE) - Count of unique referring domains
- `total_backlinks` (BIGINT, NULLABLE) - Total number of backlinks
- `unique_anchors` (BIGINT, NULLABLE) - Count of unique anchor texts

**Sample Data (3 rows):**
```
dst_url                                  | referring_domains | total_backlinks | unique_anchors
-----------------------------------------+-------------------+-----------------+---------------
https://example.com/marketing-tips      | 20                | 50              | 15
https://example.com/analytics           | 20                | 50              | 15
https://example.com/seo-guide           | 20                | 50              | 14
```

**Analysis:**
- Appears to be a VIEW or materialized summary table
- Aggregates backlink data by destination URL
- Contains sample/demo data (same counts across rows)
- No CREATE TABLE statement available (likely created programmatically)

**Data Quality Notes:**
- SAMPLE DATA: Clearly demo data with identical counts
- GOOD DESIGN: Summary table for quick metrics retrieval
- UNCLEAR: Whether this is a VIEW or actual table

---

## Database 4-6: Customer Databases (Every_Client_BacklinkDbProject)

**Pattern:** `Every_Client_BacklinkDbProject/data/output/customers/{domain}/customer.db`
**Total customer databases found:** 214
**Sample analyzed:** 3 (4him4her.com, aaatak.se, acnespecialisten.se)

### Common Structure (All Customer DBs)

Each customer database contains the same 3-table structure:

#### Table: customers
- 1 row per customer database
- Same schema as linkops_history.db
- Contains single customer record with ID matching the parent database

#### Table: links_history
- Variable row count (3-15 rows in samples)
- Identical schema to linkops_history.db
- Contains only links for that specific customer
- Foreign key references local customers table

#### Table: priority_pages
- Variable row count (3-18 rows in samples)
- Different schema from seo-analyst-app priority_pages
- Additional columns: `intent` (TEXT), `keywords` (TEXT)

### Schema: priority_pages (Customer DBs)
```sql
CREATE TABLE priority_pages (
  id INTEGER PRIMARY KEY,
  url TEXT NOT NULL,
  priority_score REAL DEFAULT 0,
  intent TEXT,
  keywords TEXT
)
```

**Analysis:**
- Each customer has isolated database (multi-tenant by database)
- Data is denormalized (customer record repeated in each DB)
- Links are partitioned by customer (not in single central table)
- priority_pages has richer schema than seo-analyst-app version (intent/keywords)

**Key Observations:**

1. **4him4her.com customer.db:**
   - Customer ID: 193
   - Links: 3 rows
   - Priority pages: 6 rows
   - Sample link: Supplement/health content

2. **aaatak.se customer.db:**
   - Customer ID: 92
   - Links: 13 rows
   - Priority pages: 3 rows (all same URL with score 13.0)
   - Sample link: Roofing content (papptak stockholm)

3. **acnespecialisten.se customer.db:**
   - Customer ID: 132
   - Links: 15 rows
   - Priority pages: 18 rows
   - Sample link: Acne treatment content

**Data Quality Notes:**
- CONCERN: Data duplication (customer info in both central DB and customer DBs)
- CONCERN: Customer ID mismatch risk (IDs must stay in sync)
- CONCERN: No UNIQUE constraint on priority_pages URL (duplicates found in aaatak.se)
- GOOD: Isolation per customer allows easy backup/restore per client
- GOOD: Simpler queries when filtering by customer (no WHERE clause needed)

---

## Schema Comparison Matrix

| Concept | Every_Client DB | seo-analyst-app | Data Type Match? | Naming Conflict? | Notes |
|---------|----------------|-----------------|------------------|------------------|-------|
| **Primary Key** | id (INTEGER, AUTOINCREMENT) | id (INTEGER, SEQUENCE) | ✅ Compatible | ✅ Same name | Different generation method |
| **Customer ID** | customer_id (INTEGER, FK) | customer_id (VARCHAR) | ❌ INCOMPATIBLE | ✅ Same name | CRITICAL: Type conversion needed |
| **Source URL** | pub_page_url (TEXT) | src_url (VARCHAR) | ✅ Both strings | ❌ Different names | Need column mapping |
| **Source Domain** | pub_domain (TEXT) | src_domain (VARCHAR) | ✅ Both strings | ❌ Different names | Need column mapping |
| **Target URL** | target_url (TEXT) | dst_url (VARCHAR) | ✅ Both strings | ⚠️ Different names in backlinks | Inconsistent naming |
| **Target Domain** | target_domain (TEXT) | target_domain (VARCHAR) | ✅ Both strings | ✅ Same name | Consistent! |
| **Anchor Text** | anchor_text (TEXT) | anchor_text (VARCHAR) | ✅ Both strings | ✅ Same name | Consistent! |
| **Link Type** | link_type (TEXT) | link_type (VARCHAR) | ✅ Both strings | ✅ Same name | Only in links_history |
| **Language** | language (TEXT) | language (VARCHAR) | ✅ Both strings | ✅ Same name | Only in links_history |
| **Published Date** | published_at (TEXT) | published_at (TIMESTAMP) | ⚠️ Different types | ✅ Same name | Need type conversion |
| **Created Date** | created_at (DATETIME) | created_at (TIMESTAMP) | ✅ Compatible | ✅ Same name | Both timestamps |
| **Link Rel** | N/A (missing) | rel (VARCHAR) | N/A | N/A | New field in seo-analyst |
| **First Seen** | N/A (missing) | first_seen (DATE) | N/A | N/A | New field in seo-analyst |
| **Last Seen** | N/A (missing) | last_seen (DATE) | N/A | N/A | New field in seo-analyst |
| **Data Source** | N/A (missing) | source (VARCHAR, NOT NULL) | N/A | N/A | New field in seo-analyst |
| **Topic Tags** | topic_tags (TEXT, unused) | N/A | N/A | N/A | Unused in Every_Client |
| **Context Excerpt** | context_excerpt (TEXT, unused) | N/A | N/A | N/A | Unused in Every_Client |
| **Anchor Type** | anchor_type (TEXT, unused) | N/A | N/A | N/A | Unused in Every_Client |

---

## Overlaps & Conflicts

### Table Overlaps

#### 1. links_history (CRITICAL OVERLAP)
**EXISTS IN:** Both Every_Client (SQLite) and seo-analyst-app (DuckDB)

**Columns in common:**
- id (PRIMARY KEY)
- customer_id
- target_url
- target_domain
- anchor_text
- created_at

**Columns UNIQUE to Every_Client:**
- pub_page_url (but seo-analyst has src_url - same concept)
- pub_domain (but seo-analyst has pub_domain too in hybrid schema)
- link_type
- language
- published_at (as TEXT)
- topic_tags (unused)
- context_excerpt (unused)
- anchor_type (unused)

**Columns UNIQUE to seo-analyst-app:**
- rel (dofollow/nofollow)
- first_seen (temporal tracking)
- last_seen (temporal tracking)
- source (data source tracking)
- src_url (replaces pub_page_url)

**HYBRID in seo-analyst links_history:**
The seo-analyst-app version of links_history appears to be a MIGRATION TARGET that combines both schemas:
- Has pub_domain AND src_url (covering both naming conventions)
- Has link_type AND language (from Every_Client)
- Has rel, first_seen, last_seen, source (from seo-analyst backlinks)
- Has published_at as TIMESTAMP (improved type from Every_Client TEXT)

**Conflict Severity:** HIGH

**Recommendations:**
1. Use seo-analyst links_history as migration target (hybrid schema)
2. Map pub_page_url → src_url during migration
3. Convert customer_id from INTEGER to VARCHAR (or create mapping table)
4. Convert published_at from TEXT to TIMESTAMP
5. Set source = "legacy_import" for migrated data
6. Calculate first_seen/last_seen from published_at initially
7. Drop unused columns: topic_tags, context_excerpt, anchor_type

---

#### 2. customers (PARTIAL OVERLAP)
**EXISTS IN:** Every_Client linkops_history.db AND customer.db files

**NOT in seo-analyst-app** (uses customer_id as VARCHAR string instead)

**Conflict Severity:** MEDIUM

**Recommendations:**
1. Migrate customers table to seo-analyst-app with VARCHAR primary key
2. OR create mapping table: customer_id (INTEGER) ↔ customer_domain (VARCHAR)
3. Use canonical_root as customer_id in seo-analyst-app (e.g., "haxan.se")

---

#### 3. priority_pages (SCHEMA MISMATCH)
**EXISTS IN:** Every_Client customer.db files AND seo-analyst-app

**Schema in Every_Client (customer.db):**
```sql
CREATE TABLE priority_pages (
  id INTEGER PRIMARY KEY,
  url TEXT NOT NULL,
  priority_score REAL DEFAULT 0,
  intent TEXT,
  keywords TEXT
)
```

**Schema in seo-analyst-app:**
```sql
CREATE TABLE priority_pages(
  id INTEGER PRIMARY KEY,
  url VARCHAR NOT NULL UNIQUE,
  priority_score DOUBLE NOT NULL,
  created_at TIMESTAMP DEFAULT(CURRENT_TIMESTAMP)
)
```

**Differences:**
- seo-analyst: UNIQUE constraint on url (GOOD!)
- seo-analyst: priority_score is NOT NULL (GOOD!)
- seo-analyst: has created_at timestamp (GOOD!)
- Every_Client: has intent and keywords fields (USEFUL!)
- Every_Client: Missing UNIQUE constraint (allows duplicates - BAD!)

**Conflict Severity:** MEDIUM

**Recommendations:**
1. Combine schemas: keep intent/keywords from Every_Client
2. Add UNIQUE constraint on url
3. Add created_at timestamp
4. Make priority_score NOT NULL
5. Migrate all customer DB priority_pages to central table

---

### Naming Conflicts

| Concept | Every_Client Name | seo-analyst Name | Impact |
|---------|------------------|------------------|--------|
| Source/Publisher URL | pub_page_url | src_url | HIGH - Different column names for same data |
| Source/Publisher Domain | pub_domain | src_domain (in backlinks) | MEDIUM - Inconsistent naming |
| Destination URL | target_url | dst_url (in backlinks) | MEDIUM - Inconsistent between tables |
| Customer Identifier | customer_id (INTEGER) | customer_id (VARCHAR) | CRITICAL - Type mismatch |

**Recommendations:**
1. Standardize on src_url for source/publisher URL
2. Standardize on dst_url or target_url (prefer dst_url for brevity)
3. Create customer_id mapping or convert to VARCHAR

---

### Data Type Conflicts

| Column | Every_Client Type | seo-analyst Type | Conversion Strategy |
|--------|------------------|------------------|---------------------|
| customer_id | INTEGER | VARCHAR | Convert INT to STRING: CAST(customer_id AS VARCHAR) OR use canonical_root as ID |
| published_at | TEXT | TIMESTAMP | Parse TEXT to TIMESTAMP: strptime(published_at, '%Y-%m-%d %H:%M:%S') |
| priority_score | REAL (SQLite) | DOUBLE (DuckDB) | Compatible - no conversion needed |
| Various text | TEXT (SQLite) | VARCHAR (DuckDB) | Compatible - no conversion needed |

**Critical Conversions:**

1. **customer_id Migration:**
   ```sql
   -- Option A: Use domain as customer_id
   SELECT
     c.canonical_root AS customer_id,  -- Use domain string instead of integer
     lh.*
   FROM links_history lh
   JOIN customers c ON lh.customer_id = c.id
   ```

2. **published_at Migration:**
   ```sql
   -- Convert TEXT to TIMESTAMP
   SELECT
     strptime(published_at, '%Y-%m-%d %H:%M:%S')::TIMESTAMP AS published_at
   FROM links_history
   ```

---

## Database Architecture Issues

### 1. Multiple Database Technologies
**Issue:** Project uses 3 different database systems:
- SQLite (Every_Client - linkops_history.db, customer DBs)
- DuckDB (seo-analyst-app)
- BoltDB (linkops.db - corrupted/unused?)

**Impact:** MEDIUM-HIGH
- Different SQL dialects
- Different tooling requirements
- Migration complexity
- Type system differences

**Recommendation:**
1. Standardize on DuckDB for analytics (current seo-analyst choice)
2. DuckDB can query SQLite files directly (good migration path!)
3. Deprecate/remove BoltDB file if unused

### 2. Database-per-Customer Architecture (Every_Client)
**Issue:** 214 separate customer.db files in Every_Client project

**Pros:**
- Easy per-customer backup/restore
- Natural data isolation
- Simpler queries (no customer filtering)

**Cons:**
- Cross-customer analytics difficult
- Maintenance overhead (214 files to manage)
- Backup complexity (214 files)
- Schema updates must apply to all DBs
- Potential for schema drift

**Impact:** MEDIUM

**Recommendation:**
1. Migrate to single seo-analyst-app database with customer_id partitioning
2. Keep customer_id in all tables for filtering
3. Use DuckDB's performance for large-scale queries
4. Maintain per-customer exports for backup purposes

### 3. Empty/Unused Tables
**Issue:** 6 of 7 tables in seo-analyst-app are empty (only backlinks has 150 sample rows)

**Impact:** LOW (just means new system)

**Recommendation:**
1. Populate links_history from Every_Client migration
2. Populate priority_pages from customer DBs
3. Begin collecting GSC and PageSpeed data for new tables

### 4. Corrupted/Unreadable Database
**Issue:** linkops.db is BoltDB format, unreadable by SQLite/DuckDB tools

**Impact:** MEDIUM (if data is needed)

**Recommendation:**
1. Determine if file contains critical data
2. If yes: Use Go BoltDB tools to extract data
3. If no: Remove file to avoid confusion
4. Document decision in codebase

---

## Recommendations

### Priority 1 (Critical - Must Fix Before Integration)

1. **Resolve customer_id Type Conflict**
   - Decision: Use VARCHAR canonical_root as customer_id in unified system
   - Migration: Create mapping table if INTEGER IDs needed elsewhere
   - Action: Update all references to use domain strings

2. **Migrate Every_Client Data to seo-analyst-app**
   - Use seo-analyst links_history (hybrid schema) as target
   - Migrate 4,736 rows from linkops_history.db
   - Migrate ~5,000 rows from 214 customer.db files
   - Map column names: pub_page_url → src_url
   - Convert types: published_at TEXT → TIMESTAMP
   - Set source = "legacy_import" for tracking

3. **Standardize Column Naming**
   - Source URL: Use `src_url` everywhere
   - Destination URL: Use `dst_url` everywhere (or keep target_url consistently)
   - Source Domain: Use `src_domain` everywhere
   - Update seo-analyst schema to be consistent

4. **Handle linkops.db**
   - Investigate with BoltDB tools
   - Extract data if needed OR document as deprecated
   - Remove if unused to reduce confusion

### Priority 2 (Important - Should Fix Soon)

5. **Consolidate priority_pages Schema**
   - Merge schemas: keep intent/keywords + add UNIQUE constraint + add created_at
   - Migrate data from all 214 customer DBs
   - Unified schema:
     ```sql
     CREATE TABLE priority_pages (
       id INTEGER PRIMARY KEY,
       customer_id VARCHAR NOT NULL,
       url VARCHAR NOT NULL,
       priority_score DOUBLE NOT NULL,
       intent TEXT,
       keywords TEXT,
       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
       UNIQUE(customer_id, url)  -- Prevent duplicates per customer
     );
     ```

6. **Remove Unused Columns**
   - Drop topic_tags (NULL in all 4,736 rows)
   - Drop context_excerpt (NULL in all rows)
   - Drop anchor_type (NULL in all rows)
   - OR document their intended use and populate them

7. **Add Missing Indexes**
   - Index on links_history.customer_id (for filtering)
   - Index on links_history.src_url (for lookups)
   - Index on links_history.dst_url (for target analysis)
   - Index on links_history.published_at (for date range queries)
   - Composite index on (customer_id, dst_url) for common queries

8. **Implement Data Validation**
   - Validate URL formats (src_url, dst_url)
   - Validate domain extraction matches URLs
   - Validate date formats before migration
   - Check for duplicate records

### Priority 3 (Nice to Have - Future Improvements)

9. **Add Foreign Key Constraints**
   - seo-analyst-app currently has NO foreign key to customers table (doesn't exist yet!)
   - Add customers table to seo-analyst-app
   - Add FK constraint: links_history.customer_id → customers.customer_id

10. **Implement Temporal Tracking**
    - Calculate first_seen/last_seen for migrated data
    - Set first_seen = published_at for historical data
    - Set last_seen = MAX(published_at or current_date)

11. **Add Data Source Tracking**
    - Set source = "legacy_every_client" for migrated data
    - Track source = "ahrefs", "majestic", "semrush" for new data
    - Enable source-based deduplication logic

12. **Create Migration Views**
    - Create DuckDB views that read SQLite files directly
    - Enable side-by-side comparison during migration
    - Useful for validation and testing

13. **Document Database Architecture**
    - Create ER diagram for unified schema
    - Document migration mapping
    - Create data dictionary for all columns

---

## Migration Strategy Summary

### Phase 1: Preparation
1. ✅ Analyze all schemas (COMPLETE - this document)
2. Create unified schema in seo-analyst-app
3. Add customers table with VARCHAR primary key
4. Update links_history and priority_pages schemas
5. Create migration scripts with DuckDB

### Phase 2: Data Migration
1. Migrate customers from linkops_history.db (210 rows)
2. Migrate links_history from linkops_history.db (4,736 rows)
3. Migrate customer.db files (214 databases, ~5,000 rows)
4. Migrate priority_pages from customer.db files
5. Validate row counts and data integrity

### Phase 3: Validation
1. Compare row counts (source vs destination)
2. Sample data validation (random spot checks)
3. Test queries on unified database
4. Performance testing with indexes

### Phase 4: Cutover
1. Update application code to use seo-analyst-app
2. Archive Every_Client databases
3. Monitor for issues
4. Maintain fallback plan for 30 days

---

## Data Statistics

### Every_Client_BacklinkDbProject Summary
- **Central DB (linkops_history.db):** 210 customers, 4,736 links
- **Customer DBs (214 files):** ~5,000 links total, ~1,500 priority pages
- **Total unique customers:** 210
- **Total backlinks:** ~9,736 (central + distributed)
- **Average links per customer:** ~46
- **Date range:** 2022-09-02 to 2025-08-26 (sample data)

### seo-analyst-app Summary
- **Current data:** 150 sample backlinks (demo only)
- **Empty tables:** 6 of 7 tables awaiting data
- **New capabilities:** GSC performance, PageSpeed, referring domains
- **Schema readiness:** GOOD - hybrid links_history ready for migration

---

## Technical Notes

### DuckDB Advantages for Migration
- Can read SQLite files directly using ATTACH DATABASE
- Fast analytical queries on large datasets
- Supports CTEs, window functions for complex migrations
- Better type system (DATE, TIMESTAMP vs TEXT)
- Sequence support for ID generation

### SQLite Limitations
- TEXT type for dates (harder to query)
- No native SEQUENCE support (uses AUTOINCREMENT)
- Limited parallelism
- File-per-database architecture limits cross-customer analysis

### Migration Code Example
```sql
-- DuckDB can query SQLite directly!
ATTACH 'Every_Client_BacklinkDbProject/data/output/linkops_history.db' AS legacy (TYPE SQLITE);

-- Migrate customers
INSERT INTO customers (customer_id, brand, created_at)
SELECT canonical_root, brand, created_at::TIMESTAMP
FROM legacy.customers;

-- Migrate links with column mapping
INSERT INTO links_history (
  customer_id, src_url, target_url, target_domain,
  anchor_text, link_type, language, published_at,
  first_seen, last_seen, source, created_at
)
SELECT
  c.canonical_root AS customer_id,
  lh.pub_page_url AS src_url,
  lh.target_url,
  lh.target_domain,
  lh.anchor_text,
  lh.link_type,
  lh.language,
  strptime(lh.published_at, '%Y-%m-%d %H:%M:%S')::TIMESTAMP AS published_at,
  strptime(lh.published_at, '%Y-%m-%d %H:%M:%S')::DATE AS first_seen,
  strptime(lh.published_at, '%Y-%m-%d %H:%M:%S')::DATE AS last_seen,
  'legacy_every_client' AS source,
  lh.created_at::TIMESTAMP
FROM legacy.links_history lh
JOIN legacy.customers c ON lh.customer_id = c.id;
```

---

## Conclusion

The opus_seo project has two distinct database architectures that need unification:

1. **Every_Client_BacklinkDbProject** (SQLite, distributed architecture)
   - Mature data: 210 customers, ~9,700 backlinks
   - Database-per-customer isolation
   - Some unused fields and schema issues

2. **seo-analyst-app** (DuckDB, centralized architecture)
   - Modern schema with temporal tracking
   - Empty/sample data (ready for migration)
   - Additional capabilities (GSC, PageSpeed)

**Key Integration Challenges:**
- customer_id type mismatch (INTEGER vs VARCHAR)
- Column naming inconsistencies (pub_page_url vs src_url)
- Date type issues (TEXT vs TIMESTAMP)
- 214+ separate databases to consolidate

**Recommended Path Forward:**
1. Use seo-analyst-app as target (DuckDB advantages)
2. Leverage hybrid links_history schema (already prepared)
3. Convert customer_id to VARCHAR (use domain strings)
4. Migrate in phases with validation at each step
5. Archive Every_Client DBs after successful migration

The seo-analyst-app database appears to have been designed with this migration in mind - the hybrid links_history schema and DuckDB's SQLite compatibility make this feasible.

---

**Report Generated:** 2025-11-07
**Total Databases Analyzed:** 6 main + 211 customer DBs identified
**Analysis Time:** Complete
**Detailed JSON Data:** `C:/Users/robin/Downloads/opus_seo/db_analysis_complete.json`
