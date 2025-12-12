markdown# SEO Analyst Schema Documentation

## Overview
This document defines the canonical data schema for the SEO Analyst application.

## Core Tables

### backlinks
Main table for storing backlink data from all sources.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| id | INTEGER | Primary key | AUTO_INCREMENT |
| customer_id | VARCHAR | Customer identifier | NOT NULL |
| src_url | VARCHAR | Source URL (canonicalized) | NOT NULL |
| src_domain | VARCHAR | Source domain | NOT NULL |
| dst_url | VARCHAR | Target URL (canonicalized) | NOT NULL |
| target_domain | VARCHAR | Target domain | NOT NULL |
| anchor_text | VARCHAR | Link anchor text | |
| rel | VARCHAR | Link relationship | Values: dofollow, nofollow, UGC, sponsored |
| first_seen | DATE | First observation date | |
| last_seen | DATE | Last observation date | |
| source | VARCHAR | Data source | Values: ahrefs, semrush, commoncrawl |

### gsc_performance
Google Search Console performance metrics.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| day | DATE | Metric date | NOT NULL |
| site | VARCHAR | Site property | NOT NULL |
| url | VARCHAR | Page URL | NOT NULL |
| query | VARCHAR | Search query | NOT NULL |
| clicks | INTEGER | Click count | |
| impressions | INTEGER | Impression count | |
| ctr | DOUBLE | Click-through rate | |
| position | DOUBLE | Average position | |

### pagespeed
Core Web Vitals from PageSpeed Insights.

| Column | Type | Description | Constraints |
|--------|------|-------------|-------------|
| url | VARCHAR | Page URL | NOT NULL |
| strategy | VARCHAR | Test strategy | Values: mobile, desktop |
| fetched_at | TIMESTAMP | Test timestamp | NOT NULL |
| lcp_ms | INTEGER | Largest Contentful Paint (ms) | |
| cls | DOUBLE | Cumulative Layout Shift | |
| fid_ms | INTEGER | First Input Delay (ms) | |
| score | DOUBLE | Performance score (0-100) | |

## URL Canonicalization Rules

All URLs MUST be canonicalized before storage:

1. Convert hostname to lowercase
2. Default to HTTPS scheme
3. Remove default ports (80, 443)
4. Normalize path slashes
5. Remove tracking parameters:
   - utm_source, utm_medium, utm_campaign, utm_term, utm_content
   - gclid, fbclid, msclkid, yclid, vero_id, twclid
6. Convert to punycode for international domains
7. Sort remaining query parameters alphabetically
8. Remove URL fragments

## Data Sources Mapping

### Ahrefs CSV → backlinks
- "Referring Page URL" → src_url
- "Referring Domain" → src_domain  
- "Target URL" → dst_url
- "Anchor" → anchor_text
- "Type" → rel
- "First Seen" → first_seen
- "Last Seen" → last_seen

### Semrush CSV → backlinks
- "Source URL" → src_url
- "Source Domain" → src_domain
- "Target URL" → dst_url
- "Anchor" → anchor_text
- "Type" → rel
- "First Seen" → first_seen
- "Last Seen" → last_seen
