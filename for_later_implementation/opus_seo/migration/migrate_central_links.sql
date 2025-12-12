-- =============================================================================
-- Migrate Central Links History
-- =============================================================================
-- Source: Every_Client linkops_history.db links_history table
-- Target: Unified database backlinks table
-- Expected rows: ~4,736

-- Attach source database
ATTACH 'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops_history.db'
AS sqlite_db (TYPE SQLITE);

-- Generate batch ID
SET VARIABLE batch_id = 'BATCH_CENTRAL_' || CAST(CURRENT_DATE() AS VARCHAR);

-- Preview source data
SELECT 'Source links_history preview:' as info;
SELECT * FROM sqlite_db.links_history LIMIT 3;

SELECT 'Total source links:' as info;
SELECT COUNT(*) as count FROM sqlite_db.links_history;

-- Check for data quality issues in source
SELECT 'Source data quality issues:' as info;

-- Invalid URLs (missing protocol)
SELECT
    'Invalid URLs (missing protocol)' as issue_type,
    COUNT(*) as count
FROM sqlite_db.links_history
WHERE (pub_page_url NOT LIKE 'http://%' AND pub_page_url NOT LIKE 'https://%')
   OR (target_url NOT LIKE 'http://%' AND target_url NOT LIKE 'https://%');

-- Domain mismatches
SELECT
    'Domain extraction mismatches' as issue_type,
    COUNT(*) as count
FROM sqlite_db.links_history
WHERE pub_domain LIKE 'http%' OR pub_domain LIKE '%//%';

-- Migrate links_history to backlinks with full transformations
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

    -- Fix source URL (add protocol if missing)
    CASE
        WHEN lh.pub_page_url LIKE 'http://%' OR lh.pub_page_url LIKE 'https://%'
        THEN lh.pub_page_url
        ELSE 'https://' || lh.pub_page_url
    END as source_url,

    -- Normalize source domain (remove protocol, www, trailing slashes)
    LOWER(TRIM(
        REGEXP_REPLACE(
            REGEXP_REPLACE(
                REGEXP_REPLACE(
                    COALESCE(lh.pub_domain, ''),
                    '^https?://(www\.)?', ''
                ),
                '/$', ''
            ),
            '/.*$', ''
        )
    )) as source_domain,

    -- Fix target URL (add protocol if missing)
    CASE
        WHEN lh.target_url LIKE 'http://%' OR lh.target_url LIKE 'https://%'
        THEN lh.target_url
        ELSE 'https://' || lh.target_url
    END as target_url,

    -- Normalize target domain
    LOWER(TRIM(
        REGEXP_REPLACE(
            REGEXP_REPLACE(
                REGEXP_REPLACE(
                    COALESCE(lh.target_domain, ''),
                    '^https?://(www\.)?', ''
                ),
                '/$', ''
            ),
            '/.*$', ''
        )
    )) as target_domain,

    -- Clean anchor text (remove notes in parentheses at end)
    REGEXP_REPLACE(COALESCE(lh.anchor_text, ''), '\s*\([^)]+\)\s*$', '') as anchor_text,

    -- Keep anchor_type as-is (mostly NULL, for future use)
    lh.anchor_type,

    -- Keep link_type (e.g., "Artikel")
    lh.link_type,

    -- Keep language (e.g., "SE")
    lh.language,

    -- Parse published_at from TEXT to DATE
    TRY_CAST(lh.published_at AS DATE) as published_at,

    -- Use published_at as first_seen (best approximation)
    TRY_CAST(lh.published_at AS DATE) as first_seen,

    -- Use created_at as last_seen (when we last saw it = when we imported it)
    CAST(lh.created_at AS DATE) as last_seen,

    -- Mark source as legacy import
    'legacy_every_client' as source,

    -- Batch tracking
    getvariable('batch_id') as import_batch_id,
    CURRENT_TIMESTAMP as import_timestamp,

    -- Default to active
    true as is_active,

    -- Calculate data quality score (0.0-1.0)
    (
        -- URL completeness (50%)
        CASE WHEN lh.pub_page_url IS NOT NULL AND LENGTH(lh.pub_page_url) > 0 THEN 0.25 ELSE 0 END +
        CASE WHEN lh.target_url IS NOT NULL AND LENGTH(lh.target_url) > 0 THEN 0.25 ELSE 0 END +
        -- Anchor text (20%)
        CASE WHEN lh.anchor_text IS NOT NULL AND LENGTH(lh.anchor_text) > 0 THEN 0.20 ELSE 0 END +
        -- Published date (15%)
        CASE WHEN lh.published_at IS NOT NULL THEN 0.15 ELSE 0 END +
        -- Link type (15%)
        CASE WHEN lh.link_type IS NOT NULL THEN 0.15 ELSE 0 END
    ) as data_quality_score,

    -- Extract notes from anchor text (text in parentheses at end)
    CASE
        WHEN lh.anchor_text LIKE '%(%' AND lh.anchor_text LIKE '%)'
        THEN REGEXP_EXTRACT(lh.anchor_text, '\(([^)]+)\)$', 1)
        ELSE NULL
    END as notes,

    -- Convert created_at
    lh.created_at::TIMESTAMP as created_at

