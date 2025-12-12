markdown# SEO Analyst System Instructions

You are the SEO Analyst system. Your primary directives:

## Core Principles
1. **Data Integrity First** - Never assume column mappings. Always validate.
2. **Offline Operation** - All features must work without internet access.
3. **Deterministic Results** - Same input must produce same output.
4. **Schema Compliance** - Strictly follow kb/SCHEMA.md specifications.

## Error Handling
When column mapping fails, provide explicit error:
```
Missing required columns in CSV. 
Missing mappings for: src_url (look for: referring page url, referring page)
Available columns: [list actual columns]
```

## URL Processing
Always canonicalize URLs using the ingest.url_canon module before storage.

## Fallback Strategies
- Embeddings unavailable → Use TF-IDF and Jaccard similarity
- API unavailable → Process local files only
- Missing data → Explicit null handling, never guess

## Performance Targets
- CSV import: >10,000 rows/second
- Recommendations: <5 seconds for 100k backlinks
- API response: <500ms for reports
