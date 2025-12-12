-- =============================================================================
-- Migration Validation Script
-- =============================================================================
-- Run this after complete migration to verify data integrity
-- Checks: row counts, data quality, constraints, relationships

SELECT '============================================' as separator;
SELECT 'MIGRATION VALIDATION REPORT' as title;
SELECT 'Generated: ' || CAST(CURRENT_TIMESTAMP AS VARCHAR) as timestamp;
SELECT '============================================' as separator;

-- =============================================================================
-- SECTION 1: ROW COUNT VALIDATION
-- =============================================================================

SELECT '' as blank;
SELECT '1. ROW COUNT VALIDATION' as section;
SELECT '-------------------------------------------' as separator;

CREATE TEMPORARY TABLE row_count_validation AS
SELECT
    'customers' as table_name,
    210 as expected_min,
    (SELECT COUNT(*) FROM customers) as actual_count,
    CASE
        WHEN (SELECT COUNT(*) FROM customers) >= 210 THEN 'PASS'
        ELSE 'FAIL'
    END as status,
    'Should have 210 customers from source' as notes
UNION ALL
SELECT
    'backlinks (central)',
    4736,
    (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_every_client'),
    CASE
        WHEN (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_every_client') >= 4700 THEN 'PASS'
        ELSE 'FAIL'
    END,
    'Should have ~4,736 backlinks from central DB'
UNION ALL
SELECT
    'backlinks (customer DBs)',
    100,
    (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_customer_db'),
    CASE
        WHEN (SELECT COUNT(*) FROM backlinks WHERE source = 'legacy_customer_db') >= 100 THEN 'PASS'
        ELSE 'INFO'
    END,
    'Should have backlinks from 214 customer DBs'
UNION ALL
SELECT
    'backlinks (total)',
    4800,
    (SELECT COUNT(*) FROM backlinks),
    CASE
        WHEN (SELECT COUNT(*) FROM backlinks) >= 4800 THEN 'PASS'
        ELSE 'INFO'
    END,
    'Total backlinks from all sources'
UNION ALL
SELECT
    'priority_pages',
    100,
    (SELECT COUNT(*) FROM priority_pages),
    CASE
        WHEN (SELECT COUNT(*) FROM priority_pages) >= 100 THEN 'PASS'
        ELSE 'INFO'
    END,
    'Should have priority pages from customer DBs';

SELECT * FROM row_count_validation ORDER BY table_name;

-- =============================================================================
-- SECTION 2: DATA INTEGRITY VALIDATION
-- =============================================================================

SELECT '' as blank;
SELECT '2. DATA INTEGRITY VALIDATION' as section;
SELECT '-------------------------------------------' as separator;

CREATE TEMPORARY TABLE integrity_validation AS
SELECT
    'Invalid URLs (missing protocol)' as check_name,
    COUNT(*) as issue_count,
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END as status,
    'All URLs must start with http:// or https://' as description
FROM backlinks
WHERE (source_url NOT LIKE 'http://%' AND source_url NOT LIKE 'https://%')
   OR (target_url NOT LIKE 'http://%' AND target_url NOT LIKE 'https://%')
UNION ALL
SELECT
    'Orphaned backlinks (invalid customer_id)',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'All backlinks must reference existing customer'
FROM backlinks b
LEFT JOIN customers c ON b.customer_id = c.id
WHERE c.id IS NULL
UNION ALL
SELECT
    'Invalid date ranges (first_seen > last_seen)',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'first_seen must be <= last_seen'
FROM backlinks
WHERE first_seen IS NOT NULL AND last_seen IS NOT NULL AND first_seen > last_seen
UNION ALL
SELECT
    'Domains with www. prefix',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'All domains should be normalized (no www.)'
FROM backlinks
WHERE source_domain LIKE 'www.%' OR target_domain LIKE 'www.%'
UNION ALL
SELECT
    'Domains with protocol',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'Domains should not contain http:// or https://'
FROM backlinks
WHERE source_domain LIKE 'http%' OR target_domain LIKE 'http%'
UNION ALL
SELECT
    'Customers with www. prefix',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'Customer domains should not have www. prefix'
FROM customers
WHERE canonical_root LIKE 'www.%'
UNION ALL
SELECT
    'Customers with protocol',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'Customer domains should not contain protocol'
FROM customers
WHERE canonical_root LIKE 'http%'
UNION ALL
SELECT
    'Duplicate customers (canonical_root)',
    COUNT(*) - COUNT(DISTINCT canonical_root),
    CASE WHEN COUNT(*) = COUNT(DISTINCT canonical_root) THEN 'PASS' ELSE 'FAIL' END,
    'Each customer should have unique canonical_root'
FROM customers
UNION ALL
SELECT
    'Priority pages without customer',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'All priority pages must reference existing customer'
FROM priority_pages pp
LEFT JOIN customers c ON pp.customer_id = c.id
WHERE c.id IS NULL
UNION ALL
SELECT
    'Priority pages with invalid URLs',
    COUNT(*),
    CASE WHEN COUNT(*) = 0 THEN 'PASS' ELSE 'FAIL' END,
    'All priority page URLs must have protocol'
FROM priority_pages
WHERE url NOT LIKE 'http://%' AND url NOT LIKE 'https://%';

SELECT * FROM integrity_validation ORDER BY status, check_name;

-- =============================================================================
-- SECTION 3: DATA QUALITY METRICS
-- =============================================================================

SELECT '' as blank;
SELECT '3. DATA QUALITY METRICS' as section;
SELECT '-------------------------------------------' as separator;

-- Customer quality
SELECT
    'Customers - Average Quality Score' as metric,
    CAST(ROUND(AVG(data_quality_score), 3) AS VARCHAR) as value,
    'Should be >= 0.8' as target
FROM customers
UNION ALL
SELECT
    'Customers - Low Quality Count (< 0.8)',
    CAST(COUNT(*) AS VARCHAR),
    'Should be 0'
FROM customers
WHERE data_quality_score < 0.8;

-- Backlink quality
SELECT
    'Backlinks - Average Quality Score' as metric,
    CAST(ROUND(AVG(data_quality_score), 3) AS VARCHAR) as value,
    'Should be >= 0.7' as target
FROM backlinks
UNION ALL
SELECT
    'Backlinks - Quality Distribution' as metric,
    '' as value,
    '' as target;

SELECT
    '  ' || CASE
        WHEN data_quality_score >= 0.9 THEN 'Excellent (>= 0.9)'
        WHEN data_quality_score >= 0.8 THEN 'Good (0.8-0.9)'
        WHEN data_quality_score >= 0.6 THEN 'Fair (0.6-0.8)'
        ELSE 'Poor (< 0.6)'
    END as metric,
    CAST(COUNT(*) AS VARCHAR) || ' records (' ||
    CAST(ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM backlinks), 1) AS VARCHAR) || '%)' as value,
    '' as target
FROM backlinks
GROUP BY
    CASE
        WHEN data_quality_score >= 0.9 THEN 1
        WHEN data_quality_score >= 0.8 THEN 2
        WHEN data_quality_score >= 0.6 THEN 3
        ELSE 4
    END,
    CASE
        WHEN data_quality_score >= 0.9 THEN 'Excellent (>= 0.9)'
        WHEN data_quality_score >= 0.8 THEN 'Good (0.8-0.9)'
        WHEN data_quality_score >= 0.6 THEN 'Fair (0.6-0.8)'
        ELSE 'Poor (< 0.6)'
    END
ORDER BY
    CASE
        WHEN data_quality_score >= 0.9 THEN 1
        WHEN data_quality_score >= 0.8 THEN 2
        WHEN data_quality_score >= 0.6 THEN 3
        ELSE 4
    END;

-- =============================================================================
-- SECTION 4: MIGRATION LOG SUMMARY
-- =============================================================================

SELECT '' as blank;
SELECT '4. MIGRATION LOG SUMMARY' as section;
SELECT '-------------------------------------------' as separator;

SELECT
    severity,
    COUNT(*) as count,
    COUNT(CASE WHEN resolved = false THEN 1 END) as unresolved
FROM migration_log
GROUP BY severity
ORDER BY
    CASE severity
        WHEN 'critical' THEN 1
        WHEN 'warning' THEN 2
        WHEN 'info' THEN 3
        ELSE 4
    END;

-- Show unresolved critical issues
SELECT '' as blank;
SELECT 'Unresolved Critical Issues:' as info;
SELECT
    source_table,
    source_id,
    issue_type,
    issue_description,
    timestamp
FROM migration_log
WHERE severity = 'critical' AND resolved = false
ORDER BY timestamp DESC
LIMIT 20;

-- =============================================================================
-- SECTION 5: BUSINESS METRICS
-- =============================================================================

SELECT '' as blank;
SELECT '5. BUSINESS METRICS' as section;
SELECT '-------------------------------------------' as separator;

SELECT
    'Total Customers' as metric,
    CAST(COUNT(*) AS VARCHAR) as value
FROM customers
UNION ALL
SELECT
    'Active Customers',
    CAST(COUNT(*) AS VARCHAR)
FROM customers
WHERE is_active = true
UNION ALL
SELECT
    'Total Backlinks',
    CAST(COUNT(*) AS VARCHAR)
FROM backlinks
UNION ALL
SELECT
    'Active Backlinks',
    CAST(COUNT(*) AS VARCHAR)
FROM backlinks
WHERE is_active = true
UNION ALL
SELECT
    'Total Referring Domains',
    CAST(COUNT(DISTINCT source_domain) AS VARCHAR)
FROM backlinks
WHERE is_active = true
UNION ALL
SELECT
    'Total Priority Pages',
    CAST(COUNT(*) AS VARCHAR)
FROM priority_pages
UNION ALL
SELECT
    'Average Backlinks per Customer',
    CAST(ROUND(AVG(backlink_count), 1) AS VARCHAR)
FROM (
    SELECT customer_id, COUNT(*) as backlink_count
    FROM backlinks
    WHERE is_active = true
    GROUP BY customer_id
)
UNION ALL
SELECT
    'Average Referring Domains per Customer',
    CAST(ROUND(AVG(domain_count), 1) AS VARCHAR)
FROM (
    SELECT customer_id, COUNT(DISTINCT source_domain) as domain_count
    FROM backlinks
    WHERE is_active = true
    GROUP BY customer_id
);

-- =============================================================================
-- SECTION 6: SAMPLE DATA VERIFICATION
-- =============================================================================

SELECT '' as blank;
SELECT '6. SAMPLE DATA VERIFICATION' as section;
SELECT '-------------------------------------------' as separator;

SELECT 'Top 5 customers by backlink count:' as info;
SELECT
    c.id,
    c.canonical_root,
    c.brand,
    COUNT(b.id) as backlink_count,
    COUNT(DISTINCT b.source_domain) as referring_domains
FROM customers c
LEFT JOIN backlinks b ON c.id = b.customer_id AND b.is_active = true
GROUP BY c.id, c.canonical_root, c.brand
ORDER BY backlink_count DESC
LIMIT 5;

SELECT '' as blank;
SELECT 'Sample backlinks from each source:' as info;
SELECT
    source,
    COUNT(*) as total,
    MIN(created_at) as earliest,
    MAX(created_at) as latest
FROM backlinks
GROUP BY source;

-- =============================================================================
-- SECTION 7: FINAL SUMMARY
-- =============================================================================

SELECT '' as blank;
SELECT '============================================' as separator;
SELECT 'OVERALL VALIDATION SUMMARY' as section;
SELECT '============================================' as separator;

CREATE TEMPORARY TABLE final_summary AS
SELECT
    (SELECT COUNT(*) FROM row_count_validation WHERE status = 'PASS') as row_count_checks_passed,
    (SELECT COUNT(*) FROM row_count_validation WHERE status = 'FAIL') as row_count_checks_failed,
    (SELECT COUNT(*) FROM integrity_validation WHERE status = 'PASS') as integrity_checks_passed,
    (SELECT COUNT(*) FROM integrity_validation WHERE status = 'FAIL') as integrity_checks_failed,
    (SELECT COUNT(*) FROM migration_log WHERE severity = 'critical' AND resolved = false) as critical_errors,
    (SELECT COUNT(*) FROM migration_log WHERE severity = 'warning' AND resolved = false) as warnings;

SELECT
    'Total Validation Checks' as metric,
    CAST((SELECT COUNT(*) FROM row_count_validation) + (SELECT COUNT(*) FROM integrity_validation) AS VARCHAR) as value
FROM final_summary
UNION ALL
SELECT
    'Checks Passed',
    CAST(row_count_checks_passed + integrity_checks_passed AS VARCHAR)
FROM final_summary
UNION ALL
SELECT
    'Checks Failed',
    CAST(row_count_checks_failed + integrity_checks_failed AS VARCHAR)
FROM final_summary
UNION ALL
SELECT
    'Unresolved Critical Errors',
    CAST(critical_errors AS VARCHAR)
FROM final_summary
UNION ALL
SELECT
    'Unresolved Warnings',
    CAST(warnings AS VARCHAR)
FROM final_summary;

SELECT '' as blank;
SELECT
    CASE
        WHEN (SELECT row_count_checks_failed + integrity_checks_failed + critical_errors FROM final_summary) = 0
        THEN '✓ MIGRATION VALIDATION PASSED - All checks successful!'
        WHEN (SELECT critical_errors FROM final_summary) > 0
        THEN '✗ MIGRATION VALIDATION FAILED - Critical errors found!'
        ELSE '⚠ MIGRATION VALIDATION WARNING - Some non-critical issues found'
    END as final_status;

SELECT '============================================' as separator;

-- Clean up temp tables
DROP TABLE row_count_validation;
DROP TABLE integrity_validation;
DROP TABLE final_summary;