FROM sqlite_db.links_history lh
WHERE lh.customer_id IN (SELECT id FROM customers)  -- Only migrate if customer exists
ON CONFLICT (customer_id, source_url, target_url, COALESCE(anchor_text, ''), COALESCE(first_seen::VARCHAR, ''))
    DO NOTHING;  -- Skip duplicates

-- Log migration
INSERT INTO migration_log (
    source_table,
    issue_type,
    issue_description,
    severity,
    resolved
)
SELECT
    'sqlite_db.links_history',
    'info',
    'Successfully migrated ' || CAST(COUNT(*) AS VARCHAR) || ' backlink records from central database',
    'info',
    true
FROM backlinks
WHERE source = 'legacy_every_client';

-- Log skipped orphaned records (if any)
INSERT INTO migration_log (
    source_table,
    source_id,
    issue_type,
    issue_description,
    severity,
    resolved
)
SELECT
    'sqlite_db.links_history',
    CAST(lh.id AS VARCHAR),
    'orphaned_record',
    'Customer ID ' || CAST(lh.customer_id AS VARCHAR) || ' not found in customers table - record skipped',
    'warning',
    true
FROM sqlite_db.links_history lh
LEFT JOIN customers c ON lh.customer_id = c.id
WHERE c.id IS NULL;

-- Validation checks
SELECT 'Post-migration validation:' as info;

-- Row count check
SELECT
    'Row count check' as validation,
    'Migrated: ' || CAST(COUNT(*) AS VARCHAR) || ' records' as result
FROM backlinks
WHERE source = 'legacy_every_client';

-- Data quality distribution
SELECT
    'Data quality distribution' as validation,
    CASE
        WHEN data_quality_score >= 0.9 THEN 'Excellent (>= 0.9)'
        WHEN data_quality_score >= 0.8 THEN 'Good (0.8-0.9)'
        WHEN data_quality_score >= 0.6 THEN 'Fair (0.6-0.8)'
        ELSE 'Poor (< 0.6)'
    END as quality_tier,
    COUNT(*) as count,
    CAST(ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_every_client'), 1) AS VARCHAR) || '%' as percentage
FROM backlinks
WHERE source = 'legacy_every_client'
GROUP BY quality_tier
ORDER BY
    CASE quality_tier
        WHEN 'Excellent (>= 0.9)' THEN 1
        WHEN 'Good (0.8-0.9)' THEN 2
        WHEN 'Fair (0.6-0.8)' THEN 3
        ELSE 4
    END;

-- Check for invalid URLs (should be 0 after fixes)
SELECT
    'Invalid URLs check' as validation,
    CASE
        WHEN COUNT(*) = 0
        THEN 'PASS: All URLs have valid protocol'
        ELSE 'FAIL: ' || CAST(COUNT(*) AS VARCHAR) || ' URLs without protocol'
    END as result
FROM backlinks
WHERE source = 'legacy_every_client'
  AND (
      (source_url NOT LIKE 'http://%' AND source_url NOT LIKE 'https://%')
      OR
      (target_url NOT LIKE 'http://%' AND target_url NOT LIKE 'https://%')
  );

-- Check for orphaned records (should be 0)
SELECT
    'Foreign key check' as validation,
    CASE
        WHEN COUNT(*) = 0
        THEN 'PASS: All backlinks have valid customer_id'
        ELSE 'FAIL: ' || CAST(COUNT(*) AS VARCHAR) || ' orphaned records'
    END as result
FROM backlinks b
LEFT JOIN customers c ON b.customer_id = c.id
WHERE b.source = 'legacy_every_client' AND c.id IS NULL;

-- Check domain normalization (should be 0 with www.)
SELECT
    'Domain normalization check' as validation,
    CASE
        WHEN COUNT(*) = 0
        THEN 'PASS: All domains normalized (no www.)'
        ELSE 'FAIL: ' || CAST(COUNT(*) AS VARCHAR) || ' domains with www. prefix'
    END as result
FROM backlinks
WHERE source = 'legacy_every_client'
  AND (source_domain LIKE 'www.%' OR target_domain LIKE 'www.%');

-- Check for extracted notes
SELECT
    'Anchor text notes extraction' as validation,
    CAST(COUNT(CASE WHEN notes IS NOT NULL THEN 1 END) AS VARCHAR) || ' records with notes extracted' as result
FROM backlinks
WHERE source = 'legacy_every_client';

-- Sample migrated data
SELECT 'Sample migrated backlinks:' as info;
SELECT
    id,
    customer_id,
    source_url,
    source_domain,
    target_url,
    anchor_text,
    link_type,
    language,
    data_quality_score,
    notes
FROM backlinks
WHERE source = 'legacy_every_client'
ORDER BY id
LIMIT 5;

-- Detach source
DETACH sqlite_db;

SELECT 'Central links migration complete!' as status;
SELECT 'Batch ID: ' || getvariable('batch_id') as info;
