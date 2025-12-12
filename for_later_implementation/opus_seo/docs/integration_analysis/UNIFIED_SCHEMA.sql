-- =============================================================================
-- UNIFIED SCHEMA for SEO Analytics Platform
-- =============================================================================
-- Version: 1.0
-- Target: DuckDB
-- Author: Agent 4 (Integration Designer)
-- Date: 2025-11-07
--
-- DESIGN DECISIONS:
-- 1. Database: DuckDB (better for analytics, can read SQLite via ATTACH)
-- 2. customer_id: INTEGER (better performance, proper FKs, use mapping table)
-- 3. Naming: source_url, source_domain, target_url, target_domain (descriptive)
-- 4. Future fields: Kept but documented as "for future use"
-- 5. Audit columns: Added data_quality_score, import tracking
-- =============================================================================

-- Enable DuckDB extensions if needed
-- INSTALL httpfs;
-- LOAD httpfs;

-- =============================================================================
-- SEQUENCES
-- =============================================================================

CREATE SEQUENCE IF NOT EXISTS customers_seq START 1;
CREATE SEQUENCE IF NOT EXISTS backlinks_seq START 1;
CREATE SEQUENCE IF NOT EXISTS priority_pages_seq START 1;
CREATE SEQUENCE IF NOT EXISTS referring_domains_seq START 1;
CREATE SEQUENCE IF NOT EXISTS gsc_performance_seq START 1;
CREATE SEQUENCE IF NOT EXISTS pagespeed_seq START 1;

-- =============================================================================
-- CORE TABLE 1: CUSTOMERS
-- =============================================================================
-- Maps customer_id (INTEGER) to canonical_root (VARCHAR domain)
-- This resolves the INTEGER vs VARCHAR conflict

