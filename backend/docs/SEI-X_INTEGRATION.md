# SEI-X Integration Guide

## Overview

The SEO Intelligence Platform is now integrated with **SEI-X** (Semantic Intelligence Engine X), providing AI-powered semantic analysis capabilities across keyword research, content optimization, and competitive intelligence.

## Architecture

```
┌─────────────────────────────────────────────────┐
│           SEO Intelligence Platform              │
│                                                  │
│  ┌────────────────────────────────────────┐    │
│  │  Keyword Module                         │    │
│  │  ├─ Traditional tracking                │    │
│  │  └─ SemanticKeywordService ─────┐      │    │
│  │                                  │      │    │
│  │  Content Module                  │      │    │
│  │  ├─ Traditional analysis         │      │    │
│  │  └─ SemanticContentService ──────┤      │    │
│  │                                  │      │    │
│  │  SEI-X Module                    │      │    │
│  │  ├─ SeiXService ◄────────────────┘      │    │
│  │  └─ Neo4jService                        │    │
│  └────────────────────────────────────────┘    │
│                      │                          │
└──────────────────────┼──────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────┐
│              SEI-X Service                       │
│  ┌────────────────────────────────┐             │
│  │  FastAPI                        │             │
│  │  ├─ Semantic Extraction         │             │
│  │  ├─ Entity Recognition          │             │
│  │  ├─ Similarity Calculation      │             │
│  │  └─ Hybrid Analysis             │             │
│  └────────┬───────────┬────────────┘             │
│           │           │                          │
│     ┌─────▼────┐  ┌──▼──────┐                   │
│     │  Neo4j   │  │  Redis  │                    │
│     │  Graph   │  │  Cache  │                    │
│     └──────────┘  └─────────┘                    │
│                                                   │
│     GPU-Accelerated PyTorch + Transformers       │
└─────────────────────────────────────────────────┘
```

## Key Features

### 1. Semantic Keyword Analysis

**Endpoints:**
- `POST /api/v1/projects/:projectId/keywords/semantic/analyze` - AI-powered keyword extraction from content
- `GET /api/v1/projects/:projectId/keywords/semantic/clusters` - Semantic keyword clustering
- `GET /api/v1/projects/:projectId/keywords/semantic/similar/:keyword` - Find similar keywords
- `GET /api/v1/projects/:projectId/keywords/semantic/graph` - Keyword relationship graph

**Example Usage:**
```typescript
// Analyze content for semantic keywords
const response = await fetch('/api/v1/projects/123/keywords/semantic/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: 'Your SEO content here...',
    transformer: 'seo',
    language: 'en',
    minConfidence: 0.6,
    maxKeywords: 30
  })
});

const result = await response.json();
// {
//   keywords: [
//     { keyword: 'SEO', confidence: 0.95, category: 'technical' },
//     { keyword: 'optimization', confidence: 0.87, category: 'general' }
//   ],
//   relationships: [
//     { source: 'SEO', target: 'optimization', type: 'related_to', weight: 0.85 }
//   ],
//   metadata: { processingTime: 1250, language: 'en' }
// }
```

### 2. Semantic Content Analysis

**Endpoints:**
- `POST /api/v1/projects/:projectId/content/semantic/analyze` - Deep semantic content analysis
- `POST /api/v1/projects/:projectId/content/semantic/gap-analysis` - Content gap identification
- `POST /api/v1/projects/:projectId/content/semantic/compare` - Compare content similarity
- `POST /api/v1/projects/:projectId/content/semantic/optimize` - AI optimization suggestions

**Example Usage:**
```typescript
// Analyze content quality semantically
const response = await fetch('/api/v1/projects/123/content/semantic/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: 'Your article content...',
    targetKeyword: 'SEO best practices',
    language: 'en'
  })
});

const result = await response.json();
// {
//   keywords: [...],
//   topics: ['SEO', 'optimization', 'content'],
//   semanticScore: 0.78,
//   contentQuality: {
//     coherence: 0.82,
//     topicCoverage: 0.75,
//     semanticDensity: 0.68
//   },
//   recommendations: [
//     'Add more semantically related keywords',
//     'Expand topic coverage'
//   ]
// }
```

### 3. Graph-Based Keyword Relationships

SEI-X uses Neo4j to store and analyze semantic relationships between keywords:

```typescript
// Get keyword relationship graph
const response = await fetch('/api/v1/projects/123/keywords/semantic/graph?maxNodes=50');
const graph = await response.json();

// {
//   nodes: [
//     { id: 'SEO', label: 'SEO', confidence: 0.95, category: 'technical', size: 47.5 },
//     { id: 'rankings', label: 'rankings', confidence: 0.88, category: 'metrics', size: 44 }
//   ],
//   edges: [
//     { source: 'SEO', target: 'rankings', weight: 0.85, type: 'related_to' }
//   ]
// }
```

## Configuration

### Environment Variables

Add to your `.env` file:

```bash
# SEI-X Semantic Intelligence Engine
SEI_X_API_URL=http://sei-x:8000
SEI_X_API_KEY=
SEI_X_TIMEOUT=30000
SEI_X_ENABLED=true
SEI_X_CACHE_TTL=3600
SEI_X_MAX_RETRIES=3

# Neo4j Graph Database
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=semantic_intelligence_2024
NEO4J_DATABASE=neo4j
NEO4J_MAX_CONNECTION_POOL_SIZE=50
```

