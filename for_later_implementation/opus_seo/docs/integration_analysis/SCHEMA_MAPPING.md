# Schema Mapping - Old to New

**Document Version:** 1.0
**Date:** 2025-11-07
**Author:** Agent 4 - Integration Designer
**Purpose:** Detailed mapping of all column transformations from source schemas to unified schema

---

## Table of Contents

1. [Customers Table Mapping](#1-customers-table-mapping)
2. [Links/Backlinks Table Mapping](#2-linksbacklinks-table-mapping)
3. [Priority Pages Table Mapping](#3-priority-pages-table-mapping)
4. [Data Type Conversions](#4-data-type-conversions)
5. [Transformation Functions](#5-transformation-functions)

---

## 1. Customers Table Mapping

### Source: Every_Client customers → Unified customers

| Old Column (SQLite) | New Column (DuckDB) | Transformation | Data Type | Notes |
|---------------------|---------------------|----------------|-----------|-------|
| id | id | Direct copy | INTEGER | Primary key preserved |
| canonical_root | canonical_root | Normalize domain | VARCHAR(255) | Remove www., lowercase |
| brand | brand | Direct copy | VARCHAR(255) | No change |
| created_at | created_at | Type cast | TIMESTAMP | TEXT → TIMESTAMP conversion |
| - | industry | NULL | VARCHAR(100) | NEW: For future categorization |
| - | tier | NULL | VARCHAR(20) | NEW: Customer tier (premium/standard/trial) |
| - | contact_email | NULL | VARCHAR(255) | NEW: For future use |
| - | contact_name | NULL | VARCHAR(255) | NEW: For future use |
| - | is_active | true | BOOLEAN | NEW: Default to active |
| - | updated_at | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Track updates |
| - | data_quality_score | 1.0 | DOUBLE | NEW: Quality tracking |

**Transformation SQL:**
```sql
INSERT INTO customers (id, canonical_root, brand, created_at, is_active, data_quality_score)
SELECT
    id,
    LOWER(TRIM(REPLACE(canonical_root, 'www.', ''))) as canonical_root,
    brand,
    created_at::TIMESTAMP,
    true as is_active,
    1.0 as data_quality_score
FROM sqlite_db.customers;
```

**Validation Checks:**
- Ensure canonical_root doesn't start with 'www.'
- Ensure canonical_root is lowercase
- Ensure no protocol (http:// or https://)
- Check for duplicates after normalization

---

## 2. Links/Backlinks Table Mapping

### Source A: Every_Client links_history → Unified backlinks

| Old Column (SQLite) | New Column (DuckDB) | Transformation | Data Type | Notes |
|---------------------|---------------------|----------------|-----------|-------|
| id | id | Direct copy | INTEGER | Primary key preserved |
| customer_id | customer_id | Direct copy | INTEGER | Foreign key - type matches now! |
| pub_page_url | source_url | Add protocol if missing | VARCHAR(2048) | **RENAMED** for clarity |
| pub_domain | source_domain | Normalize domain | VARCHAR(255) | **RENAMED**, extract & normalize |
| target_url | target_url | Add protocol if missing | VARCHAR(2048) | No name change |
| target_domain | target_domain | Normalize domain | VARCHAR(255) | Extract & normalize |
| anchor_text | anchor_text | Clean notes | TEXT | Remove parenthetical notes |
| link_type | link_type | Direct copy | VARCHAR(50) | Keep as-is (e.g., "Artikel") |
| language | language | Direct copy | VARCHAR(10) | Keep as-is (e.g., "SE") |
| published_at | published_at | Parse date | DATE | TEXT → DATE conversion |
| topic_tags | topic_tags | Direct copy | TEXT | Currently NULL - for future use |
| context_excerpt | context_excerpt | Direct copy | TEXT | Currently NULL - for future use |
| anchor_type | anchor_type | Direct copy | VARCHAR(50) | Currently NULL - for future use |
| created_at | created_at | Type cast | TIMESTAMP | TEXT → TIMESTAMP conversion |
| - | rel_attribute | NULL | VARCHAR(50) | NEW: dofollow/nofollow |
| - | domain_rating | NULL | INTEGER | NEW: For SEO metrics |
| - | domain_authority | NULL | INTEGER | NEW: For SEO metrics |
| - | spam_score | NULL | INTEGER | NEW: For SEO metrics |
| published_at | first_seen | Copy as fallback | DATE | Use published_at as initial first_seen |
| created_at | last_seen | Copy as fallback | DATE | Use created_at date as last_seen |
| - | source | 'legacy_every_client' | VARCHAR(50) | NEW: Track import source |
| - | import_batch_id | Generate UUID | VARCHAR(100) | NEW: Batch tracking |
| - | import_timestamp | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Import time |
| - | is_active | true | BOOLEAN | NEW: Default active |
| - | is_verified | false | BOOLEAN | NEW: Needs verification |
| - | data_quality_score | Calculate | DOUBLE | NEW: Based on completeness |
| - | raw_json | NULL | JSON | NEW: For future re-processing |
| - | notes | Extract from anchor_text | TEXT | NEW: Notes from anchor_text |
| - | updated_at | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Track updates |

**Transformation SQL:**
```sql
INSERT INTO backlinks (
    id, customer_id, source_url, source_domain, target_url, target_domain,
    anchor_text, anchor_type, link_type, language, published_at,
    first_seen, last_seen, source, import_batch_id, import_timestamp,
    is_active, data_quality_score, notes, created_at
)
SELECT
    lh.id,
    lh.customer_id,
    -- Add protocol if missing
    CASE
        WHEN lh.pub_page_url LIKE 'http://%' OR lh.pub_page_url LIKE 'https://%'
        THEN lh.pub_page_url
        ELSE 'https://' || lh.pub_page_url
    END as source_url,
    -- Normalize domain
    LOWER(TRIM(REPLACE(REPLACE(lh.pub_domain, 'www.', ''), 'https://', ''), 'http://', '')) as source_domain,
    -- Add protocol if missing
    CASE
        WHEN lh.target_url LIKE 'http://%' OR lh.target_url LIKE 'https://%'
        THEN lh.target_url
        ELSE 'https://' || lh.target_url
    END as target_url,
    -- Normalize domain
    LOWER(TRIM(REPLACE(REPLACE(lh.target_domain, 'www.', ''), 'https://', ''), 'http://', '')) as target_domain,
    -- Clean anchor text (remove notes in parentheses)
    REGEXP_REPLACE(lh.anchor_text, '\s*\([^)]+\)\s*$', '') as anchor_text,
    lh.anchor_type,
    lh.link_type,
    lh.language,
    -- Parse published_at from TEXT to DATE
    TRY_CAST(lh.published_at AS DATE) as published_at,
    -- Use published_at as first_seen
    TRY_CAST(lh.published_at AS DATE) as first_seen,
    -- Use created_at as last_seen
    CAST(lh.created_at AS DATE) as last_seen,
    'legacy_every_client' as source,
    'BATCH_' || CURRENT_DATE()::VARCHAR as import_batch_id,
    CURRENT_TIMESTAMP as import_timestamp,
    true as is_active,
    -- Calculate quality score based on field completeness
    (
        CASE WHEN lh.pub_page_url IS NOT NULL THEN 0.2 ELSE 0 END +
        CASE WHEN lh.target_url IS NOT NULL THEN 0.2 ELSE 0 END +
        CASE WHEN lh.anchor_text IS NOT NULL THEN 0.2 ELSE 0 END +
        CASE WHEN lh.published_at IS NOT NULL THEN 0.2 ELSE 0 END +
        CASE WHEN lh.link_type IS NOT NULL THEN 0.2 ELSE 0 END
    ) as data_quality_score,
    -- Extract notes from anchor_text
    CASE
        WHEN lh.anchor_text LIKE '%(%'
        THEN REGEXP_EXTRACT(lh.anchor_text, '\(([^)]+)\)', 1)
        ELSE NULL
    END as notes,
    lh.created_at::TIMESTAMP as created_at
FROM sqlite_db.links_history lh
WHERE lh.customer_id IN (SELECT id FROM customers);
```

**Data Quality Fixes Applied:**
1. **Invalid URLs:** Add 'https://' protocol if missing (fixes 3 invalid URLs)
2. **Domain extraction:** Remove protocol and www. from domains (fixes 2 mismatches)
3. **Anchor text cleaning:** Extract notes into separate field
4. **Date parsing:** Convert TEXT dates to proper DATE type

---

### Source B: seo-analyst-app backlinks → Unified backlinks

| Old Column (DuckDB) | New Column (Unified) | Transformation | Data Type | Notes |
|---------------------|---------------------|----------------|-----------|-------|
| id | id | Direct copy | INTEGER | Primary key |
| customer_id | customer_id | Convert to INTEGER | INTEGER | **CRITICAL: VARCHAR → INTEGER conversion** |
| src_url | source_url | Direct copy | VARCHAR(2048) | **RENAMED** (src → source) |
| src_domain | source_domain | Direct copy | VARCHAR(255) | **RENAMED** |
| dst_url | target_url | Direct copy | VARCHAR(2048) | **RENAMED** (dst → target) |
| target_domain | target_domain | Direct copy | VARCHAR(255) | Already matches |
| anchor_text | anchor_text | Direct copy | TEXT | Already matches |
| rel | rel_attribute | Direct copy | VARCHAR(50) | **RENAMED** for clarity |
| first_seen | first_seen | Direct copy | DATE | Already matches |
| last_seen | last_seen | Direct copy | DATE | Already matches |
| source | source | Direct copy | VARCHAR(50) | Already matches |
| created_at | created_at | Direct copy | TIMESTAMP | Already matches |
| - | link_type | NULL | VARCHAR(50) | NEW: From Every_Client |
| - | language | NULL | VARCHAR(10) | NEW: From Every_Client |
| - | published_at | first_seen | DATE | NEW: Use first_seen as fallback |
| - | anchor_type | Derive from anchor | VARCHAR(50) | NEW: Classify anchor type |
| - | topic_tags | NULL | TEXT | NEW: For future use |
| - | context_excerpt | NULL | TEXT | NEW: For future use |
| - | domain_rating | NULL | INTEGER | NEW: For future enrichment |
| - | import_batch_id | Generate UUID | VARCHAR(100) | NEW: Track migration |
| - | import_timestamp | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Migration time |
| - | is_active | true | BOOLEAN | NEW: Default active |
| - | data_quality_score | 1.0 | DOUBLE | NEW: Demo data is perfect |
| - | raw_json | NULL | JSON | NEW: For future use |
| - | updated_at | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Track updates |

**Transformation SQL:**
```sql
-- First, create customer_id mapping
-- Assuming customer_id VARCHAR values map to canonical_root in customers table
INSERT INTO backlinks (
    customer_id, source_url, source_domain, target_url, target_domain,
    anchor_text, rel_attribute, first_seen, last_seen, source,
    published_at, is_active, data_quality_score, import_batch_id,
    import_timestamp, created_at
)
SELECT
    c.id as customer_id,  -- Convert VARCHAR to INTEGER via lookup
    b.src_url as source_url,
    b.src_domain as source_domain,
    b.dst_url as target_url,
    b.target_domain,
    b.anchor_text,
    b.rel as rel_attribute,
    b.first_seen,
    b.last_seen,
    b.source,
    b.first_seen as published_at,  -- Use first_seen as fallback
    true as is_active,
    1.0 as data_quality_score,  -- Demo data is high quality
    'BATCH_SEO_ANALYST_' || CURRENT_DATE()::VARCHAR as import_batch_id,
    CURRENT_TIMESTAMP as import_timestamp,
    b.created_at
FROM old_seo_analyst.backlinks b
LEFT JOIN customers c ON c.canonical_root = b.customer_id  -- VARCHAR to INTEGER mapping
WHERE c.id IS NOT NULL;  -- Only migrate if customer exists
```

**Critical Note:**
- The customer_id conversion from VARCHAR to INTEGER requires a lookup in the customers table
- If customer_id is "demo" or doesn't exist in customers, either:
  1. Create a customer record first, OR
  2. Skip that record and log it in migration_log

---

### Source C: seo-analyst-app links_history → Unified backlinks

**Current Status:** EMPTY TABLE (0 rows)

This table appears to be a hybrid schema prepared for migration but never populated.

**Mapping (if data existed):**

| Old Column | New Column | Transformation | Notes |
|------------|------------|----------------|-------|
| id | id | Direct copy | PRIMARY KEY |
| customer_id | customer_id | Convert VARCHAR → INTEGER | Lookup in customers table |
| pub_domain | source_domain | Direct copy | Already normalized |
| src_url | source_url | Direct copy | Already matches |
| target_url | target_url | Direct copy | Already matches |
| target_domain | target_domain | Direct copy | Already matches |
| anchor_text | anchor_text | Direct copy | Already matches |
| rel | rel_attribute | Direct copy | Rename only |
| link_type | link_type | Direct copy | Already matches |
| language | language | Direct copy | Already matches |
| published_at | published_at | Direct copy | TIMESTAMP → DATE cast |
| first_seen | first_seen | Direct copy | Already matches |
| last_seen | last_seen | Direct copy | Already matches |
| source | source | Direct copy | Already matches |
| created_at | created_at | Direct copy | Already matches |

**Note:** This is the ideal target schema that was already prepared! If this had data, migration would be easier.

---

## 3. Priority Pages Table Mapping

### Source: Every_Client customer.db priority_pages → Unified priority_pages

| Old Column (SQLite) | New Column (DuckDB) | Transformation | Data Type | Notes |
|---------------------|---------------------|----------------|-----------|-------|
| id | id | Direct copy | INTEGER | Primary key |
| - | customer_id | Extract from DB path | INTEGER | NEW: Must determine from file location |
| url | url | Validate & normalize | VARCHAR(2048) | Ensure protocol exists |
| priority_score | priority_score | Direct copy | DOUBLE | REAL → DOUBLE (compatible) |
| intent | intent | Direct copy | VARCHAR(100) | Keep as-is |
| keywords | keywords | Direct copy | TEXT | Keep as-is |
| - | current_backlinks | Calculate | INTEGER | NEW: Count from backlinks table |
| - | target_backlinks | NULL | INTEGER | NEW: For future planning |
| - | current_position | NULL | DOUBLE | NEW: From GSC data |
| - | target_position | NULL | DOUBLE | NEW: For goal setting |
| - | is_active | true | BOOLEAN | NEW: Default active |
| - | created_at | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Migration time |
| - | updated_at | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Track updates |

**Transformation SQL:**
```sql
-- For each customer database file
-- Example: customers/example.com/customer.db

INSERT INTO priority_pages (
    customer_id, url, priority_score, intent, keywords,
    current_backlinks, is_active, created_at
)
SELECT
    :customer_id as customer_id,  -- From file path or customers table lookup
    CASE
        WHEN pp.url LIKE 'http://%' OR pp.url LIKE 'https://%'
        THEN pp.url
        ELSE 'https://' || pp.url
    END as url,
    COALESCE(pp.priority_score, 0.0) as priority_score,
    pp.intent,
    pp.keywords,
    -- Calculate current backlinks
    (SELECT COUNT(*)
     FROM backlinks b
     WHERE b.target_url = pp.url
       AND b.customer_id = :customer_id
       AND b.is_active = true) as current_backlinks,
    true as is_active,
    CURRENT_TIMESTAMP as created_at
FROM sqlite_customer_db.priority_pages pp;
```

**Customer ID Resolution:**
```sql
-- Determine customer_id from file path
-- Example path: customers/example.com/customer.db

SELECT id
FROM customers
WHERE canonical_root = 'example.com';  -- Extract from file path
```

---

### Source: seo-analyst-app priority_pages → Unified priority_pages

| Old Column (DuckDB) | New Column (Unified) | Transformation | Data Type | Notes |
|---------------------|---------------------|----------------|-----------|-------|
| id | id | Direct copy | INTEGER | Primary key |
| - | customer_id | Default or lookup | INTEGER | NEW: Must determine |
| url | url | Direct copy | VARCHAR(2048) | Already validated |
| priority_score | priority_score | Direct copy | DOUBLE | Already matches |
| created_at | created_at | Direct copy | TIMESTAMP | Already matches |
| - | intent | NULL | VARCHAR(100) | NEW: From Every_Client |
| - | keywords | NULL | TEXT | NEW: From Every_Client |
| - | current_backlinks | Calculate | INTEGER | NEW: From backlinks table |
| - | target_backlinks | NULL | INTEGER | NEW: For future |
| - | is_active | true | BOOLEAN | NEW: Default |
| - | updated_at | CURRENT_TIMESTAMP | TIMESTAMP | NEW: Track updates |

---

## 4. Data Type Conversions

### SQLite → DuckDB Type Mapping

| SQLite Type | DuckDB Type | Conversion Function | Notes |
|-------------|-------------|---------------------|-------|
| INTEGER | INTEGER | Direct | Compatible |
| TEXT | VARCHAR | Direct | Compatible |
| TEXT (dates) | DATE | `TRY_CAST(col AS DATE)` | Parse from 'YYYY-MM-DD HH:MM:SS' |
| DATETIME | TIMESTAMP | `col::TIMESTAMP` | Direct cast |
| REAL | DOUBLE | Direct | Compatible |
| NULL | NULL | Direct | Compatible |

### Special Conversions

#### 1. Date/Time Conversions

**published_at (TEXT → DATE):**
```sql
-- Format in SQLite: "2025-08-26 00:00:00"
TRY_CAST(published_at AS DATE)

-- Or with error handling:
CASE
    WHEN published_at LIKE '____-__-__ __:__:__'
    THEN CAST(SUBSTRING(published_at, 1, 10) AS DATE)
    ELSE NULL
END
```

**created_at (DATETIME → TIMESTAMP):**
```sql
created_at::TIMESTAMP
```

#### 2. customer_id (VARCHAR → INTEGER)

**Lookup-based conversion:**
```sql
-- Join with customers table
SELECT c.id as customer_id
FROM old_table ot
LEFT JOIN customers c ON c.canonical_root = ot.customer_id
```

**Important:** This requires customers table to be migrated first!

#### 3. Domain Normalization

**Remove protocol and www:**
```sql
LOWER(
    REPLACE(
        REPLACE(
            REPLACE(
                REPLACE(domain_field, 'https://', ''),
                'http://', ''
            ),
            'www.', ''
        ),
        '/', ''
    )
)
```

**Or using regex:**
```sql
LOWER(
    REGEXP_REPLACE(
        REGEXP_REPLACE(domain_field, '^https?://(www\.)?', ''),
        '/.*$', ''
    )
)
```

---

## 5. Transformation Functions

### Function: Normalize Domain

```sql
CREATE OR REPLACE FUNCTION normalize_domain(domain_str VARCHAR)
RETURNS VARCHAR AS
$$
    SELECT LOWER(
        REGEXP_REPLACE(
            REGEXP_REPLACE(domain_str, '^https?://(www\.)?', ''),
            '/.*$', ''
        )
    )
$$;
```

### Function: Add Protocol If Missing

```sql
CREATE OR REPLACE FUNCTION ensure_protocol(url_str VARCHAR)
RETURNS VARCHAR AS
$$
    SELECT CASE
        WHEN url_str LIKE 'http://%' OR url_str LIKE 'https://%'
        THEN url_str
        ELSE 'https://' || url_str
    END
$$;
```

### Function: Clean Anchor Text

```sql
CREATE OR REPLACE FUNCTION clean_anchor_text(anchor VARCHAR)
RETURNS VARCHAR AS
$$
    SELECT TRIM(REGEXP_REPLACE(anchor, '\s*\([^)]+\)\s*$', ''))
$$;
```

### Function: Extract Notes from Anchor

```sql
CREATE OR REPLACE FUNCTION extract_anchor_notes(anchor VARCHAR)
RETURNS VARCHAR AS
$$
    SELECT CASE
        WHEN anchor LIKE '%(%'
        THEN REGEXP_EXTRACT(anchor, '\(([^)]+)\)', 1)
        ELSE NULL
    END
$$;
```

### Function: Calculate Data Quality Score

```sql
CREATE OR REPLACE FUNCTION calculate_quality_score(
    source_url VARCHAR,
    target_url VARCHAR,
    anchor_text VARCHAR,
    published_at DATE,
    link_type VARCHAR
)
RETURNS DOUBLE AS
$$
    SELECT (
        CASE WHEN source_url IS NOT NULL AND
                  (source_url LIKE 'http://%' OR source_url LIKE 'https://%')
        THEN 0.25 ELSE 0 END +
        CASE WHEN target_url IS NOT NULL AND
                  (target_url LIKE 'http://%' OR target_url LIKE 'https://%')
        THEN 0.25 ELSE 0 END +
        CASE WHEN anchor_text IS NOT NULL AND LENGTH(anchor_text) > 0
        THEN 0.20 ELSE 0 END +
        CASE WHEN published_at IS NOT NULL THEN 0.15 ELSE 0 END +
        CASE WHEN link_type IS NOT NULL THEN 0.15 ELSE 0 END
    )
$$;
```

---

## 6. Validation Queries

### Post-Migration Validation

**Check Row Counts:**
```sql
-- Compare source and destination counts
SELECT 'Every_Client links' as source, COUNT(*) as count
FROM sqlite_db.links_history
UNION ALL
SELECT 'Unified backlinks (Every_Client source)' as source, COUNT(*) as count
FROM backlinks
WHERE source = 'legacy_every_client';
```

**Check Data Quality:**
```sql
-- Find low-quality records
SELECT
    id,
    customer_id,
    source_url,
    target_url,
    data_quality_score
FROM backlinks
WHERE data_quality_score < 0.8
ORDER BY data_quality_score ASC
LIMIT 100;
```

**Check for Invalid URLs:**
```sql
-- URLs without protocol
SELECT id, source_url, 'Missing protocol' as issue
FROM backlinks
WHERE source_url NOT LIKE 'http://%' AND source_url NOT LIKE 'https://%'
UNION ALL
SELECT id, target_url, 'Missing protocol' as issue
FROM backlinks
WHERE target_url NOT LIKE 'http://%' AND target_url NOT LIKE 'https://%';
```

**Check Foreign Keys:**
```sql
-- Orphaned backlinks (customer doesn't exist)
SELECT b.id, b.customer_id
FROM backlinks b
LEFT JOIN customers c ON b.customer_id = c.id
WHERE c.id IS NULL;
```

**Check Date Logic:**
```sql
-- Invalid date ranges
SELECT id, first_seen, last_seen
FROM backlinks
WHERE first_seen > last_seen;
```

---

## 7. Migration Checklist

### Pre-Migration

- [ ] Backup all source databases
- [ ] Create unified database with UNIFIED_SCHEMA.sql
- [ ] Test transformation functions on sample data
- [ ] Verify DuckDB can ATTACH SQLite databases
- [ ] Prepare customer_id mapping table

### During Migration

- [ ] Migrate customers table first
- [ ] Validate customer records
- [ ] Migrate backlinks from Every_Client central DB
- [ ] Migrate backlinks from 214 customer DBs
- [ ] Migrate priority_pages from customer DBs
- [ ] Run validation queries after each batch
- [ ] Log any transformation errors to migration_log

### Post-Migration

- [ ] Compare row counts (source vs destination)
- [ ] Run data quality checks
- [ ] Verify foreign key relationships
- [ ] Check for duplicates
- [ ] Update statistics (ANALYZE tables)
- [ ] Test application queries
- [ ] Document any data losses or transformations

---

## 8. Known Issues and Resolutions

### Issue 1: Invalid URLs (3 records)

**Problem:** Missing http:// or https:// protocol
**Detection:** `url NOT LIKE 'http://%' AND url NOT LIKE 'https://%'`
**Resolution:** Add 'https://' prefix during transformation
**Applied in:** `ensure_protocol()` function

### Issue 2: Domain Extraction Errors (2 records)

**Problem:** pub_domain contains full URL instead of just domain
**Example:** `pub_domain = 'https://www.x/sv-se'` (should be 'x')
**Resolution:** Use `normalize_domain()` function to extract properly
**Applied in:** All domain field transformations

### Issue 3: Anchor Text Contains Notes

**Problem:** Anchor text has internal notes in parentheses
**Example:** `"kosttillskott (sätt i kontexten för deras produkter)"`
**Resolution:** Split into `anchor_text` and `notes` fields
**Applied in:** `clean_anchor_text()` and `extract_anchor_notes()` functions

### Issue 4: customer_id Type Mismatch

**Problem:** VARCHAR in seo-analyst-app, INTEGER in Every_Client
**Resolution:** Use INTEGER in unified schema, lookup via customers.canonical_root
**Applied in:** All customer_id transformations

---

## 9. Example Complete Migration

### Step-by-Step Example: Migrating One Customer

```sql
-- Step 1: Attach source database
ATTACH 'Every_Client_BacklinkDbProject/data/output/linkops_history.db' AS sqlite_db (TYPE SQLITE);

-- Step 2: Migrate customer
INSERT INTO customers (id, canonical_root, brand, created_at)
SELECT
    id,
    normalize_domain(canonical_root) as canonical_root,
    brand,
    created_at::TIMESTAMP
FROM sqlite_db.customers
WHERE id = 193;  -- Example: 4him4her.com

-- Step 3: Migrate backlinks for this customer
INSERT INTO backlinks (
    customer_id, source_url, source_domain, target_url, target_domain,
    anchor_text, link_type, language, published_at, first_seen, last_seen,
    source, data_quality_score, is_active, created_at
)
SELECT
    lh.customer_id,
    ensure_protocol(lh.pub_page_url) as source_url,
    normalize_domain(lh.pub_domain) as source_domain,
    ensure_protocol(lh.target_url) as target_url,
    normalize_domain(lh.target_domain) as target_domain,
    clean_anchor_text(lh.anchor_text) as anchor_text,
    lh.link_type,
    lh.language,
    TRY_CAST(lh.published_at AS DATE) as published_at,
    TRY_CAST(lh.published_at AS DATE) as first_seen,
    CAST(lh.created_at AS DATE) as last_seen,
    'legacy_every_client' as source,
    calculate_quality_score(
        lh.pub_page_url, lh.target_url, lh.anchor_text,
        TRY_CAST(lh.published_at AS DATE), lh.link_type
    ) as data_quality_score,
    true as is_active,
    lh.created_at::TIMESTAMP as created_at
FROM sqlite_db.links_history lh
WHERE lh.customer_id = 193;

-- Step 4: Migrate priority pages
ATTACH 'Every_Client_BacklinkDbProject/data/output/customers/4him4her.com/customer.db'
    AS customer_db (TYPE SQLITE);

INSERT INTO priority_pages (customer_id, url, priority_score, intent, keywords)
SELECT
    193 as customer_id,
    ensure_protocol(pp.url) as url,
    COALESCE(pp.priority_score, 0.0) as priority_score,
    pp.intent,
    pp.keywords
FROM customer_db.priority_pages pp;

-- Step 5: Validate
SELECT 'customers' as table_name, COUNT(*) as count FROM customers WHERE id = 193
UNION ALL
SELECT 'backlinks' as table_name, COUNT(*) FROM backlinks WHERE customer_id = 193
UNION ALL
SELECT 'priority_pages' as table_name, COUNT(*) FROM priority_pages WHERE customer_id = 193;
```

---

**End of Schema Mapping Document**

**Next Steps:**
1. Review this mapping document
2. Test transformations on sample data (10-20 rows)
3. Create migration scripts using these transformations
4. Execute migration in batches with validation
5. Document any additional issues found during migration
