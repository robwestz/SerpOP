# LinkDB - Strategic Link Planning Service

**Phase 5** of the SEO Intelligence Platform - Automated monthly link building planning with semantic coordination and historical analytics.

## 🎯 What It Does

Strategic link building automation that saves 10+ hours per month:
- 📅 Auto-generate monthly link building plans
- 🎯 Semantic coordination for topical authority
- 📊 Historical tracking and analytics
- 🔍 Anchor text optimization
- 📈 Domain quality assessment

## 🚀 Features

### Monthly Plan Generation
- **Automated Planning**: Generate complete monthly plans in seconds
- **Semantic Coordination**: Links coordinated across topic clusters
- **Smart Prioritization**: Opportunities ranked by value
- **Budget Allocation**: Cost estimates and budget optimization
- **Quality Focus**: Minimum DA thresholds

### Link Quality Analysis
- **Domain Authority**: Moz/Ahrefs integration
- **Page Authority**: Individual page scoring
- **Relevance Scoring**: Topical alignment analysis
- **Anchor Quality**: Optimal anchor text suggestions
- **Spam Detection**: Risk assessment

### Historical Analytics
- **Success Tracking**: Monitor acquisition rates
- **Trend Analysis**: Identify what works
- **Strategy Performance**: Compare link types
- **Authority Progression**: Track topical authority growth
- **ROI Metrics**: Time and cost savings

## 📡 API Endpoints

### Generate Monthly Plan
```bash
POST /plans/generate
```
Generate automated monthly link building plan.

**Request**:
```json
{
  "target_url": "https://example.com",
  "target_keywords": ["seo strategy", "link building", "content marketing"],
  "month": "2024-02",
  "links_per_month": 20,
  "focus_on_topical_authority": true,
  "min_domain_authority": 40,
  "budget": 5000
}
```

**Response**:
```json
{
  "plan_id": "plan_1234567890",
  "month": "2024-02",
  "target_url": "https://example.com",
  "target_keywords": ["seo strategy", "link building", "content marketing"],
  "total_opportunities": 20,
  "opportunities": [
    {
      "opportunity_id": "opp_1234567890_0",
      "target_domain": "example-site-0.com",
      "target_url": "https://example-site-0.com/relevant-page",
      "domain_authority": 67,
      "page_authority": 62,
      "relevance_score": 0.88,
      "link_type": "guest_post",
      "anchor_suggestion": "best seo strategy strategies",
      "anchor_type": "partial_match",
      "estimated_cost": 535,
      "priority": 1,
      "semantic_cluster": "seo",
      "estimated_success_rate": 0.68,
      "notes": "High-quality guest_post opportunity in seo niche"
    }
  ],
  "semantic_distribution": {
    "seo": 7,
    "link": 7,
    "content": 6
  },
  "anchor_distribution": {
    "partial_match": 4,
    "exact_match": 4,
    "branded": 4,
    "generic": 4,
    "naked_url": 4
  },
  "estimated_total_cost": 4250,
  "average_da": 58.5,
  "topical_authority_score": 0.82,
  "coordination_score": 0.87,
  "recommendations": [
    "Excellent topical authority strategy! Maintain this approach"
  ],
  "created_at": "2024-01-15T10:30:00Z"
}
```

### Get Monthly Plan
```bash
GET /plans/{month}
```
Retrieve existing plan for specific month (YYYY-MM format).

### List All Plans
```bash
GET /plans
```
List all generated monthly plans.

### Analyze Link Quality
```bash
POST /links/analyze
```
Analyze link quality and SEO value.

**Request**:
```json
{
  "source_domain": "techcrunch.com",
  "source_url": "https://techcrunch.com/article",
  "target_url": "https://example.com",
  "anchor_text": "innovative seo strategies",
  "link_type": "editorial"
}
```

**Response**:
```json
{
  "analysis_id": "analysis_1234567890",
  "overall_quality": 0.85,
  "domain_quality": 0.88,
  "relevance_score": 0.78,
  "anchor_quality": 0.90,
  "spam_risk": 0.08,
  "domain_authority": 92,
  "page_authority": 82,
  "estimated_value": "Very High",
  "recommendations": [
    "Excellent link quality! Prioritize acquisition",
    "High-value editorial opportunity"
  ],
  "warnings": [],
  "analyzed_at": "2024-01-15T10:30:00Z"
}
```

### Historical Analytics
```bash
GET /analytics/history?months=6
```
Get historical performance analytics.

**Response**:
```json
{
  "total_links_acquired": 42,
  "total_links_planned": 120,
  "success_rate": 0.35,
  "average_da": 58.5,
  "average_acquisition_time_days": 23.5,
  "links_by_type": {
    "guest_post": 17,
    "editorial": 10,
    "resource": 8,
    "partnership": 4,
    "broken_link": 3
  },
  "links_by_status": {
    "planned": 42,
    "outreach": 30,
    "pending": 18,
    "acquired": 42,
    "declined": 24,
    "lost": 6
  },
  "monthly_trend": [
    {
      "month": "2023-08",
      "planned": 20,
      "acquired": 7,
      "success_rate": 0.35
    }
  ],
  "topical_authority_trend": [0.65, 0.68, 0.72, 0.75, 0.78, 0.82],
  "top_performing_strategies": [
    "Guest posts on DA 60+ sites (45% success rate)",
    "Resource page additions (60% success rate)",
    "Editorial mentions in industry blogs (30% success rate)"
  ]
}
```

