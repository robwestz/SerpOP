-- sql
-- seo-analyst-app/data/schema.sql
-- SEO Analyst Database Schema
-- DuckDB SQL

-- Sequences
CREATE SEQUENCE IF NOT EXISTS backlinks_seq;
CREATE SEQUENCE IF NOT EXISTS priority_seq;
CREATE SEQUENCE IF NOT EXISTS gsc_seq;
CREATE SEQUENCE IF NOT EXISTS pagespeed_seq;
CREATE SEQUENCE IF NOT EXISTS referring_domains_seq;

-- Core tables
CREATE TABLE IF NOT EXISTS links_history (
    id INTEGER PRIMARY KEY DEFAULT nextval('backlinks_seq'),
    customer_id VARCHAR NOT NULL,
    pub_domain VARCHAR,
    src_url VARCHAR NOT NULL,
    target_url VARCHAR NOT NULL,
    target_domain VARCHAR,
    anchor_text VARCHAR,
    rel VARCHAR,
    link_type VARCHAR,
    language VARCHAR,
    published_at TIMESTAMP,
    first_seen DATE,
    last_seen DATE,
    source VARCHAR NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS referring_domains (
    id INTEGER PRIMARY KEY DEFAULT nextval('referring_domains_seq'),
    customer_id VARCHAR NOT NULL,
    domain VARCHAR NOT NULL,
    first_seen DATE,
    last_seen DATE,
    dr DOUBLE PRECISION,
    rd_links BIGINT,
    source VARCHAR NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS priority_pages (
    id INTEGER PRIMARY KEY DEFAULT nextval('priority_seq'),
    url VARCHAR NOT NULL UNIQUE,
    priority_score DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS backlinks (
    id INTEGER PRIMARY KEY DEFAULT nextval('backlinks_seq'),
    customer_id VARCHAR NOT NULL,
    src_url VARCHAR NOT NULL,
    src_domain VARCHAR NOT NULL,
    dst_url VARCHAR NOT NULL,
    target_domain VARCHAR NOT NULL,
    anchor_text VARCHAR,
    rel VARCHAR,
    first_seen DATE,
    last_seen DATE,
    source VARCHAR NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gsc_performance (
    id INTEGER PRIMARY KEY DEFAULT nextval('gsc_seq'),
    day DATE NOT NULL,
    site VARCHAR NOT NULL,
    url VARCHAR NOT NULL,
    query VARCHAR NOT NULL,
    clicks INTEGER,
    impressions INTEGER,
    ctr DOUBLE PRECISION,
    position DOUBLE PRECISION,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pagespeed (
    id INTEGER PRIMARY KEY DEFAULT nextval('pagespeed_seq'),
    url VARCHAR NOT NULL,
    strategy VARCHAR NOT NULL,
    fetched_at TIMESTAMP NOT NULL,
    lcp_ms INTEGER,
    cls DOUBLE PRECISION,
    fid_ms INTEGER,
    score DOUBLE PRECISION,
    raw_json JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_backlinks_dst ON backlinks(dst_url);
CREATE INDEX IF NOT EXISTS idx_backlinks_customer ON backlinks(customer_id);
CREATE INDEX IF NOT EXISTS idx_gsc_url_day ON gsc_performance(url, day);
CREATE INDEX IF NOT EXISTS idx_pagespeed_url ON pagespeed(url);

-- Views
CREATE VIEW IF NOT EXISTS backlink_summary AS
SELECT
    dst_url,
    COUNT(DISTINCT src_domain) AS referring_domains,
    COUNT(*) AS total_backlinks,
    COUNT(DISTINCT anchor_text) AS unique_anchors
FROM backlinks
GROUP BY dst_url;