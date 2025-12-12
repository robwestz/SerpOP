# Migration Execution Plan

**Document Version:** 1.0
**Date:** 2025-11-07
**Author:** Agent 4 - Integration Designer
**Estimated Total Time:** 14-18 hours
**Risk Level:** MEDIUM (with proper backups and validation)

---

## Table of Contents

1. [Pre-Migration Phase](#phase-1-pre-migration-preparation)
2. [Central Database Migration](#phase-2-central-database-migration)
3. [Customer Databases Migration](#phase-3-customer-databases-migration)
4. [Data Quality & Validation](#phase-4-data-quality--validation)
5. [Post-Migration Setup](#phase-5-post-migration-setup)
6. [Rollback Procedures](#rollback-procedures)

---

## Overview

### Migration Scope

**Source Systems:**
- Every_Client_BacklinkDbProject (SQLite)
  - 1 central database (linkops_history.db)
  - 214 customer databases (customer.db files)
  - Total: ~10,000 backlinks, 210 customers, ~1,500 priority pages

- seo-analyst-app (DuckDB)
  - 150 demo backlinks (will be preserved)
  - 0 production data currently

**Target System:**
- Unified DuckDB database
- All data consolidated into single database
- Production-ready schema with indexes and constraints

### Critical Success Factors

1. **Zero Data Loss:** All source data must be accounted for
2. **Data Integrity:** Foreign keys and relationships must be valid
3. **Quality Improvement:** Fix 3 invalid URLs and 2 domain mismatches
4. **Traceability:** Every record must have import tracking
5. **Rollback Capability:** Maintain source databases until verification complete

---

## Phase 1: Pre-Migration Preparation

**Duration:** 2 hours
**Risk:** LOW
**Prerequisites:** None

### 1.1 Backup Everything

**Task:** Create complete backup of all databases
**Estimated Time:** 30 minutes

```bash
# Create backup directory
mkdir -p backups/2025-11-07

# Backup central database
cp Every_Client_BacklinkDbProject/data/output/linkops_history.db \
   backups/2025-11-07/linkops_history.backup.db

# Backup seo-analyst-app database
cp seo-analyst-app/seo_analyst.db \
   backups/2025-11-07/seo_analyst.backup.db

# Backup all customer databases
cp -r Every_Client_BacklinkDbProject/data/output/customers \
      backups/2025-11-07/customers_backup

# Create compressed archive
tar -czf backups/2025-11-07/full_backup_$(date +%Y%m%d_%H%M%S).tar.gz \
    Every_Client_BacklinkDbProject/data/output \
    seo-analyst-app/seo_analyst.db

# Verify backup integrity
ls -lh backups/2025-11-07/
```

**Validation:**
- [ ] linkops_history.backup.db exists and is readable
- [ ] seo_analyst.backup.db exists and is readable
- [ ] customers_backup directory contains 214 subdirectories
- [ ] Compressed archive created successfully
- [ ] Total backup size ~10-20 MB

**Notes:**
- Store backups on separate disk/location if possible
- Keep backups for at least 90 days after migration
- Document backup location in project README

---

### 1.2 Setup Target Database

**Task:** Create new unified database with schema
**Estimated Time:** 30 minutes

```bash
# Create migration directory
mkdir -p migration
cd migration

# Copy schema file
cp ../docs/integration_analysis/UNIFIED_SCHEMA.sql ./

# Create new database and apply schema
duckdb unified.db < UNIFIED_SCHEMA.sql

# Verify schema creation
duckdb unified.db -c "SELECT table_name FROM information_schema.tables WHERE table_schema='main';"

# Expected output:
# customers
# backlinks
# priority_pages
# referring_domains
# gsc_performance
# pagespeed
# migration_log
```

**Validation Checks:**
```sql
-- Check tables exist
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='main';
-- Expected: 7 tables

-- Check sequences exist
SELECT COUNT(*) FROM information_schema.sequences;
-- Expected: 6 sequences

-- Check views exist
SELECT COUNT(*) FROM information_schema.views WHERE table_schema='main';
-- Expected: 6 views

-- Verify indexes
SELECT table_name, COUNT(*) as index_count
FROM information_schema.indexes
WHERE table_schema='main'
GROUP BY table_name;
```

**Validation:**
- [ ] Database file created (unified.db)
- [ ] All 7 tables created
- [ ] All 6 sequences created
- [ ] All 6 views created
- [ ] Indexes created (count matches schema)
- [ ] Foreign key constraints active

---

### 1.3 Data Quality Pre-Fixes

**Task:** Fix known data quality issues in source databases
**Estimated Time:** 1 hour

**Issue 1: Fix 3 Invalid URLs (Missing Protocol)**

```sql
-- Connect to linkops_history.db
ATTACH 'Every_Client_BacklinkDbProject/data/output/linkops_history.db' AS sqlite_db (TYPE SQLITE);

-- Identify invalid URLs
SELECT id, pub_page_url
FROM sqlite_db.links_history
WHERE pub_page_url NOT LIKE 'http://%' AND pub_page_url NOT LIKE 'https://%';

-- Fix will be applied during migration transformation
-- Document the IDs for tracking
```

**Issue 2: Fix 2 Domain Extraction Errors**

```sql
-- Identify domain mismatches
SELECT id, pub_page_url, pub_domain,
       LOWER(REGEXP_REPLACE(REGEXP_REPLACE(pub_page_url, '^https?://(www\.)?', ''), '/.*$', '')) as correct_domain
FROM sqlite_db.links_history
WHERE pub_domain != LOWER(REGEXP_REPLACE(REGEXP_REPLACE(pub_page_url, '^https?://(www\.)?', ''), '/.*$', ''));

-- Fix will be applied during migration transformation
-- Document the IDs for tracking
```

**Issue 3: Standardize Domain Normalization**

```sql
-- Find domains with www. prefix
SELECT DISTINCT canonical_root
FROM sqlite_db.customers
WHERE canonical_root LIKE 'www.%';

-- Normalization will be applied during migration
```

**Validation:**
- [ ] All invalid URLs identified and documented
- [ ] All domain mismatches identified and documented
- [ ] List of www. domains created
- [ ] Transformation functions tested

**Create Tracking Document:**
```bash
# Create data quality log
cat > migration/data_quality_fixes.log <<EOF
# Data Quality Fixes Applied During Migration
Date: $(date)

## Invalid URLs Fixed (3 records)
- Record ID: [list IDs here after identification]
- Fix: Added https:// protocol prefix

## Domain Extraction Fixed (2 records)
- Record ID: [list IDs here after identification]
- Fix: Re-extracted domain using normalize_domain() function

## Domain Normalization (all records)
- Fix: Removed www. prefix from all domains
- Applied to: customers.canonical_root, backlinks domains

## Anchor Text Cleaning
- Fix: Extracted notes from anchor_text to notes field
- Pattern: "text (note)" → anchor_text: "text", notes: "note"
EOF
```

---

## Phase 2: Central Database Migration

**Duration:** 4 hours
**Risk:** LOW
**Prerequisites:** Phase 1 complete

### 2.1 Migrate Customers Table

**Task:** Migrate all customers from linkops_history.db
**Estimated Time:** 30 minutes
**Expected Rows:** 210

```sql
-- Attach source database
ATTACH 'Every_Client_BacklinkDbProject/data/output/linkops_history.db' AS sqlite_db (TYPE SQLITE);

-- Insert customers with normalization
INSERT INTO customers (id, canonical_root, brand, created_at, is_active, data_quality_score)
SELECT
    id,
    LOWER(TRIM(REPLACE(canonical_root, 'www.', ''))) as canonical_root,
    brand,
    created_at::TIMESTAMP,
    true as is_active,
    1.0 as data_quality_score
FROM sqlite_db.customers;

-- Log migration
INSERT INTO migration_log (source_table, issue_type, issue_description, severity, resolved)
VALUES (
    'sqlite_db.customers',
    'info',
    'Migrated ' || (SELECT COUNT(*) FROM customers) || ' customer records',
    'info',
    true
);

-- Detach source
DETACH sqlite_db;
```

**Validation Checks:**
```sql
-- Row count verification
SELECT 'Source' as db, COUNT(*) as count FROM sqlite_db.customers
UNION ALL
SELECT 'Target' as db, COUNT(*) FROM customers;
-- Both should be 210

-- Check for duplicates after normalization
SELECT canonical_root, COUNT(*) as count
FROM customers
GROUP BY canonical_root
HAVING count > 1;
-- Should return 0 rows

-- Check data quality
SELECT
    COUNT(*) as total,
    COUNT(CASE WHEN canonical_root LIKE 'www.%' THEN 1 END) as has_www,
    COUNT(CASE WHEN canonical_root LIKE 'http%' THEN 1 END) as has_protocol,
    AVG(data_quality_score) as avg_quality
FROM customers;
-- has_www should be 0, has_protocol should be 0

-- Sample check
SELECT * FROM customers ORDER BY id LIMIT 10;
```

**Validation:**
- [ ] Row count matches (210 = 210)
- [ ] No duplicates after normalization
- [ ] No www. prefix in any domain
- [ ] No http:// or https:// in any domain
- [ ] All quality scores = 1.0
- [ ] Migration log entry created

**Expected Issues:**
- Potential duplicate canonical_root after normalization (if "example.com" and "www.example.com" both existed)
- **Resolution:** Keep first occurrence, log duplicate in migration_log

---

### 2.2 Migrate Central Links History

**Task:** Migrate links_history from linkops_history.db to backlinks
**Estimated Time:** 2 hours
**Expected Rows:** ~4,736

```sql
-- Attach source
ATTACH 'Every_Client_BacklinkDbProject/data/output/linkops_history.db' AS sqlite_db (TYPE SQLITE);

-- Create batch tracking ID
SET VARIABLE batch_id = 'BATCH_CENTRAL_' || CAST(CURRENT_DATE() AS VARCHAR);

-- Migrate with full transformations
INSERT INTO backlinks (
    id,
    customer_id,
    source_url,
    source_domain,
    target_url,
    target_domain,
    anchor_text,
    anchor_type,
    link_type,
    language,
    published_at,
    first_seen,
    last_seen,
    source,
    import_batch_id,
    import_timestamp,
    is_active,
    data_quality_score,
    notes,
    created_at
)
SELECT
    lh.id,
    lh.customer_id,
    -- Fix invalid URLs
    CASE
        WHEN lh.pub_page_url LIKE 'http://%' OR lh.pub_page_url LIKE 'https://%'
        THEN lh.pub_page_url
        ELSE 'https://' || lh.pub_page_url
    END as source_url,
    -- Normalize source domain
    LOWER(TRIM(
        REPLACE(REPLACE(REPLACE(lh.pub_domain, 'https://', ''), 'http://', ''), 'www.', '')
    )) as source_domain,
    -- Fix invalid URLs
    CASE
        WHEN lh.target_url LIKE 'http://%' OR lh.target_url LIKE 'https://%'
        THEN lh.target_url
        ELSE 'https://' || lh.target_url
    END as target_url,
    -- Normalize target domain
    LOWER(TRIM(
        REPLACE(REPLACE(REPLACE(lh.target_domain, 'https://', ''), 'http://', ''), 'www.', '')
    )) as target_domain,
    -- Clean anchor text
    REGEXP_REPLACE(COALESCE(lh.anchor_text, ''), '\s*\([^)]+\)\s*$', '') as anchor_text,
    lh.anchor_type,
    lh.link_type,
    lh.language,
    TRY_CAST(lh.published_at AS DATE) as published_at,
    TRY_CAST(lh.published_at AS DATE) as first_seen,
    CAST(lh.created_at AS DATE) as last_seen,
    'legacy_every_client' as source,
    getvariable('batch_id') as import_batch_id,
    CURRENT_TIMESTAMP as import_timestamp,
    true as is_active,
    -- Calculate quality score
    (
        CASE WHEN lh.pub_page_url IS NOT NULL THEN 0.25 ELSE 0 END +
        CASE WHEN lh.target_url IS NOT NULL THEN 0.25 ELSE 0 END +
        CASE WHEN lh.anchor_text IS NOT NULL AND LENGTH(lh.anchor_text) > 0 THEN 0.20 ELSE 0 END +
        CASE WHEN lh.published_at IS NOT NULL THEN 0.15 ELSE 0 END +
        CASE WHEN lh.link_type IS NOT NULL THEN 0.15 ELSE 0 END
    ) as data_quality_score,
    -- Extract notes
    CASE
        WHEN lh.anchor_text LIKE '%(%'
        THEN REGEXP_EXTRACT(lh.anchor_text, '\(([^)]+)\)', 1)
        ELSE NULL
    END as notes,
    lh.created_at::TIMESTAMP as created_at
FROM sqlite_db.links_history lh
WHERE lh.customer_id IN (SELECT id FROM customers);  -- Only if customer exists

-- Log migration
INSERT INTO migration_log (source_table, issue_type, issue_description, severity, resolved)
SELECT
    'sqlite_db.links_history',
    'info',
    'Migrated ' || CAST(COUNT(*) AS VARCHAR) || ' backlink records',
    'info',
    true
FROM backlinks
WHERE source = 'legacy_every_client';

-- Detach
DETACH sqlite_db;
```

**Validation Checks:**
```sql
-- Row count
SELECT 'Source' as db, COUNT(*) FROM sqlite_db.links_history
UNION ALL
SELECT 'Target' as db, COUNT(*) FROM backlinks WHERE source = 'legacy_every_client';

-- Data quality distribution
SELECT
    CASE
        WHEN data_quality_score >= 0.9 THEN 'Excellent (>= 0.9)'
        WHEN data_quality_score >= 0.8 THEN 'Good (0.8-0.9)'
        WHEN data_quality_score >= 0.6 THEN 'Fair (0.6-0.8)'
        ELSE 'Poor (< 0.6)'
    END as quality_tier,
    COUNT(*) as count
FROM backlinks
WHERE source = 'legacy_every_client'
GROUP BY quality_tier;

-- Check for invalid URLs
SELECT COUNT(*) as invalid_urls
FROM backlinks
WHERE source = 'legacy_every_client'
  AND (source_url NOT LIKE 'http://%' AND source_url NOT LIKE 'https://%')
   OR (target_url NOT LIKE 'http://%' AND target_url NOT LIKE 'https://%');
-- Should be 0

-- Check foreign keys
SELECT COUNT(*) as orphaned
FROM backlinks b
LEFT JOIN customers c ON b.customer_id = c.id
WHERE b.source = 'legacy_every_client' AND c.id IS NULL;
-- Should be 0

-- Check domain normalization
SELECT COUNT(*) as has_www
FROM backlinks
WHERE source = 'legacy_every_client'
  AND (source_domain LIKE 'www.%' OR target_domain LIKE 'www.%');
-- Should be 0

-- Sample verification
SELECT
    id,
    customer_id,
    source_url,
    source_domain,
    target_url,
    anchor_text,
    data_quality_score,
    notes
FROM backlinks
WHERE source = 'legacy_every_client'
ORDER BY id
LIMIT 10;
```

**Validation:**
- [ ] Row count matches source
- [ ] No invalid URLs (all have protocol)
- [ ] No orphaned records (all customers exist)
- [ ] No www. in domains
- [ ] Data quality scores calculated
- [ ] Notes extracted from anchor_text
- [ ] Sample data looks correct
- [ ] Migration log updated

**Estimated Performance:**
- 4,736 rows
- ~30-60 seconds for INSERT
- ~10 seconds for validation queries

---

### 2.3 Migration Error Handling

**Task:** Log and handle any errors during central migration
**Estimated Time:** 30 minutes

```sql
-- Query errors from migration
SELECT *
FROM migration_log
WHERE severity IN ('critical', 'warning')
  AND resolved = false
ORDER BY timestamp DESC;

-- If errors found, investigate and resolve
-- Example: Orphaned records
INSERT INTO migration_log (source_table, source_id, issue_type, issue_description, severity)
SELECT
    'links_history',
    CAST(lh.id AS VARCHAR),
    'orphaned_customer',
    'Customer ID ' || CAST(lh.customer_id AS VARCHAR) || ' not found in customers table',
    'critical'
FROM sqlite_db.links_history lh
LEFT JOIN customers c ON lh.customer_id = c.id
WHERE c.id IS NULL;

-- Resolve by creating missing customers OR skipping those records
```

**Common Issues & Resolutions:**

| Issue | Detection | Resolution |
|-------|-----------|------------|
| Orphaned customer_id | FK check fails | Create customer record or skip |
| Invalid date format | TRY_CAST returns NULL | Set to NULL and log |
| Duplicate natural key | UNIQUE constraint violation | Skip duplicate, log warning |
| Invalid URL format | Protocol check fails | Add protocol prefix |
| Domain extraction failure | Domain contains / or protocol | Re-extract using regex |

---

## Phase 3: Customer Databases Migration

**Duration:** 8 hours
**Risk:** MEDIUM (214 databases to process)
**Prerequisites:** Phase 2 complete

### 3.1 Batch Strategy

**Approach:** Process in batches of 10-20 customers
**Why:** Allows validation between batches, easier error recovery

**Batch Schedule:**
- Batch 1-10: 30 minutes each = 5 hours total
- Validation after each batch: 30 minutes
- Total: ~8 hours

### 3.2 Customer Database Migration Script

**Create Reusable Script:** `migration/migrate_customer_batch.sql`

```sql
-- migrate_customer_batch.sql
-- Usage: Call with customer_id and db_path parameters

-- Parameters (set before running)
-- SET VARIABLE customer_id = 193;
-- SET VARIABLE db_path = 'Every_Client_BacklinkDbProject/data/output/customers/4him4her.com/customer.db';

-- Attach customer database
ATTACH getvariable('db_path') AS customer_db (TYPE SQLITE);

-- Get batch ID
SET VARIABLE batch_id = 'BATCH_CUSTOMER_' || CAST(getvariable('customer_id') AS VARCHAR) || '_' || CAST(CURRENT_DATE() AS VARCHAR);

-- Migrate priority_pages first
INSERT INTO priority_pages (
    customer_id,
    url,
    priority_score,
    intent,
    keywords,
    is_active,
    created_at
)
SELECT
    CAST(getvariable('customer_id') AS INTEGER) as customer_id,
    CASE
        WHEN pp.url LIKE 'http://%' OR pp.url LIKE 'https://%'
        THEN pp.url
        ELSE 'https://' || pp.url
    END as url,
    COALESCE(pp.priority_score, 0.0) as priority_score,
    pp.intent,
    pp.keywords,
    true as is_active,
    CURRENT_TIMESTAMP as created_at
FROM customer_db.priority_pages pp
ON CONFLICT (customer_id, url) DO NOTHING;  -- Skip duplicates

-- Migrate links_history
INSERT INTO backlinks (
    customer_id,
    source_url,
    source_domain,
    target_url,
    target_domain,
    anchor_text,
    anchor_type,
    link_type,
    language,
    published_at,
    first_seen,
    last_seen,
    source,
    import_batch_id,
    import_timestamp,
    is_active,
    data_quality_score,
    notes,
    created_at
)
SELECT
    CAST(getvariable('customer_id') AS INTEGER) as customer_id,
    -- Fix URLs
    CASE
        WHEN lh.pub_page_url LIKE 'http://%' OR lh.pub_page_url LIKE 'https://%'
        THEN lh.pub_page_url
        ELSE 'https://' || lh.pub_page_url
    END as source_url,
    -- Normalize domain
    LOWER(TRIM(REPLACE(REPLACE(REPLACE(lh.pub_domain, 'https://', ''), 'http://', ''), 'www.', ''))) as source_domain,
    CASE
        WHEN lh.target_url LIKE 'http://%' OR lh.target_url LIKE 'https://%'
        THEN lh.target_url
        ELSE 'https://' || lh.target_url
    END as target_url,
    LOWER(TRIM(REPLACE(REPLACE(REPLACE(lh.target_domain, 'https://', ''), 'http://', ''), 'www.', ''))) as target_domain,
    REGEXP_REPLACE(COALESCE(lh.anchor_text, ''), '\s*\([^)]+\)\s*$', '') as anchor_text,
    lh.anchor_type,
    lh.link_type,
    lh.language,
    TRY_CAST(lh.published_at AS DATE) as published_at,
    TRY_CAST(lh.published_at AS DATE) as first_seen,
    CAST(lh.created_at AS DATE) as last_seen,
    'legacy_customer_db' as source,
    getvariable('batch_id') as import_batch_id,
    CURRENT_TIMESTAMP as import_timestamp,
    true as is_active,
    (
        CASE WHEN lh.pub_page_url IS NOT NULL THEN 0.25 ELSE 0 END +
        CASE WHEN lh.target_url IS NOT NULL THEN 0.25 ELSE 0 END +
        CASE WHEN lh.anchor_text IS NOT NULL THEN 0.20 ELSE 0 END +
        CASE WHEN lh.published_at IS NOT NULL THEN 0.15 ELSE 0 END +
        CASE WHEN lh.link_type IS NOT NULL THEN 0.15 ELSE 0 END
    ) as data_quality_score,
    CASE
        WHEN lh.anchor_text LIKE '%(%'
        THEN REGEXP_EXTRACT(lh.anchor_text, '\(([^)]+)\)', 1)
        ELSE NULL
    END as notes,
    lh.created_at::TIMESTAMP as created_at
FROM customer_db.links_history lh
ON CONFLICT (customer_id, source_url, target_url, COALESCE(anchor_text, ''), COALESCE(first_seen::VARCHAR, ''))
    DO NOTHING;  -- Skip duplicates

-- Update current_backlinks count in priority_pages
UPDATE priority_pages pp
SET current_backlinks = (
    SELECT COUNT(*)
    FROM backlinks b
    WHERE b.customer_id = pp.customer_id
      AND b.target_url = pp.url
      AND b.is_active = true
)
WHERE pp.customer_id = CAST(getvariable('customer_id') AS INTEGER);

-- Log migration
INSERT INTO migration_log (source_table, source_id, issue_type, issue_description, severity, resolved)
VALUES (
    'customer_db',
    getvariable('customer_id'),
    'info',
    'Migrated customer ' || getvariable('customer_id') || ': ' ||
    (SELECT COUNT(*) FROM backlinks WHERE customer_id = CAST(getvariable('customer_id') AS INTEGER) AND source = 'legacy_customer_db') || ' backlinks, ' ||
    (SELECT COUNT(*) FROM priority_pages WHERE customer_id = CAST(getvariable('customer_id') AS INTEGER)) || ' priority pages',
    'info',
    true
);

-- Detach
DETACH customer_db;

-- Output summary
SELECT
    'Customer ID' as metric,
    getvariable('customer_id') as value
UNION ALL
SELECT
    'Backlinks migrated',
    CAST(COUNT(*) AS VARCHAR)
FROM backlinks
WHERE customer_id = CAST(getvariable('customer_id') AS INTEGER) AND source = 'legacy_customer_db'
UNION ALL
SELECT
    'Priority pages migrated',
    CAST(COUNT(*) AS VARCHAR)
FROM priority_pages
WHERE customer_id = CAST(getvariable('customer_id') AS INTEGER);
```

### 3.3 Batch Execution Script

**Create:** `migration/run_all_customer_migrations.py`

```python
#!/usr/bin/env python3
"""
Run all customer database migrations in batches
"""
import duckdb
import os
from pathlib import Path
from datetime import datetime

# Configuration
UNIFIED_DB = "migration/unified.db"
CUSTOMERS_DIR = "Every_Client_BacklinkDbProject/data/output/customers"
BATCH_SIZE = 10
MIGRATION_SCRIPT = "migration/migrate_customer_batch.sql"

def get_customer_databases():
    """Find all customer database files"""
    customers = []
    for domain_dir in Path(CUSTOMERS_DIR).iterdir():
        if domain_dir.is_dir():
            db_file = domain_dir / "customer.db"
            if db_file.exists():
                customers.append({
                    'domain': domain_dir.name,
                    'path': str(db_file)
                })
    return customers

def get_customer_id(conn, domain):
    """Lookup customer_id by domain"""
    result = conn.execute(
        "SELECT id FROM customers WHERE canonical_root = ?",
        [domain]
    ).fetchone()
    return result[0] if result else None

def migrate_customer(conn, customer_id, db_path):
    """Migrate a single customer database"""
    print(f"  Migrating customer {customer_id} from {db_path}")

    # Set variables
    conn.execute(f"SET VARIABLE customer_id = {customer_id}")
    conn.execute(f"SET VARIABLE db_path = '{db_path}'")

    # Run migration script
    with open(MIGRATION_SCRIPT, 'r') as f:
        script = f.read()
        conn.execute(script)

    return True

def validate_batch(conn, batch_customer_ids):
    """Validate a batch of migrations"""
    print(f"\n  Validating batch: {batch_customer_ids}")

    for customer_id in batch_customer_ids:
        result = conn.execute("""
            SELECT
                COUNT(*) as backlink_count,
                (SELECT COUNT(*) FROM priority_pages WHERE customer_id = ?) as priority_count
            FROM backlinks
            WHERE customer_id = ?
        """, [customer_id, customer_id]).fetchone()

        print(f"    Customer {customer_id}: {result[0]} backlinks, {result[1]} priority pages")

    # Check for errors
    errors = conn.execute("""
        SELECT COUNT(*)
        FROM migration_log
        WHERE severity IN ('critical', 'warning')
          AND resolved = false
          AND source_id IN (SELECT CAST(? AS VARCHAR))
    """, [','.join(map(str, batch_customer_ids))]).fetchone()[0]

    if errors > 0:
        print(f"    WARNING: {errors} errors found in migration log!")
        return False

    return True

def main():
    print("Customer Database Migration Script")
    print("=" * 50)
    print(f"Start time: {datetime.now()}")

    # Connect to unified database
    conn = duckdb.connect(UNIFIED_DB)

    # Get all customer databases
    customers = get_customer_databases()
    print(f"\nFound {len(customers)} customer databases")

    # Read migration script
    with open(MIGRATION_SCRIPT, 'r') as f:
        migration_script = f.read()

    # Process in batches
    total_migrated = 0
    total_skipped = 0
    batch_num = 1

    for i in range(0, len(customers), BATCH_SIZE):
        batch = customers[i:i + BATCH_SIZE]
        print(f"\n{'='*50}")
        print(f"Processing Batch {batch_num} ({len(batch)} customers)")
        print(f"{'='*50}")

        batch_customer_ids = []

        for customer in batch:
            # Get customer ID
            customer_id = get_customer_id(conn, customer['domain'])

            if customer_id is None:
                print(f"  SKIP: Customer not found for domain {customer['domain']}")
                total_skipped += 1
                continue

            # Migrate
            try:
                migrate_customer(conn, customer_id, customer['path'])
                batch_customer_ids.append(customer_id)
                total_migrated += 1
            except Exception as e:
                print(f"  ERROR: Failed to migrate customer {customer_id}: {e}")
                conn.execute("""
                    INSERT INTO migration_log (source_table, source_id, issue_type, issue_description, severity)
                    VALUES ('customer_db', ?, 'migration_error', ?, 'critical')
                """, [str(customer_id), str(e)])
                total_skipped += 1

        # Validate batch
        if batch_customer_ids:
            validate_batch(conn, batch_customer_ids)

        batch_num += 1

        # Checkpoint after each batch
        conn.execute("CHECKPOINT")

    # Final summary
    print(f"\n{'='*50}")
    print("Migration Complete!")
    print(f"{'='*50}")
    print(f"Total customers migrated: {total_migrated}")
    print(f"Total customers skipped: {total_skipped}")
    print(f"End time: {datetime.now()}")

    # Final validation
    summary = conn.execute("""
        SELECT
            (SELECT COUNT(*) FROM customers) as total_customers,
            (SELECT COUNT(*) FROM backlinks) as total_backlinks,
            (SELECT COUNT(*) FROM priority_pages) as total_priority_pages,
            (SELECT COUNT(*) FROM migration_log WHERE severity = 'critical' AND resolved = false) as critical_errors
    """).fetchone()

    print(f"\nFinal Database State:")
    print(f"  Customers: {summary[0]}")
    print(f"  Backlinks: {summary[1]}")
    print(f"  Priority Pages: {summary[2]}")
    print(f"  Critical Errors: {summary[3]}")

    conn.close()

if __name__ == "__main__":
    main()
```

**Make it executable:**
```bash
chmod +x migration/run_all_customer_migrations.py
```

---

## Phase 4: Data Quality & Validation

**Duration:** 2 hours
**Risk:** LOW
**Prerequisites:** Phase 3 complete

### 4.1 Comprehensive Validation

**Run validation script:** `migration/validate_migration.sql`

```sql
-- validation script content will be in separate file
```

See [validation script section](#validation-scripts) below.

### 4.2 Data Quality Report

**Generate report:**
```sql
-- Run comprehensive data quality checks
SELECT * FROM v_data_quality_overview;

-- Check for issues
SELECT
    severity,
    COUNT(*) as count
FROM migration_log
GROUP BY severity
ORDER BY
    CASE severity
        WHEN 'critical' THEN 1
        WHEN 'warning' THEN 2
        WHEN 'info' THEN 3
    END;

-- Generate summary report
COPY (
    SELECT
        'Total Customers' as metric,
        CAST(COUNT(*) AS VARCHAR) as value
    FROM customers
    UNION ALL
    SELECT 'Total Backlinks', CAST(COUNT(*) AS VARCHAR) FROM backlinks
    UNION ALL
    SELECT 'Total Priority Pages', CAST(COUNT(*) AS VARCHAR) FROM priority_pages
    UNION ALL
    SELECT 'Avg Data Quality', CAST(AVG(data_quality_score) AS VARCHAR) FROM backlinks
    UNION ALL
    SELECT 'Critical Errors', CAST(COUNT(*) AS VARCHAR) FROM migration_log WHERE severity = 'critical' AND resolved = false
) TO 'migration/migration_summary.csv' (HEADER, DELIMITER ',');
```

---

## Phase 5: Post-Migration Setup

**Duration:** 2 hours
**Risk:** LOW
**Prerequisites:** Phase 4 complete, all validations passed

### 5.1 Optimize Database

```sql
-- Update statistics for query optimizer
ANALYZE customers;
ANALYZE backlinks;
ANALYZE priority_pages;
ANALYZE referring_domains;
ANALYZE gsc_performance;
ANALYZE pagespeed;

-- Checkpoint to flush changes
CHECKPOINT;

-- Verify indexes
SELECT
    table_name,
    COUNT(*) as index_count
FROM information_schema.indexes
WHERE table_schema = 'main'
GROUP BY table_name;
```

### 5.2 Update Application Configuration

**Update connection strings:**

```python
# Old (Every_Client_BacklinkDbProject)
DB_PATH = "Every_Client_BacklinkDbProject/data/output/linkops_history.db"
conn = sqlite3.connect(DB_PATH)

# New (Unified)
DB_PATH = "migration/unified.db"
conn = duckdb.connect(DB_PATH)
```

### 5.3 Archive Old Databases

```bash
# Move old databases to archive
mkdir -p archive/pre_migration_$(date +%Y%m%d)

mv Every_Client_BacklinkDbProject/data/output/linkops_history.db \
   archive/pre_migration_$(date +%Y%m%d)/

mv Every_Client_BacklinkDbProject/data/output/customers \
   archive/pre_migration_$(date +%Y%m%d)/

# Keep backups separate from archive
# Backups remain in backups/2025-11-07/
```

---

## Rollback Procedures

### If Migration Fails During Phase 2

```bash
# Stop migration
# Delete partially populated unified.db
rm migration/unified.db

# Restore from backup
cp backups/2025-11-07/seo_analyst.backup.db seo-analyst-app/seo_analyst.db

# Source databases unchanged, can retry
```

### If Issues Found After Phase 4

```bash
# Option 1: Restore everything from backup
cp backups/2025-11-07/linkops_history.backup.db \
   Every_Client_BacklinkDbProject/data/output/linkops_history.db

cp -r backups/2025-11-07/customers_backup/* \
      Every_Client_BacklinkDbProject/data/output/customers/

# Option 2: Keep unified DB but revert application config
# Just change connection strings back to old databases
```

---

## Validation Scripts

### Create: `migration/validate_migration.sql`

```sql
-- Comprehensive validation queries
-- Run after migration complete

-- Row count comparison
CREATE TEMPORARY TABLE validation_results AS
SELECT
    'customers' as table_name,
    210 as expected_count,
    (SELECT COUNT(*) FROM customers) as actual_count,
    CASE WHEN (SELECT COUNT(*) FROM customers) = 210 THEN 'PASS' ELSE 'FAIL' END as status
UNION ALL
SELECT
    'backlinks_central',
    4736,
    (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_every_client'),
    CASE WHEN (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_every_client') >= 4736 THEN 'PASS' ELSE 'FAIL' END
UNION ALL
SELECT
    'priority_pages',
    300,
    (SELECT COUNT(*) FROM priority_pages),
    CASE WHEN (SELECT COUNT(*) FROM priority_pages) >= 300 THEN 'PASS' ELSE 'FAIL' END;

-- Display results
SELECT * FROM validation_results;

-- Check for critical issues
SELECT
    'Invalid URLs' as check_name,
    COUNT(*) as issue_count,
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END as status
FROM backlinks
WHERE (source_url NOT LIKE 'http://%' AND source_url NOT LIKE 'https://%')
   OR (target_url NOT LIKE 'http://%' AND target_url NOT LIKE 'https://%')
UNION ALL
SELECT
    'Orphaned Backlinks',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM backlinks b
LEFT JOIN customers c ON b.customer_id = c.id
WHERE c.id IS NULL
UNION ALL
SELECT
    'Invalid Date Ranges',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM backlinks
WHERE first_seen > last_seen
UNION ALL
SELECT
    'Domains with www.',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM backlinks
WHERE source_domain LIKE 'www.%' OR target_domain LIKE 'www.%';

-- Summary
SELECT
    CASE WHEN COUNT(*) = SUM(CASE WHEN status = 'PASS' THEN 1 ELSE 0 END)
        THEN 'ALL CHECKS PASSED'
        ELSE 'SOME CHECKS FAILED - REVIEW RESULTS'
    END as overall_status,
    COUNT(*) as total_checks,
    SUM(CASE WHEN status = 'PASS' THEN 1 ELSE 0 END) as passed,
    SUM(CASE WHEN status = 'FAIL' THEN 1 ELSE 0 END) as failed
FROM (
    SELECT status FROM validation_results
    UNION ALL
    SELECT CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END FROM backlinks WHERE source_url NOT LIKE 'http%'
);
```

---

## Timeline Summary

| Phase | Duration | Start | End |
|-------|----------|-------|-----|
| Phase 1: Preparation | 2 hours | 00:00 | 02:00 |
| Phase 2: Central DB Migration | 4 hours | 02:00 | 06:00 |
| Phase 3: Customer DBs Migration | 8 hours | 06:00 | 14:00 |
| Phase 4: Validation | 2 hours | 14:00 | 16:00 |
| Phase 5: Post-Migration | 2 hours | 16:00 | 18:00 |
| **Total** | **18 hours** | **00:00** | **18:00** |

**Recommended Schedule:**
- **Day 1 (4 hours):** Phase 1 + Phase 2 (Preparation + Central DB)
- **Day 2 (8 hours):** Phase 3 (Customer DBs - full day task)
- **Day 3 (4 hours):** Phase 4 + Phase 5 (Validation + Setup)

---

## Risk Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|---------|------------|
| Data loss during migration | Low | Critical | Complete backups, validation after each phase |
| Schema incompatibility | Low | High | Tested transformations, validation queries |
| Performance degradation | Medium | Medium | Indexes created, statistics updated |
| Duplicate records | Medium | Low | Natural key indexes, ON CONFLICT handling |
| Missing customers | Low | High | Validate customer_id FK before backlinks |
| Application breakage | Medium | High | Parallel run, config rollback capability |

---

**End of Migration Plan**

**Appendices:**
- A: Full validation script
- B: Python migration runner
- C: Troubleshooting guide
- D: Post-migration checklist

See separate files for each appendix.