CREATE TABLE IF NOT EXISTS customers (
    -- Primary Key
    id INTEGER PRIMARY KEY DEFAULT nextval('customers_seq'),

    -- Core Fields
    canonical_root VARCHAR(255) NOT NULL UNIQUE,  -- Domain without protocol (e.g., "example.com")
    brand VARCHAR(255),                            -- Brand/company name

    -- Categorization (NEW - for segmentation)
    industry VARCHAR(100),                         -- e.g., "e-commerce", "saas", "healthcare"
    tier VARCHAR(20) CHECK(tier IN ('premium', 'standard', 'trial', 'enterprise')),

    -- Contact Info (NEW - for future use)
    contact_email VARCHAR(255),
    contact_name VARCHAR(255),

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Audit Fields
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Data Quality
    data_quality_score DOUBLE DEFAULT 1.0,         -- 0.0-1.0

    -- Constraints
    CHECK (canonical_root NOT LIKE 'http://%' AND canonical_root NOT LIKE 'https://%'),
    CHECK (canonical_root = LOWER(canonical_root)),
    CHECK (canonical_root NOT LIKE 'www.%'),
    CHECK (data_quality_score BETWEEN 0.0 AND 1.0)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_customers_canonical ON customers(canonical_root);
CREATE INDEX IF NOT EXISTS idx_customers_active ON customers(is_active);
CREATE INDEX IF NOT EXISTS idx_customers_tier ON customers(tier);

-- Comments
COMMENT ON TABLE customers IS 'Master customer/client table. Maps INTEGER customer_id to domain (canonical_root).';
COMMENT ON COLUMN customers.canonical_root IS 'Normalized domain without protocol or www (e.g., "example.com")';
COMMENT ON COLUMN customers.data_quality_score IS 'Automated quality score based on completeness and validity (0.0-1.0)';

-- =============================================================================
-- CORE TABLE 2: BACKLINKS (UNIFIED)
-- =============================================================================
-- Combines best features from both projects:
-- - Every_Client: link_type, language, published_at, anchor_type
-- - seo-analyst-app: rel, first_seen, last_seen, source, domain_rating

CREATE TABLE IF NOT EXISTS backlinks (
    -- Primary Key
    id INTEGER PRIMARY KEY DEFAULT nextval('backlinks_seq'),

    -- Foreign Key
    customer_id INTEGER NOT NULL,

    -- URLs (STANDARDIZED NAMING - formerly pub_page_url/src_url)
    source_url VARCHAR(2048) NOT NULL,             -- Where the link appears
    source_domain VARCHAR(255) NOT NULL,            -- Extracted domain from source_url
    target_url VARCHAR(2048) NOT NULL,             -- Where the link points to
    target_domain VARCHAR(255) NOT NULL,            -- Extracted domain from target_url

    -- Link Properties
    anchor_text TEXT,                               -- Link anchor text
    anchor_type VARCHAR(50),                        -- 'exact', 'partial', 'branded', 'generic', 'url', 'semantic', 'entity'
    rel_attribute VARCHAR(50),                      -- 'dofollow', 'nofollow', 'ugc', 'sponsored'
    link_type VARCHAR(50),                          -- 'text', 'image', 'redirect', 'Artikel' (from Every_Client)

    -- Context (FUTURE USE - mostly NULL currently)
    language VARCHAR(10),                           -- ISO language code (e.g., 'SE', 'en', 'de')
    context_excerpt TEXT,                           -- Text surrounding the link (FUTURE)
    topic_tags TEXT,                                -- Comma-separated or JSON tags (FUTURE)

    -- SEO Metrics
    domain_rating INTEGER,                          -- Ahrefs Domain Rating (0-100)
    domain_authority INTEGER,                       -- Moz Domain Authority (0-100)
    spam_score INTEGER,                             -- Spam score (0-100)

    -- Temporal Tracking
    published_at DATE,                              -- When content was published (from Every_Client)
    first_seen DATE,                                -- First time link was observed (from seo-analyst-app)
    last_seen DATE,                                 -- Last time link was observed

    -- Data Provenance
    source VARCHAR(50) NOT NULL,                    -- 'ahrefs', 'semrush', 'majestic', 'manual', 'legacy_import'
    import_batch_id VARCHAR(100),                   -- Batch identifier for import tracking
    import_timestamp TIMESTAMP,                     -- When data was imported

    -- Audit Fields
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Quality & Status
    data_quality_score DOUBLE DEFAULT 1.0,          -- Automated quality score (0.0-1.0)
    is_active BOOLEAN DEFAULT true,                 -- Is this link still active?
    is_verified BOOLEAN DEFAULT false,              -- Has this link been manually verified?

    -- Raw Data (for troubleshooting and re-processing)
    raw_json JSON,                                  -- Original API response or import data
    notes TEXT,                                     -- Internal notes

    -- Constraints
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CHECK (source_url LIKE 'http://%' OR source_url LIKE 'https://%'),
    CHECK (target_url LIKE 'http://%' OR target_url LIKE 'https://%'),
    CHECK (first_seen IS NULL OR last_seen IS NULL OR first_seen <= last_seen),
    CHECK (data_quality_score BETWEEN 0.0 AND 1.0),
    CHECK (domain_rating IS NULL OR (domain_rating BETWEEN 0 AND 100)),
    CHECK (domain_authority IS NULL OR (domain_authority BETWEEN 0 AND 100)),
    CHECK (spam_score IS NULL OR (spam_score BETWEEN 0 AND 100))
);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_backlinks_customer ON backlinks(customer_id);
CREATE INDEX IF NOT EXISTS idx_backlinks_source_domain ON backlinks(source_domain);
CREATE INDEX IF NOT EXISTS idx_backlinks_target_domain ON backlinks(target_domain);
CREATE INDEX IF NOT EXISTS idx_backlinks_first_seen ON backlinks(first_seen);
CREATE INDEX IF NOT EXISTS idx_backlinks_last_seen ON backlinks(last_seen);
CREATE INDEX IF NOT EXISTS idx_backlinks_active ON backlinks(is_active);
CREATE INDEX IF NOT EXISTS idx_backlinks_source ON backlinks(source);
CREATE INDEX IF NOT EXISTS idx_backlinks_customer_target ON backlinks(customer_id, target_domain);
CREATE INDEX IF NOT EXISTS idx_backlinks_dates ON backlinks(first_seen, last_seen);

-- Natural Key Index (Prevents Duplicates)
-- Same link from same source to same target with same anchor on same date = duplicate
CREATE UNIQUE INDEX IF NOT EXISTS idx_backlinks_natural ON backlinks(
    customer_id,
    source_url,
    target_url,
    COALESCE(anchor_text, ''),
    COALESCE(first_seen::VARCHAR, '')
);

-- Comments
COMMENT ON TABLE backlinks IS 'Unified backlinks table combining Every_Client and seo-analyst-app schemas';
COMMENT ON COLUMN backlinks.source_url IS 'URL where the backlink appears (formerly pub_page_url/src_url)';
COMMENT ON COLUMN backlinks.target_url IS 'URL the backlink points to (formerly dst_url)';
COMMENT ON COLUMN backlinks.anchor_type IS 'Classification of anchor text type for SEO analysis';
COMMENT ON COLUMN backlinks.source IS 'Data source: ahrefs, semrush, majestic, manual, legacy_import';
COMMENT ON COLUMN backlinks.raw_json IS 'Original import data for reprocessing and troubleshooting';

-- =============================================================================
-- CORE TABLE 3: REFERRING_DOMAINS
-- =============================================================================
-- Domain-level aggregation of backlink data

CREATE TABLE IF NOT EXISTS referring_domains (
    -- Primary Key
    id INTEGER PRIMARY KEY DEFAULT nextval('referring_domains_seq'),

    -- Foreign Key
    customer_id INTEGER NOT NULL,

    -- Domain Info
    domain VARCHAR(255) NOT NULL,                   -- Referring domain

    -- Temporal Tracking
    first_seen DATE,                                -- First backlink from this domain
    last_seen DATE,                                 -- Most recent backlink

    -- Metrics
    domain_rating DOUBLE,                           -- Ahrefs DR
    domain_authority DOUBLE,                        -- Moz DA
    total_backlinks BIGINT,                         -- Total links from this domain
    unique_anchors INTEGER,                         -- Count of unique anchor texts

    -- Data Provenance
    source VARCHAR(50) NOT NULL,                    -- Data source

    -- Audit
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CHECK (first_seen IS NULL OR last_seen IS NULL OR first_seen <= last_seen)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_referring_domains_customer ON referring_domains(customer_id);
CREATE INDEX IF NOT EXISTS idx_referring_domains_domain ON referring_domains(domain);
CREATE UNIQUE INDEX IF NOT EXISTS idx_referring_domains_natural ON referring_domains(customer_id, domain);

COMMENT ON TABLE referring_domains IS 'Domain-level aggregation showing unique referring domains per customer';

-- =============================================================================
-- CORE TABLE 4: PRIORITY_PAGES
-- =============================================================================
-- High-priority pages for SEO focus (combines both schemas)

CREATE TABLE IF NOT EXISTS priority_pages (
    -- Primary Key
    id INTEGER PRIMARY KEY DEFAULT nextval('priority_pages_seq'),

    -- Foreign Key (NEW - wasn't in old schema)
    customer_id INTEGER NOT NULL,

    -- Page Info
    url VARCHAR(2048) NOT NULL,                     -- Page URL
    priority_score DOUBLE NOT NULL DEFAULT 0.0,     -- Priority score (higher = more important)

    -- Metadata (from Every_Client schema)
    intent VARCHAR(100),                            -- Search intent: informational, navigational, transactional
    keywords TEXT,                                  -- Target keywords (comma-separated or JSON)

    -- SEO Metrics (NEW)
    current_backlinks INTEGER DEFAULT 0,            -- Current backlink count
    target_backlinks INTEGER,                       -- Goal backlink count
    current_position DOUBLE,                        -- Current SERP position
    target_position DOUBLE,                         -- Goal SERP position

    -- Status
    is_active BOOLEAN DEFAULT true,

    -- Audit
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CHECK (url LIKE 'http://%' OR url LIKE 'https://%'),
    CHECK (priority_score >= 0.0),
    UNIQUE(customer_id, url)  -- Prevent duplicate pages per customer
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_priority_pages_customer ON priority_pages(customer_id);
CREATE INDEX IF NOT EXISTS idx_priority_pages_score ON priority_pages(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_priority_pages_active ON priority_pages(is_active);

COMMENT ON TABLE priority_pages IS 'High-priority pages for link building and SEO focus';
COMMENT ON COLUMN priority_pages.priority_score IS 'Higher scores indicate higher priority (no max limit)';

-- =============================================================================
-- EXTENDED TABLE 5: GSC_PERFORMANCE
-- =============================================================================
-- Google Search Console performance data

CREATE TABLE IF NOT EXISTS gsc_performance (
    -- Primary Key
    id INTEGER PRIMARY KEY DEFAULT nextval('gsc_performance_seq'),

    -- Dimensions
    day DATE NOT NULL,
    site VARCHAR(255) NOT NULL,                     -- GSC property (domain)
    url VARCHAR(2048) NOT NULL,                     -- Page URL
    query VARCHAR(500) NOT NULL,                    -- Search query

    -- Metrics
    clicks INTEGER,
    impressions INTEGER,
    ctr DOUBLE,                                     -- Click-through rate
    position DOUBLE,                                -- Average position

    -- Device/Country (NEW - useful for analysis)
    device VARCHAR(20),                             -- mobile, desktop, tablet
    country VARCHAR(10),                            -- Country code

    -- Audit
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CHECK (clicks >= 0),
    CHECK (impressions >= 0),
    CHECK (ctr BETWEEN 0.0 AND 1.0),
    CHECK (position >= 1.0)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gsc_url_day ON gsc_performance(url, day);
CREATE INDEX IF NOT EXISTS idx_gsc_site ON gsc_performance(site);
CREATE INDEX IF NOT EXISTS idx_gsc_query ON gsc_performance(query);
CREATE INDEX IF NOT EXISTS idx_gsc_day ON gsc_performance(day);

COMMENT ON TABLE gsc_performance IS 'Google Search Console performance metrics';

-- =============================================================================
-- EXTENDED TABLE 6: PAGESPEED
-- =============================================================================
-- Google PageSpeed Insights data (Core Web Vitals)

CREATE TABLE IF NOT EXISTS pagespeed (
    -- Primary Key
    id INTEGER PRIMARY KEY DEFAULT nextval('pagespeed_seq'),

    -- Page Info
    url VARCHAR(2048) NOT NULL,
    strategy VARCHAR(20) NOT NULL,                  -- 'mobile' or 'desktop'
    fetched_at TIMESTAMP NOT NULL,

    -- Core Web Vitals
    lcp_ms INTEGER,                                 -- Largest Contentful Paint (milliseconds)
    cls DOUBLE,                                     -- Cumulative Layout Shift (score)
    fid_ms INTEGER,                                 -- First Input Delay (milliseconds)
    inp_ms INTEGER,                                 -- Interaction to Next Paint (NEW metric)
    ttfb_ms INTEGER,                                -- Time to First Byte
    fcp_ms INTEGER,                                 -- First Contentful Paint

    -- Scores
    performance_score DOUBLE,                       -- Overall performance score (0-100)
    accessibility_score DOUBLE,                     -- Accessibility score (0-100)
    best_practices_score DOUBLE,                    -- Best practices score (0-100)
    seo_score DOUBLE,                               -- SEO score (0-100)

    -- Raw Data
    raw_json JSON,                                  -- Full API response

    -- Audit
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    -- Constraints
    CHECK (strategy IN ('mobile', 'desktop')),
    CHECK (performance_score IS NULL OR performance_score BETWEEN 0 AND 100),
    CHECK (accessibility_score IS NULL OR accessibility_score BETWEEN 0 AND 100),
    CHECK (best_practices_score IS NULL OR best_practices_score BETWEEN 0 AND 100),
    CHECK (seo_score IS NULL OR seo_score BETWEEN 0 AND 100)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_pagespeed_url ON pagespeed(url);
CREATE INDEX IF NOT EXISTS idx_pagespeed_url_strategy ON pagespeed(url, strategy);
CREATE INDEX IF NOT EXISTS idx_pagespeed_fetched ON pagespeed(fetched_at);

COMMENT ON TABLE pagespeed IS 'Google PageSpeed Insights data including Core Web Vitals';

-- =============================================================================
-- VIEWS FOR COMMON QUERIES
-- =============================================================================

-- View 1: Backlink Summary by Customer and Target
CREATE OR REPLACE VIEW v_backlink_summary AS
SELECT
    c.id as customer_id,
    c.canonical_root,
    c.brand,
    b.target_domain,
    COUNT(*) as total_backlinks,
    COUNT(DISTINCT b.source_domain) as referring_domains,
    COUNT(DISTINCT b.anchor_text) as unique_anchors,
    MIN(b.first_seen) as first_backlink_date,
    MAX(b.last_seen) as latest_backlink_date,
    AVG(b.domain_rating) as avg_domain_rating,
    AVG(b.data_quality_score) as avg_quality_score,
    COUNT(CASE WHEN b.is_active THEN 1 END) as active_backlinks
FROM backlinks b
JOIN customers c ON b.customer_id = c.id
WHERE b.is_active = true
GROUP BY c.id, c.canonical_root, c.brand, b.target_domain;

COMMENT ON VIEW v_backlink_summary IS 'Summary metrics per customer and target domain';

-- View 2: Priority Coverage Analysis
CREATE OR REPLACE VIEW v_priority_coverage AS
SELECT
    pp.customer_id,
    c.canonical_root,
    pp.url,
    pp.priority_score,
    pp.intent,
    COUNT(b.id) as current_backlinks,
    pp.target_backlinks,
    CASE
        WHEN pp.target_backlinks IS NOT NULL
        THEN (COUNT(b.id)::DOUBLE / pp.target_backlinks) * 100
        ELSE NULL
    END as coverage_percent,
    COUNT(DISTINCT b.source_domain) as referring_domains,
    AVG(b.domain_rating) as avg_domain_rating
FROM priority_pages pp
JOIN customers c ON pp.customer_id = c.id
LEFT JOIN backlinks b ON pp.url = b.target_url AND b.customer_id = pp.customer_id AND b.is_active = true
WHERE pp.is_active = true
GROUP BY pp.customer_id, c.canonical_root, pp.url, pp.priority_score, pp.intent, pp.target_backlinks;

COMMENT ON VIEW v_priority_coverage IS 'Shows backlink coverage for priority pages';

-- View 3: Top Referring Domains
CREATE OR REPLACE VIEW v_top_referring_domains AS
SELECT
    c.id as customer_id,
    c.canonical_root,
    b.source_domain,
    COUNT(*) as total_backlinks,
    COUNT(DISTINCT b.target_url) as unique_target_pages,
    MIN(b.first_seen) as first_link_date,
    MAX(b.last_seen) as last_link_date,
    AVG(b.domain_rating) as avg_domain_rating,
    COUNT(DISTINCT b.anchor_text) as unique_anchors
FROM backlinks b
JOIN customers c ON b.customer_id = c.id
WHERE b.is_active = true
GROUP BY c.id, c.canonical_root, b.source_domain
HAVING COUNT(*) >= 2  -- At least 2 backlinks
ORDER BY total_backlinks DESC;

COMMENT ON VIEW v_top_referring_domains IS 'Top referring domains by backlink count';

-- View 4: Anchor Text Distribution
CREATE OR REPLACE VIEW v_anchor_distribution AS
SELECT
    customer_id,
    target_domain,
    anchor_type,
    COUNT(*) as count,
    COUNT(*)::DOUBLE / SUM(COUNT(*)) OVER (PARTITION BY customer_id, target_domain) * 100 as percentage
FROM backlinks
WHERE is_active = true AND anchor_type IS NOT NULL
GROUP BY customer_id, target_domain, anchor_type;

COMMENT ON VIEW v_anchor_distribution IS 'Anchor text type distribution per customer and target';

-- View 5: Data Quality Overview
CREATE OR REPLACE VIEW v_data_quality_overview AS
SELECT
    'customers' as table_name,
    COUNT(*) as total_rows,
    AVG(data_quality_score) as avg_quality_score,
    COUNT(CASE WHEN data_quality_score < 0.8 THEN 1 END) as low_quality_rows,
    COUNT(CASE WHEN is_active THEN 1 END) as active_rows
FROM customers
UNION ALL
SELECT
    'backlinks' as table_name,
    COUNT(*) as total_rows,
    AVG(data_quality_score) as avg_quality_score,
    COUNT(CASE WHEN data_quality_score < 0.8 THEN 1 END) as low_quality_rows,
    COUNT(CASE WHEN is_active THEN 1 END) as active_rows
FROM backlinks;

COMMENT ON VIEW v_data_quality_overview IS 'Data quality metrics across tables';

-- View 6: Link Velocity (links over time)
CREATE OR REPLACE VIEW v_link_velocity AS
SELECT
    customer_id,
    target_domain,
    DATE_TRUNC('month', first_seen) as month,
    COUNT(*) as new_backlinks,
    COUNT(DISTINCT source_domain) as new_referring_domains
FROM backlinks
WHERE is_active = true AND first_seen IS NOT NULL
GROUP BY customer_id, target_domain, DATE_TRUNC('month', first_seen)
ORDER BY customer_id, target_domain, month;

COMMENT ON VIEW v_link_velocity IS 'New backlinks per month for velocity analysis';

-- =============================================================================
-- HELPER FUNCTIONS
-- =============================================================================

-- Function to extract domain from URL (can be used in transformations)
-- Note: DuckDB has built-in URL functions, but this shows the pattern
CREATE OR REPLACE FUNCTION extract_domain(url VARCHAR)
RETURNS VARCHAR
AS
$$
    SELECT LOWER(
        regexp_replace(
            regexp_replace(url, '^https?://(www\.)?', ''),
            '/.*$', ''
        )
    )
$$;

COMMENT ON FUNCTION extract_domain IS 'Extract normalized domain from URL (removes protocol and www)';

-- =============================================================================
-- INITIAL DATA VALIDATION
-- =============================================================================

-- Create a table to log migration issues
CREATE TABLE IF NOT EXISTS migration_log (
    id INTEGER PRIMARY KEY DEFAULT nextval('backlinks_seq'),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source_table VARCHAR(100),
    source_id VARCHAR(100),
    issue_type VARCHAR(50),
    issue_description TEXT,
    severity VARCHAR(20) CHECK(severity IN ('critical', 'warning', 'info')),
    resolved BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_migration_log_severity ON migration_log(severity, resolved);

COMMENT ON TABLE migration_log IS 'Log of data quality issues found during migration';

-- =============================================================================
-- GRANTS (for production)
-- =============================================================================

-- Example grants - adjust based on your user setup
-- GRANT SELECT ON ALL TABLES TO seo_analyst_readonly;
-- GRANT SELECT, INSERT, UPDATE ON ALL TABLES TO seo_analyst_app;
-- GRANT ALL ON ALL TABLES TO seo_analyst_admin;

-- =============================================================================
-- END OF SCHEMA
-- =============================================================================

-- Statistics to optimize query planning (run after data load)
-- ANALYZE customers;
-- ANALYZE backlinks;
-- ANALYZE priority_pages;
-- ANALYZE referring_domains;
-- ANALYZE gsc_performance;
-- ANALYZE pagespeed;