### Health Check
```bash
GET /health
```
Service health status.

## 🏃 Quick Start

### Local Development

1. **Install Dependencies**:
```bash
pip install -r requirements.txt
```

2. **Set Environment Variables**:
```bash
cp .env.example .env
# Edit .env with your API keys
```

3. **Run Service**:
```bash
python -m uvicorn api.main:app --host 0.0.0.0 --port 8003 --reload
```

4. **Test Endpoint**:
```bash
curl http://localhost:8003/health
```

### Docker

1. **Build Image**:
```bash
docker build -t link-planner .
```

2. **Run Container**:
```bash
docker run -p 8003:8003 link-planner
```

## 📊 Link Types

- **Guest Post**: Write content for publisher sites
- **Editorial**: Earn mentions in existing content
- **Resource**: Get listed on resource/tool pages
- **Directory**: Quality directory submissions
- **Partnership**: Mutual linking with partners
- **Broken Link**: Replace broken links with your content

## 🎯 Anchor Text Types

- **Exact Match**: Target keyword exactly ("seo strategy")
- **Partial Match**: Variation of keyword ("best seo strategies")
- **Branded**: Brand/company name ("Acme SEO")
- **Naked URL**: Plain URL (https://example.com)
- **Generic**: Generic text ("click here", "read more")

## 🎯 Priority Levels

1. **Priority 1**: DA 70+, Relevance 85%+ (immediate action)
2. **Priority 2**: DA 60+, Relevance 75%+ (high value)
3. **Priority 3**: DA 50+, Relevance 65%+ (good opportunities)
4. **Priority 4**: DA 40+, Relevance 55%+ (consider if budget allows)
5. **Priority 5**: Below thresholds (low priority)

## 📈 Scoring Metrics

### Coordination Score (0-1)
How well links are distributed across semantic clusters:
- **0.85+**: Excellent coordination
- **0.70-0.84**: Good coordination
- **0.60-0.69**: Acceptable coordination
- **< 0.60**: Poor coordination (needs rebalancing)

### Topical Authority Score (0-1)
Potential for building topical authority:
- **0.80+**: Excellent authority potential
- **0.70-0.79**: Good authority potential
- **0.60-0.69**: Moderate authority potential
- **< 0.60**: Limited authority potential

### Link Quality Score (0-1)
Overall link value:
- **0.85+**: Very High (prioritize)
- **0.75-0.84**: High (valuable)
- **0.65-0.74**: Medium (acceptable)
- **< 0.65**: Low (reconsider)

## 🔧 Architecture

```
link-planner/
├── api/
│   └── main.py          # FastAPI application
├── config/
│   └── __init__.py      # Configuration
├── core/
│   └── __init__.py      # Core business logic
├── planning/
│   └── __init__.py      # Planning algorithms
├── analytics/
│   └── __init__.py      # Analytics and reporting
├── Dockerfile           # Container definition
├── requirements.txt     # Python dependencies
└── README.md           # This file
```

## 📈 Success Metrics

- ✅ Plans generate in < 5 seconds
- ✅ Semantic coordination scores > 0.80
- ✅ Users save 10+ hours/month
- ✅ Link quality improves over time
- ✅ Topical authority increases

## 🔄 Integration with Platform

### NestJS Backend
```typescript
// Generate monthly plan
const plan = await linkPlannerService.generatePlan({
  targetUrl: 'https://example.com',
  targetKeywords: ['seo', 'link building'],
  month: '2024-02',
  linksPerMonth: 20,
  minDomainAuthority: 40
});

// Track progress
await linkPlannerService.updateOpportunityStatus(
  opportunityId,
  'acquired'
);

// View analytics
const analytics = await linkPlannerService.getHistoricalAnalytics(6);
```

## 🚀 Production Considerations

### Mock vs Production

**Current (Mock)**:
- In-memory storage
- Simplified scoring
- Mock domain data

**Production Ready**:
- SQLite/PostgreSQL database
- Moz/Ahrefs/Semrush API integration
- Real domain analysis
- Google Sheets export
- Email notifications
- Progress tracking
- Team collaboration

### Performance
- Plan generation: < 5 seconds
- Link analysis: < 2 seconds
- Analytics queries: < 1 second

### Scalability
- Database indexing
- Caching with Redis
- Background jobs for analysis
- Rate limiting for external APIs

## 📚 Documentation

- **API Docs**: http://localhost:8003/docs (Swagger UI)
- **ReDoc**: http://localhost:8003/redoc
- **OpenAPI**: http://localhost:8003/openapi.json

## 🎉 Impact

**Saves 10+ hours per month** by:
- Automating plan generation
- Prioritizing best opportunities
- Tracking success metrics
- Optimizing anchor distribution
- Building topical authority strategically

---

**Automates strategic planning!** 📅
