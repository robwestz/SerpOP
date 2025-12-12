-- =============================================================================
-- Migrate Customers Table
-- =============================================================================
-- Source: Every_Client linkops_history.db customers table
-- Target: Unified database customers table
-- Expected rows: 210

-- Attach source database
ATTACH 'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops_history.db'
AS sqlite_db (TYPE SQLITE);

-- Preview source data
SELECT 'Source customers preview:' as info;
SELECT * FROM sqlite_db.customers LIMIT 5;

SELECT 'Total source customers:' as info;
SELECT COUNT(*) as count FROM sqlite_db.customers;

-- Check for duplicates after normalization
SELECT 'Checking for potential duplicates after www removal:' as info;
SELECT
    LOWER(TRIM(REPLACE(canonical_root, 'www.', ''))) as normalized_domain,
    COUNT(*) as count
FROM sqlite_db.customers
GROUP BY normalized_domain
HAVING count > 1;

-- Insert customers with normalization and data quality scoring
INSERT INTO customers (
    id,
    canonical_root,
    brand,
    created_at,
    is_active,
    data_quality_score
)
SELECT
    id,
    LOWER(TRIM(REPLACE(canonical_root, 'www.', ''))) as canonical_root,
    brand,
    created_at::TIMESTAMP,
    true as is_active,
    -- Calculate quality score based on completeness
    (
        CASE WHEN canonical_root IS NOT NULL AND LENGTH(canonical_root) > 0 THEN 0.4 ELSE 0 END +
        CASE WHEN brand IS NOT NULL AND LENGTH(brand) > 0 THEN 0.3 ELSE 0 END +
        CASE WHEN created_at IS NOT NULL THEN 0.3 ELSE 0 END
    ) as data_quality_score
FROM sqlite_db.customers
ON CONFLICT (canonical_root) DO UPDATE SET
    -- If duplicate after normalization, keep existing and update brand if NULL
    brand = CASE WHEN customers.brand IS NULL THEN excluded.brand ELSE customers.brand END;

-- Log successful migration
INSERT INTO migration_log (
    source_table,
    issue_type,
    issue_description,
    severity,
    resolved
)
VALUES (
    'sqlite_db.customers',
    'info',
    'Successfully migrated ' || (SELECT COUNT(*) FROM customers) || ' customer records',
    'info',
    true
);

-- Validation checks
SELECT 'Post-migration validation:' as info;

-- Check row count
SELECT
    'Row count check' as validation,
    CASE
        WHEN (SELECT COUNT(*) FROM customers) >= 210
        THEN 'PASS: ' || CAST((SELECT COUNT(*) FROM customers) AS VARCHAR) || ' customers'
        ELSE 'FAIL: Expected 210, got ' || CAST((SELECT COUNT(*) FROM customers) AS VARCHAR)
    END as result;

-- Check for www. prefix (should be 0)
SELECT
    'WWW prefix check' as validation,
    CASE
        WHEN COUNT(*) = 0
        THEN 'PASS: No www. prefixes found'
        ELSE 'FAIL: ' || CAST(COUNT(*) AS VARCHAR) || ' domains with www.'
    END as result
FROM customers
WHERE canonical_root LIKE 'www.%';

-- Check for protocol in domains (should be 0)
SELECT
    'Protocol check' as validation,
    CASE
        WHEN COUNT(*) = 0
        THEN 'PASS: No protocols in domains'
        ELSE 'FAIL: ' || CAST(COUNT(*) AS VARCHAR) || ' domains with http/https'
    END as result
FROM customers
WHERE canonical_root LIKE 'http://%' OR canonical_root LIKE 'https://%';

-- Check data quality scores
SELECT
    'Quality score check' as validation,
    'Average quality: ' || CAST(ROUND(AVG(data_quality_score), 3) AS VARCHAR) ||
    ', Min: ' || CAST(ROUND(MIN(data_quality_score), 3) AS VARCHAR) ||
    ', Max: ' || CAST(ROUND(MAX(data_quality_score), 3) AS VARCHAR) as result
FROM customers;

-- Sample migrated data
SELECT 'Sample migrated customers:' as info;
SELECT
    id,
    canonical_root,
    brand,
    created_at,
    data_quality_score
FROM customers
ORDER BY id
LIMIT 10;

-- Detach source
DETACH sqlite_db;

SELECT 'Customer migration complete!' as status;