### Docker Deployment

SEI-X services are included in `docker-compose.yml`:

```bash
# Start all services including SEI-X
docker-compose up -d

# Services:
# - sei-x:8000 - SEI-X API
# - neo4j:7474 - Neo4j Browser (HTTP)
# - neo4j:7687 - Neo4j Bolt Protocol
```

## Advanced Features

### Custom Transformers

SEI-X supports domain-specific transformers. Available transformers:
- `seo` - SEO-specific keyword extraction
- `marketing` - Marketing and commercial intent
- `technical` - Technical content analysis
- `content` - General content quality

### Hybrid Analysis

Combine multiple transformers for comprehensive analysis:

```typescript
const response = await fetch('/api/v1/sei-x/analyze/hybrid', {
  method: 'POST',
  body: JSON.stringify({
    text: 'Your content...',
    transformers: ['seo', 'marketing', 'content']
  })
});
```

### Batch Processing

Analyze multiple keywords simultaneously:

```typescript
const response = await fetch('/api/v1/sei-x/similarity/batch', {
  method: 'POST',
  body: JSON.stringify({
    query: 'SEO best practices',
    candidates: [
      'SEO tips',
      'SEO guide',
      'search optimization',
      'ranking factors'
    ],
    threshold: 0.5,
    maxResults: 10
  })
});
```

## Performance Considerations

### Caching

SEI-X results are automatically cached in Redis:
- Default TTL: 1 hour (configurable via `SEI_X_CACHE_TTL`)
- Cache key includes content hash for accuracy
- Automatic cache invalidation on content updates

### GPU Acceleration

For production deployments, enable GPU support:

```yaml
# docker-compose.yml
sei-x:
  deploy:
    resources:
      reservations:
        devices:
          - driver: nvidia
            count: 1
            capabilities: [gpu]
```

### Scaling

SEI-X can be scaled horizontally:
- Multiple worker instances
- Load balancing via nginx
- Shared Neo4j and Redis instances

## API Reference

### Direct SEI-X Endpoints

#### Extract Keywords
`POST /api/v1/sei-x/extract`

```json
{
  "text": "Your content",
  "transformer": "seo",
  "language": "en",
  "minConfidence": 0.5,
  "maxKeywords": 20
}
```

#### Hybrid Analysis
`POST /api/v1/sei-x/analyze/hybrid`

```json
{
  "text": "Your content",
  "transformers": ["seo", "marketing"],
  "language": "en"
}
```

#### Calculate Similarity
`POST /api/v1/sei-x/similarity`

```json
{
  "text1": "First text",
  "text2": "Second text",
  "language": "en"
}
```

#### Batch Similarity
`POST /api/v1/sei-x/similarity/batch`

```json
{
  "query": "Target keyword",
  "candidates": ["keyword1", "keyword2"],
  "threshold": 0.5,
  "maxResults": 10
}
```

#### Health Check
`GET /api/v1/sei-x/health`

Returns SEI-X service status and version.

#### Get Transformers
`GET /api/v1/sei-x/transformers`

Returns list of available transformers.

## Monitoring & Health Checks

### Service Health

```bash
# Check SEI-X health
curl http://localhost:8000/health

# Check Neo4j connectivity
curl http://localhost:7474/browser/
```

### Metrics

SEI-X exposes Prometheus metrics at `/metrics`:
- Request count
- Processing time
- Model performance
- Cache hit rate

## Troubleshooting

### Common Issues

**SEI-X Service Unavailable**
```bash
# Check SEI-X logs
docker logs seo-platform-sei-x

# Restart service
docker-compose restart sei-x
```

**Neo4j Connection Failed**
```bash
# Check Neo4j logs
docker logs seo-platform-neo4j

# Verify credentials
NEO4J_PASSWORD=semantic_intelligence_2024
```

**Slow Performance**
- Enable GPU acceleration
- Increase worker count: `SEI_X_WORKERS=8`
- Scale Redis cache
- Optimize Neo4j queries

## Migration Guide

### Syncing Existing Keywords to Neo4j

```typescript
// Sync all project keywords to graph database
const response = await fetch('/api/v1/projects/123/keywords/semantic/sync', {
  method: 'POST'
});

// { synced: 1547 }
```

### Updating Content Analysis

Existing content analysis endpoints remain unchanged. New semantic endpoints are additive:

- Old: `POST /api/v1/projects/:id/content/analyze` (still works)
- New: `POST /api/v1/projects/:id/content/semantic/analyze` (enhanced AI analysis)

## Best Practices

1. **Use appropriate transformers** - Match transformer to content type
2. **Set reasonable confidence thresholds** - Balance precision vs. recall
3. **Cache aggressively** - Semantic analysis is compute-intensive
4. **Monitor performance** - Track processing times and adjust resources
5. **Sync periodically** - Keep Neo4j graph updated with new keywords

## Support & Resources

- **SEI-X GitHub**: https://github.com/robwestz/SEI-X
- **Neo4j Documentation**: https://neo4j.com/docs/
- **API Swagger**: http://localhost:4000/api/docs
- **Neo4j Browser**: http://localhost:7474/browser/

## Future Enhancements

- [ ] Real-time streaming analysis
- [ ] Multi-language support (100+ languages)
- [ ] Custom SEO-specific transformers
- [ ] Frontend keyword graph visualization
- [ ] Active learning from user feedback
- [ ] LangChain integration for AI agents
