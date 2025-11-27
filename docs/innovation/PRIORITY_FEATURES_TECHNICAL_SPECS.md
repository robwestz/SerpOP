# Priority Features - Technical Specifications
## Top 8 Revolutionary SEO Features - Implementation Ready

**Created:** 2025-11-27
**Status:** 🎯 Implementation Planning Phase
**Dependencies:** BACOWR (port 8001), SEI-X (port 8002), ML-Service (port 8003)

---

## Table of Contents

1. [Feature #1: AI Content Gap Filler](#feature-1-ai-content-gap-filler) 🌟 **HIGHEST PRIORITY**
2. [Feature #2: Semantic Content Refresh Optimizer](#feature-2-semantic-content-refresh-optimizer)
3. [Feature #3: Intent-Adaptive Content Generator](#feature-3-intent-adaptive-content-generator)
4. [Feature #4: Content-to-Backlink Bridge Finder](#feature-4-content-to-backlink-bridge-finder)
5. [Feature #6: SERP Intent Shift Detector](#feature-6-serp-intent-shift-detector)
6. [Feature #10: Link Opportunity Score (LOS)](#feature-10-link-opportunity-score-los)
7. [Feature #13: Multi-Language Intent Alignment](#feature-13-multi-language-intent-alignment)
8. [Feature #15: AI-Powered SEO Strategy Generator](#feature-15-ai-powered-seo-strategy-generator)

---

## Feature #1: AI Content Gap Filler

### Executive Summary
Automatically identify missing content topics by comparing your site to top SERP competitors, then generate complete, SEO-optimized articles using BACOWR's Next-A1 framework.

**Market Validation:**
- Clearscope charges $170-1200/mo for just content briefs
- We'll generate complete 900+ word articles
- No competitor offers automated gap-to-content pipeline

**Technical Complexity:** ⭐⭐⭐ (Medium)
**Implementation Time:** 2-3 weeks
**Dependencies:** SEI-X (semantic analysis), BACOWR (content generation), DataForSEO (SERP data)

---

### Architecture

```
┌────────────────────────────────────────────────────────────┐
│  Frontend (Next.js)                                         │
│  /features/content-gap-filler/                              │
│    ├─ ContentGapDashboard.tsx                              │
│    ├─ GapAnalysisForm.tsx                                  │
│    ├─ GeneratedArticlePreview.tsx                          │
│    └─ hooks/useContentGapFiller.ts                         │
└──────────────────┬─────────────────────────────────────────┘
                   │ REST API
┌──────────────────┴─────────────────────────────────────────┐
│  Backend (NestJS)                                           │
│  /src/modules/content-gap-filler/                           │
│    ├─ content-gap-filler.module.ts                         │
│    ├─ content-gap-filler.controller.ts                     │
│    ├─ content-gap-filler.service.ts                        │
│    ├─ dto/                                                  │
│    │   ├─ analyze-gap.dto.ts                               │
│    │   ├─ generate-content.dto.ts                          │
│    │   └─ gap-analysis-result.dto.ts                       │
│    └─ entities/                                             │
│        └─ content-gap-job.entity.ts                        │
└──────────────────┬─────────────────────────────────────────┘
                   │
    ┌──────────────┼──────────────┬─────────────────┐
    ↓              ↓              ↓                 ↓
┌─────────┐  ┌──────────┐  ┌──────────┐   ┌─────────────┐
│ SEI-X   │  │ BACOWR   │  │DataFor   │   │ Bull Queue  │
│ :8002   │  │ :8001    │  │SEO API   │   │ (async jobs)│
└─────────┘  └──────────┘  └──────────┘   └─────────────┘
```

---

### Step-by-Step Workflow

#### Step 1: User Input & Validation
**Endpoint:** `POST /api/v1/content-gap-filler/analyze`

**Request DTO:**
```typescript
class AnalyzeGapDto {
  @IsUrl()
  targetUrl: string; // Your page/site to analyze

  @IsString()
  @Length(3, 100)
  targetKeyword: string; // Main keyword to target

  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  competitorUrls?: string[]; // Optional: manual competitor list

  @IsOptional()
  @IsInt()
  @Min(3)
  @Max(20)
  topN?: number; // Number of SERP competitors to analyze (default: 10)

  @IsOptional()
  @IsString()
  language?: string; // Language code (default: 'en')

  @IsOptional()
  @IsBoolean()
  autoGenerate?: boolean; // Auto-generate content after gap analysis
}
```

**Validation:**
- Tenant context via `@CurrentTenant()` decorator
- User permissions: `content:write` permission required
- Rate limiting: 10 requests/hour per tenant (Pro plan: 50/hour)

---

#### Step 2: SERP Competitor Discovery
**Service Method:** `ContentGapFillerService.discoverCompetitors()`

**Logic:**
```typescript
async discoverCompetitors(keyword: string, topN: number): Promise<string[]> {
  // If manual competitor URLs provided, use those
  if (competitorUrls?.length) {
    return competitorUrls;
  }

  // Otherwise, fetch from SERP
  const serpResults = await this.dataForSeoService.getOrganicResults({
    keyword,
    location_name: 'United States',
    language_code: 'en',
    depth: topN,
  });

  // Filter out your own domain
  const competitors = serpResults
    .filter(result => !result.url.includes(targetDomain))
    .slice(0, topN)
    .map(result => result.url);

  return competitors;
}
```

**DataForSEO Integration:**
- Use existing `DataForSeoService` from `integrations/` module
- Cache SERP results for 24 hours (Redis TTL: 86400s)
- Cost: ~$0.10 per SERP query

---

#### Step 3: Content Analysis (Parallel Processing)
**Service Method:** `ContentGapFillerService.analyzeContent()`

**Parallel Requests:**
```typescript
async analyzeContent(urls: string[]): Promise<ContentAnalysisResult[]> {
  // Analyze all URLs in parallel using SEI-X
  const analyses = await Promise.all(
    urls.map(url => this.seiXService.extractKeywords({
      text: await this.fetchPageContent(url),
      transformer: 'seo', // Use SEO transformer
      language: 'en',
      minConfidence: 0.5,
      maxKeywords: 50, // Extract up to 50 keywords per page
    }))
  );

  return analyses.map((analysis, index) => ({
    url: urls[index],
    keywords: analysis.keywords,
    entities: analysis.keywords.filter(k => k.type === 'entity'),
    topics: this.clusterKeywordsIntoTopics(analysis.keywords),
    metadata: analysis.metadata,
  }));
}
```

**SEI-X Integration:**
- Endpoint: `POST http://sei-x:8002/api/v1/extract`
- Timeout: 30 seconds per URL
- Retry: 3 attempts with exponential backoff

---

#### Step 4: Gap Identification
**Service Method:** `ContentGapFillerService.identifyGaps()`

**Gap Detection Algorithm:**
```typescript
interface ContentGap {
  topic: string;
  keywords: string[];
  entities: string[];
  coverage: {
    yourSite: number; // 0-1 score
    competitors: number; // Average competitor coverage
    gapScore: number; // Higher = bigger opportunity
  };
  priority: 'high' | 'medium' | 'low';
  estimatedTraffic: number; // From keyword research data
}

async identifyGaps(
  yourAnalysis: ContentAnalysisResult,
  competitorAnalyses: ContentAnalysisResult[]
): Promise<ContentGap[]> {
  // 1. Extract all unique topics from competitors
  const competitorTopics = this.extractAllTopics(competitorAnalyses);

  // 2. Extract topics from your content
  const yourTopics = this.extractAllTopics([yourAnalysis]);

  // 3. Find missing topics (in competitors but not in yours)
  const missingTopics = competitorTopics.filter(
    topic => !yourTopics.some(t => this.topicSimilarity(t, topic) > 0.7)
  );

  // 4. Calculate gap score for each missing topic
  const gaps = missingTopics.map(topic => {
    const competitorCoverage = this.calculateTopicCoverage(topic, competitorAnalyses);
    const gapScore = competitorCoverage * (1 - yourTopicCoverage); // Higher when competitors cover well but you don't

    return {
      topic: topic.name,
      keywords: topic.keywords,
      entities: topic.entities,
      coverage: {
        yourSite: 0,
        competitors: competitorCoverage,
        gapScore,
      },
      priority: this.calculatePriority(gapScore, topic.estimatedTraffic),
      estimatedTraffic: topic.estimatedTraffic,
    };
  });

  // 5. Sort by gap score (descending)
  return gaps.sort((a, b) => b.coverage.gapScore - a.coverage.gapScore);
}
```

**Priority Calculation:**
- **High:** gapScore > 0.7 AND estimatedTraffic > 1000/month
- **Medium:** gapScore > 0.5 OR estimatedTraffic > 500/month
- **Low:** Everything else

---

#### Step 5: Content Generation (BACOWR Integration)
**Service Method:** `ContentGapFillerService.generateContent()`

**BACOWR Request:**
```typescript
async generateContent(gap: ContentGap, targetKeyword: string): Promise<GeneratedContent> {
  // Create a job in Bull queue for async processing
  const job = await this.contentQueue.add('generate-gap-content', {
    gap,
    targetKeyword,
    tenantId: this.tenantId,
  });

  // Return job ID immediately (frontend polls for status)
  return {
    jobId: job.id,
    status: 'pending',
    estimatedTime: 60, // seconds
  };
}

// Bull Queue processor
@Process('generate-gap-content')
async processContentGeneration(job: Job) {
  const { gap, targetKeyword, tenantId } = job.data;

  // Call BACOWR to generate content
  const bacowrResponse = await this.bacowrService.generateContent({
    targetUrl: '', // No specific target URL (we're creating new content)
    targetKeyword,
    publisherProfileId: '', // Optional: publisher profile if available
    contentType: 'article',
    wordCount: 1200, // Longer than minimum to ensure comprehensive coverage
    tone: 'professional',
    includeExamples: true,
    serpOptimization: true,

    // Custom instructions for gap filling
    customInstructions: `
      This article should comprehensively cover the topic: "${gap.topic}".

      Required keywords to include: ${gap.keywords.join(', ')}
      Required entities to mention: ${gap.entities.join(', ')}

      This content fills a gap in our existing content. Competitors cover this topic extensively, so we need to match or exceed their quality.

      The article should:
      1. Provide comprehensive coverage of all subtopics
      2. Include practical examples and actionable advice
      3. Mention the required entities naturally in context
      4. Use the target keyword and related LSI keywords throughout
      5. Be structured with clear H2 and H3 headings
    `,
  });

  // Poll BACOWR for completion
  let bacowrJob = await this.bacowrService.getGenerationStatus(bacowrResponse.job_id);
  while (bacowrJob.status === 'processing') {
    await sleep(5000); // Wait 5 seconds
    bacowrJob = await this.bacowrService.getGenerationStatus(bacowrResponse.job_id);
  }

  if (bacowrJob.status !== 'completed') {
    throw new Error(`BACOWR job failed: ${bacowrJob.error}`);
  }

  // Store result in database
  await this.storeGeneratedContent({
    tenantId,
    gap,
    targetKeyword,
    content: bacowrJob.content,
    metadata: bacowrJob.metadata,
    seoScore: this.calculateSeoScore(bacowrJob.content, gap),
  });

  return {
    jobId: job.id,
    status: 'completed',
    content: bacowrJob.content,
    seoScore: this.calculateSeoScore(bacowrJob.content, gap),
  };
}
```

**SEO Score Calculation:**
```typescript
calculateSeoScore(content: string, gap: ContentGap): number {
  let score = 0;

  // 1. Keyword coverage (40 points)
  const keywordCoverage = this.calculateKeywordCoverage(content, gap.keywords);
  score += keywordCoverage * 40;

  // 2. Entity mentions (20 points)
  const entityMentions = this.calculateEntityMentions(content, gap.entities);
  score += entityMentions * 20;

  // 3. Word count (10 points)
  const wordCount = content.split(/\s+/).length;
  const wordCountScore = Math.min(wordCount / 1200, 1); // Target: 1200+ words
  score += wordCountScore * 10;

  // 4. Readability (15 points)
  const readabilityScore = this.calculateReadability(content); // Flesch-Kincaid
  score += (readabilityScore / 100) * 15;

  // 5. Structure (15 points)
  const structureScore = this.calculateStructureScore(content); // H2/H3 headings, lists, etc.
  score += structureScore * 15;

  return Math.round(score);
}
```

---

### API Endpoints

#### 1. Analyze Content Gap
```
POST /api/v1/content-gap-filler/analyze
```

**Request:**
```json
{
  "targetUrl": "https://mysite.com/seo-guide",
  "targetKeyword": "seo strategies 2025",
  "topN": 10,
  "language": "en",
  "autoGenerate": false
}
```

**Response:**
```json
{
  "analysisId": "gap_abc123",
  "targetUrl": "https://mysite.com/seo-guide",
  "targetKeyword": "seo strategies 2025",
  "gaps": [
    {
      "topic": "Technical SEO Optimization",
      "keywords": ["core web vitals", "page speed", "mobile-first indexing"],
      "entities": ["Google PageSpeed Insights", "Lighthouse"],
      "coverage": {
        "yourSite": 0.1,
        "competitors": 0.9,
        "gapScore": 0.81
      },
      "priority": "high",
      "estimatedTraffic": 2500
    },
    {
      "topic": "Link Building Strategies",
      "keywords": ["backlink analysis", "guest posting", "broken link building"],
      "entities": ["Ahrefs", "Moz"],
      "coverage": {
        "yourSite": 0.3,
        "competitors": 0.85,
        "gapScore": 0.60
      },
      "priority": "medium",
      "estimatedTraffic": 1800
    }
  ],
  "competitors": [
    {
      "url": "https://competitor1.com/seo-guide",
      "topics": ["Technical SEO", "Link Building", "Keyword Research"],
      "coverage": 0.95
    }
  ],
  "metadata": {
    "analysisTime": 12.5,
    "totalGapsFound": 5,
    "highPriorityGaps": 2,
    "estimatedTotalTraffic": 8900
  }
}
```

#### 2. Generate Content for Gap
```
POST /api/v1/content-gap-filler/generate
```

**Request:**
```json
{
  "analysisId": "gap_abc123",
  "gapIndex": 0,
  "targetKeyword": "technical seo optimization",
  "wordCount": 1500,
  "tone": "professional"
}
```

**Response:**
```json
{
  "jobId": "job_xyz789",
  "status": "pending",
  "estimatedTime": 60,
  "pollUrl": "/api/v1/content-gap-filler/status/job_xyz789"
}
```

#### 3. Check Generation Status
```
GET /api/v1/content-gap-filler/status/{jobId}
```

**Response (In Progress):**
```json
{
  "jobId": "job_xyz789",
  "status": "processing",
  "progress": 45,
  "message": "Generating content with BACOWR..."
}
```

**Response (Completed):**
```json
{
  "jobId": "job_xyz789",
  "status": "completed",
  "content": {
    "title": "Technical SEO Optimization: Complete Guide for 2025",
    "body": "# Technical SEO Optimization: Complete Guide for 2025\n\n## Introduction\n\nTechnical SEO is the foundation...",
    "format": "markdown",
    "wordCount": 1547,
    "seoScore": 87,
    "keywordCoverage": 0.92,
    "entityMentions": 8,
    "readabilityScore": 65
  },
  "metadata": {
    "generationTime": 45.2,
    "bacowrJobId": "bacowr_123",
    "cost": 0.15
  }
}
```

---

### Database Schema

```sql
-- Content Gap Analysis Jobs
CREATE TABLE content_gap_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    user_id UUID NOT NULL REFERENCES users(id),
    project_id UUID REFERENCES projects(id),

    -- Input
    target_url TEXT NOT NULL,
    target_keyword VARCHAR(255) NOT NULL,
    language VARCHAR(10) DEFAULT 'en',

    -- Analysis Results
    gaps JSONB NOT NULL, -- Array of ContentGap objects
    competitors JSONB NOT NULL, -- Array of competitor analyses
    metadata JSONB,

    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'analyzing', 'completed', 'failed'
    error_message TEXT,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP,

    CONSTRAINT fk_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Generated Content (from gap filling)
CREATE TABLE generated_gap_content (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    gap_job_id UUID NOT NULL REFERENCES content_gap_jobs(id),

    -- Content Details
    title VARCHAR(500),
    body TEXT NOT NULL,
    format VARCHAR(20) DEFAULT 'markdown', -- 'markdown', 'html', 'plain'
    word_count INT,

    -- SEO Metrics
    seo_score INT, -- 0-100
    keyword_coverage DECIMAL(3,2), -- 0-1
    entity_mentions INT,
    readability_score DECIMAL(5,2),

    -- BACOWR Integration
    bacowr_job_id VARCHAR(255),
    bacowr_response JSONB,

    -- Status
    status VARCHAR(50) DEFAULT 'draft', -- 'draft', 'published', 'archived'
    published_url TEXT,
    published_at TIMESTAMP,

    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT fk_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    CONSTRAINT fk_gap_job FOREIGN KEY (gap_job_id) REFERENCES content_gap_jobs(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_content_gap_jobs_tenant_status ON content_gap_jobs(tenant_id, status);
CREATE INDEX idx_content_gap_jobs_keyword ON content_gap_jobs(target_keyword);
CREATE INDEX idx_generated_content_tenant_status ON generated_gap_content(tenant_id, status);
CREATE INDEX idx_generated_content_gap_job ON generated_gap_content(gap_job_id);
```

---

### Frontend Components

#### ContentGapDashboard.tsx
```typescript
import { useState } from 'react';
import { useContentGapFiller } from '@/hooks/useContentGapFiller';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export function ContentGapDashboard() {
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const { analyzeGap, generateContent, analysis, isAnalyzing } = useContentGapFiller();

  const handleAnalyze = async (data: AnalyzeGapFormData) => {
    const result = await analyzeGap(data);
    setAnalysisId(result.analysisId);
  };

  const handleGenerate = async (gapIndex: number) => {
    await generateContent(analysisId, gapIndex);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">AI Content Gap Filler</h1>

      {/* Analysis Form */}
      <GapAnalysisForm onSubmit={handleAnalyze} isLoading={isAnalyzing} />

      {/* Gap Results */}
      {analysis && (
        <div className="grid gap-4">
          <Card className="p-6">
            <h2 className="text-2xl font-semibold mb-4">Identified Gaps</h2>
            <p className="text-muted-foreground mb-4">
              Found {analysis.gaps.length} content gaps. Estimated total traffic opportunity: {analysis.metadata.estimatedTotalTraffic.toLocaleString()}/month
            </p>

            {analysis.gaps.map((gap, index) => (
              <Card key={index} className="p-4 mb-3">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-medium">{gap.topic}</h3>
                    <p className="text-sm text-muted-foreground">
                      Estimated traffic: {gap.estimatedTraffic.toLocaleString()}/month
                    </p>
                  </div>
                  <Badge variant={gap.priority === 'high' ? 'destructive' : gap.priority === 'medium' ? 'default' : 'secondary'}>
                    {gap.priority} priority
                  </Badge>
                </div>

                <div className="space-y-2 mb-3">
                  <div>
                    <span className="text-sm font-medium">Gap Score: </span>
                    <Progress value={gap.coverage.gapScore * 100} className="w-32 inline-block" />
                    <span className="ml-2 text-sm">{Math.round(gap.coverage.gapScore * 100)}%</span>
                  </div>

                  <div>
                    <span className="text-sm font-medium">Keywords: </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {gap.keywords.slice(0, 5).map(kw => (
                        <Badge key={kw} variant="outline" className="text-xs">{kw}</Badge>
                      ))}
                      {gap.keywords.length > 5 && (
                        <Badge variant="outline" className="text-xs">+{gap.keywords.length - 5} more</Badge>
                      )}
                    </div>
                  </div>
                </div>

                <Button onClick={() => handleGenerate(index)} size="sm">
                  Generate Article
                </Button>
              </Card>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
```

---

### Testing Strategy

#### Unit Tests
```typescript
describe('ContentGapFillerService', () => {
  it('should identify gaps correctly', async () => {
    const yourAnalysis = createMockAnalysis(['topic1', 'topic2']);
    const competitorAnalyses = [
      createMockAnalysis(['topic1', 'topic2', 'topic3']),
      createMockAnalysis(['topic1', 'topic3', 'topic4']),
    ];

    const gaps = await service.identifyGaps(yourAnalysis, competitorAnalyses);

    expect(gaps).toHaveLength(2); // topic3 and topic4
    expect(gaps[0].topic).toBe('topic3'); // Higher gap score
  });

  it('should calculate SEO score correctly', () => {
    const content = 'Sample content with keywords...';
    const gap = createMockGap();

    const score = service.calculateSeoScore(content, gap);

    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
```

#### Integration Tests
```typescript
describe('ContentGapFillerController (e2e)', () => {
  it('POST /content-gap-filler/analyze should analyze gaps', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/content-gap-filler/analyze')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        targetUrl: 'https://example.com/article',
        targetKeyword: 'seo strategies',
        topN: 5,
      })
      .expect(201);

    expect(response.body).toHaveProperty('analysisId');
    expect(response.body.gaps).toBeInstanceOf(Array);
  });
});
```

---

### Performance Considerations

**Caching Strategy:**
- SERP results: 24 hours (Redis)
- Competitor content: 7 days (Redis)
- SEI-X analyses: 7 days (Redis)

**Rate Limiting:**
- Starter Plan: 10 analyses/hour
- Professional Plan: 50 analyses/hour
- Agency Plan: Unlimited

**Cost Per Analysis:**
- DataForSEO SERP: $0.10
- SEI-X analysis: $0 (internal)
- BACOWR generation: $0.10-0.50 (depending on model)
- **Total:** ~$0.20-0.60 per gap analysis + $0.10-0.50 per content generation

---

### Success Metrics

**Technical:**
- Analysis completion time: <30 seconds (p95)
- Content generation time: <60 seconds (p95)
- Gap identification accuracy: >85% (validated by SEO experts)
- SEO score correlation with ranking: >0.7

**Business:**
- Feature adoption: >40% of Professional+ users within 3 months
- Content publication rate: >60% of generated content published
- User satisfaction: NPS >50 for this feature
- Revenue attribution: $100K+ MRR from upgrades driven by this feature

---

## Feature #2: Semantic Content Refresh Optimizer

### Executive Summary
Proactively detect "semantic drift" when your content no longer matches current SERP intent, then auto-generate refresh instructions before rankings drop.

**Market Gap:** Competitors (Ahrefs, SEMrush) show you drops AFTER they happen. We'll predict and prevent them.

**Technical Complexity:** ⭐⭐⭐⭐ (Medium-High)
**Implementation Time:** 2-3 weeks
**Dependencies:** SEI-X (intent detection), BACOWR (refresh suggestions), Rank tracking data

---

### Architecture

```
┌────────────────────────────────────────────────────────────┐
│  Cron Job (Daily)                                           │
│  SemanticDriftDetectorCron                                  │
│    1. Fetch all tracked pages (with rankings)               │
│    2. Fetch current SERP (top 10) for each keyword          │
│    3. Run SEI-X analysis on SERP                            │
│    4. Compare with historical intent                        │
│    5. Alert if drift detected (>0.3 change)                 │
└──────────────────┬─────────────────────────────────────────┘
                   │
┌──────────────────┴─────────────────────────────────────────┐
│  Backend Service: SemanticRefreshService                    │
│                                                             │
│  Methods:                                                   │
│    - detectDrift(page, keyword)                            │
│    - generateRefreshInstructions(drift)                    │
│    - applyAutoRefresh(page, instructions)                  │
└──────────────────┬─────────────────────────────────────────┘
                   │
    ┌──────────────┼──────────────┐
    ↓              ↓              ↓
┌─────────┐  ┌──────────┐  ┌──────────┐
│ SEI-X   │  │ BACOWR   │  │ TimescaleDB│
│ (intent)│  │ (refresh)│  │ (time-series)│
└─────────┘  └──────────┘  └──────────┘
```

---

### Workflow

#### Step 1: Historical Intent Tracking
**Database Schema:**
```sql
CREATE TABLE serp_intent_history (
    id UUID PRIMARY KEY,
    tenant_id UUID NOT NULL,
    keyword_id UUID NOT NULL,
    snapshot_date DATE NOT NULL,

    -- SERP Data
    serp_top10 JSONB NOT NULL, -- Top 10 URLs with titles, meta

    -- SEI-X Analysis
    dominant_intent VARCHAR(50), -- 'informational', 'commercial', 'transactional', 'navigational'
    intent_confidence DECIMAL(3,2), -- 0-1
    page_archetypes JSONB, -- ['listicle', 'guide', 'comparison']
    key_entities JSONB, -- Entities found in top 10
    key_topics JSONB, -- Topics extracted by SEI-X

    -- Semantic Embedding (for similarity calculation)
    semantic_embedding VECTOR(768), -- pgvector extension

    created_at TIMESTAMP DEFAULT NOW(),

    CONSTRAINT unique_keyword_date UNIQUE (keyword_id, snapshot_date)
);

-- Enable pgvector for semantic similarity
CREATE EXTENSION vector;
CREATE INDEX ON serp_intent_history USING ivfflat (semantic_embedding vector_cosine_ops);
```

#### Step 2: Daily Drift Detection
**Cron Job (runs daily at 2 AM):**
```typescript
@Cron('0 2 * * *') // Daily at 2 AM
async detectSemanticDrift() {
  const trackedKeywords = await this.rankingService.findAllTrackedKeywords();

  for (const keyword of trackedKeywords) {
    try {
      // Fetch current SERP
      const currentSerp = await this.dataForSeoService.getOrganicResults({
        keyword: keyword.keyword,
        location_name: keyword.location,
      });

      // Analyze current intent with SEI-X
      const currentIntent = await this.analyzeCurrentIntent(currentSerp);

      // Get historical intent (7 days ago)
      const historicalIntent = await this.getHistoricalIntent(keyword.id, 7);

      if (!historicalIntent) {
        // First time tracking, save baseline
        await this.saveIntentSnapshot(keyword.id, currentIntent);
        continue;
      }

      // Calculate semantic drift
      const drift = await this.calculateDrift(currentIntent, historicalIntent);

      if (drift.score > 0.3) {
        // Significant drift detected!
        await this.alertSemanticDrift(keyword, drift);
        await this.generateRefreshInstructions(keyword, drift);
      }

      // Save current snapshot
      await this.saveIntentSnapshot(keyword.id, currentIntent);

    } catch (error) {
      this.logger.error(`Drift detection failed for keyword ${keyword.keyword}: ${error.message}`);
    }
  }
}
```

#### Step 3: Drift Calculation
**Algorithm:**
```typescript
interface DriftAnalysis {
  score: number; // 0-1 (0 = no drift, 1 = complete shift)
  intentChanged: boolean; // Did primary intent change?
  archetypeChanged: boolean; // Did dominant page type change?
  entityDrift: number; // How many new entities appeared?
  topicDrift: number; // How many topics changed?
  recommendations: string[];
}

async calculateDrift(
  current: IntentSnapshot,
  historical: IntentSnapshot
): Promise<DriftAnalysis> {
  let driftScore = 0;
  const recommendations = [];

  // 1. Intent change (40% weight)
  const intentChanged = current.dominant_intent !== historical.dominant_intent;
  if (intentChanged) {
    driftScore += 0.4;
    recommendations.push(
      `SERP intent shifted from ${historical.dominant_intent} to ${current.dominant_intent}. Rewrite content to match new intent.`
    );
  }

  // 2. Archetype change (30% weight)
  const currentArchetype = current.page_archetypes[0];
  const historicalArchetype = historical.page_archetypes[0];
  const archetypeChanged = currentArchetype !== historicalArchetype;
  if (archetypeChanged) {
    driftScore += 0.3;
    recommendations.push(
      `SERP now favors ${currentArchetype} format (was ${historicalArchetype}). Restructure your content.`
    );
  }

  // 3. Entity drift (15% weight)
  const newEntities = current.key_entities.filter(
    e => !historical.key_entities.includes(e)
  );
  const entityDriftRatio = newEntities.length / current.key_entities.length;
  driftScore += entityDriftRatio * 0.15;
  if (entityDriftRatio > 0.3) {
    recommendations.push(
      `${newEntities.length} new entities now prevalent in SERP: ${newEntities.slice(0, 3).join(', ')}. Add these to your content.`
    );
  }

  // 4. Topic drift (15% weight)
  const newTopics = current.key_topics.filter(
    t => !historical.key_topics.includes(t)
  );
  const topicDriftRatio = newTopics.length / current.key_topics.length;
  driftScore += topicDriftRatio * 0.15;
  if (topicDriftRatio > 0.3) {
    recommendations.push(
      `${newTopics.length} new topics emerged: ${newTopics.slice(0, 3).join(', ')}. Create new sections covering these.`
    );
  }

  return {
    score: driftScore,
    intentChanged,
    archetypeChanged,
    entityDrift: entityDriftRatio,
    topicDrift: topicDriftRatio,
    recommendations,
  };
}
```

#### Step 4: Generate Refresh Instructions (BACOWR)
```typescript
async generateRefreshInstructions(
  keyword: Keyword,
  drift: DriftAnalysis
): Promise<RefreshInstructions> {
  // Fetch current page content
  const currentContent = await this.fetchPageContent(keyword.url);

  // Analyze with SEI-X
  const contentAnalysis = await this.seiXService.extractKeywords({
    text: currentContent,
    transformer: 'seo',
  });

  // Generate refresh instructions with BACOWR
  const bacowrResponse = await this.bacowrService.generateContent({
    targetUrl: keyword.url,
    targetKeyword: keyword.keyword,
    contentType: 'refresh_instructions',
    customInstructions: `
      TASK: Generate specific content refresh instructions.

      CURRENT SITUATION:
      - Page: ${keyword.url}
      - Keyword: ${keyword.keyword}
      - Current intent: ${drift.current.dominant_intent}
      - Historical intent: ${drift.historical.dominant_intent}
      - Drift score: ${drift.score}

      CHANGES DETECTED:
      ${drift.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}

      CURRENT CONTENT ANALYSIS:
      - Topics covered: ${contentAnalysis.keywords.slice(0, 10).map(k => k.text).join(', ')}
      - Entities mentioned: ${contentAnalysis.keywords.filter(k => k.type === 'entity').map(k => k.text).join(', ')}

      OUTPUT REQUIRED:
      Generate a detailed content refresh plan with:
      1. Sections to ADD (new topics/entities)
      2. Sections to UPDATE (outdated information)
      3. Sections to REMOVE (no longer relevant)
      4. New H2/H3 headings to include
      5. Exact LSI keywords to add
      6. New examples/case studies to include
      7. Structural changes (e.g., convert to listicle)

      Be specific and actionable.
    `,
  });

  return {
    keyword_id: keyword.id,
    drift_score: drift.score,
    instructions: bacowrResponse.content,
    auto_applicable: drift.score < 0.5, // Only auto-apply minor refreshes
    estimated_effort_hours: this.estimateEffort(drift),
    created_at: new Date(),
  };
}
```

#### Step 5: Auto-Refresh (Optional)
For minor drifts (score < 0.5), offer to auto-refresh:
```typescript
async autoRefresh(page: Page, instructions: RefreshInstructions): Promise<string> {
  // Generate updated content sections with BACOWR
  const updatedSections = await this.bacowrService.generateContent({
    targetUrl: page.url,
    targetKeyword: page.keyword,
    contentType: 'article_sections',
    customInstructions: `
      Based on these refresh instructions:
      ${instructions.instructions}

      Generate ONLY the new/updated sections (not the full article).
      Format as Markdown with clear H2/H3 headings.
    `,
  });

  // Return for manual review (don't auto-publish)
  return updatedSections.content;
}
```

---

### API Endpoints

```
GET /api/v1/semantic-refresh/drift-alerts
POST /api/v1/semantic-refresh/analyze/{keyword_id}
POST /api/v1/semantic-refresh/generate-instructions/{keyword_id}
POST /api/v1/semantic-refresh/auto-refresh/{keyword_id}
GET /api/v1/semantic-refresh/history/{keyword_id}
```

---

### Frontend: Drift Alert Dashboard

```typescript
export function SemanticDriftDashboard() {
  const { driftAlerts, isLoading } = useSemanticDrift();

  return (
    <div>
      <h1>Semantic Drift Alerts</h1>
      <p>Pages where content no longer matches SERP intent</p>

      {driftAlerts.map(alert => (
        <Card key={alert.id} className="p-4 mb-3">
          <div className="flex justify-between">
            <div>
              <h3>{alert.keyword}</h3>
              <p className="text-sm text-muted-foreground">{alert.url}</p>
            </div>
            <Badge variant="destructive">
              Drift: {Math.round(alert.drift_score * 100)}%
            </Badge>
          </div>

          <div className="mt-3 space-y-1">
            <h4 className="font-medium">Detected Changes:</h4>
            <ul className="list-disc list-inside text-sm">
              {alert.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>

          <div className="mt-3 flex gap-2">
            <Button onClick={() => viewInstructions(alert.id)}>
              View Refresh Instructions
            </Button>
            {alert.auto_applicable && (
              <Button variant="outline" onClick={() => autoRefresh(alert.id)}>
                Auto-Refresh
              </Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
```

---

## Remaining Features (Abbreviated Specs)

Due to length, I'll provide condensed specs for the remaining 6 priority features. Let me know if you want any expanded to full detail.

---

## Feature #3: Intent-Adaptive Content Generator

**Core Innovation:** Auto-detect if keyword needs listicle, guide, comparison, or review format based on SERP

**Key Components:**
- SERP pattern analyzer (SEI-X)
- Template generator (BACOWR with format-specific prompts)
- 12 content templates (listicle, guide, comparison, review, case study, etc.)

**API:**
- `POST /api/v1/intent-content/detect-format` → Returns recommended format
- `POST /api/v1/intent-content/generate` → Generates format-specific content

---

## Feature #4: Content-to-Backlink Bridge Finder

**Core Innovation:** Analyze YOUR content library and find natural link opportunities using BACOWR bridge analysis

**Key Components:**
- Content library scanner
- BACOWR bridge type detector (strong/pivot/wrapper)
- Outreach template generator
- CRM integration (track outreach campaigns)

**API:**
- `POST /api/v1/bridge-finder/analyze-content/{content_id}` → Find opportunities
- `POST /api/v1/bridge-finder/generate-outreach/{opportunity_id}` → Create pitch

---

## Feature #6: SERP Intent Shift Detector

**Core Innovation:** Track intent changes over time and alert BEFORE rankings drop

**Key Components:**
- Daily SERP snapshot cron job
- Time-series database (TimescaleDB)
- SEI-X intent classification
- Alert system (email/Slack/webhook)

**API:**
- `GET /api/v1/intent-shift/alerts` → Recent shifts
- `GET /api/v1/intent-shift/history/{keyword_id}` → Intent timeline

---

## Feature #10: Link Opportunity Score (LOS)

**Core Innovation:** ML model predicts link placement probability using bridge analysis + historical data

**Key Components:**
- BACOWR bridge analyzer
- XGBoost ML model (trained on 10K+ link campaigns)
- Feature engineering (semantic similarity, DA, traffic, past success rate)
- Scoring endpoint

**API:**
- `POST /api/v1/link-opportunity/score` → Calculate LOS for target domain
- `POST /api/v1/link-opportunity/batch-score` → Score 100+ targets

**Model Features:**
- Bridge type (strong=0.8, pivot=0.5, wrapper=0.3)
- SEI-X similarity score
- Domain authority
- Estimated traffic
- Historical acceptance rate for similar opportunities

---

## Feature #13: Multi-Language Intent Alignment

**Core Innovation:** SEI-X 11-language support enables cross-market intent analysis

**Key Components:**
- Multi-language SERP fetcher (DataForSEO supports 170+ countries)
- SEI-X analysis per language (11 languages supported)
- Intent comparison across markets
- BACOWR localized content generation

**API:**
- `POST /api/v1/multilang/analyze-intent` → Compare intent across languages
- `POST /api/v1/multilang/generate-localized` → Generate adapted content

**Example Use Case:**
```
Keyword: "best credit card"
- US (en): Commercial → Comparison tables
- Sweden (sv): Informational → Educational guides
- Germany (de): Commercial → Cashback focus

→ Generate 3 different content versions, each optimized for local intent
```

---

## Feature #15: AI-Powered SEO Strategy Generator

**Core Innovation:** Full-site audit + competitor analysis + 12-month roadmap generation

**Key Components:**
- Complete site crawler
- SEI-X semantic analysis (all pages)
- Competitor analysis (top 5 competitors)
- Opportunity prioritization matrix
- GPT-4-powered strategy document generation

**API:**
- `POST /api/v1/strategy/generate` → Start strategy generation (async job)
- `GET /api/v1/strategy/status/{job_id}` → Check progress
- `GET /api/v1/strategy/download/{job_id}` → Download PDF

**Output:** 20-50 page PDF with:
1. Executive summary
2. Current state analysis
3. Competitor benchmarking
4. Opportunity matrix (traffic potential vs. difficulty)
5. 12-month roadmap (monthly milestones)
6. Specific action items (with expected ROI)
7. Budget recommendations

**Pricing:** $500-1000 per strategy generation (agencies charge $5K-50K for this manually)

---

## Implementation Roadmap

### Month 1-2: Phase 1 (AI Content Intelligence)
- ✅ Feature #1: AI Content Gap Filler (2 weeks)
- ✅ Feature #2: Semantic Content Refresh (2 weeks)
- ✅ Feature #3: Intent-Adaptive Generator (1 week)

**Deliverables:**
- 3 new backend modules
- Frontend dashboard for content generation
- Integration tests + documentation
- Beta launch with 10 agencies

---

### Month 3-4: Phase 2 (Link Intelligence)
- Feature #10: Link Opportunity Score (2 weeks)
- Feature #4: Content-to-Backlink Bridge (2 weeks)
- ML model training (1 week)

**Deliverables:**
- LOS scoring engine
- Link opportunity dashboard
- Outreach campaign manager
- ML model v1 (trained on historical data)

---

### Month 5-6: Phase 3 (Semantic SEO)
- Feature #6: SERP Intent Shift Detector (2 weeks)
- Infrastructure: TimescaleDB setup (1 week)
- Alert system (email/Slack/webhook) (1 week)

**Deliverables:**
- Intent shift detection system
- Drift alert dashboard
- Historical intent timeline visualization

---

### Month 7-8: Phase 4 (Global SEO)
- Feature #13: Multi-Language Intent (2 weeks)
- Localized content generation (1 week)
- Multi-market dashboard (1 week)

**Deliverables:**
- Cross-language intent analyzer
- Localized content generator
- Market comparison dashboard

---

### Month 9+: Phase 5 (Strategic AI)
- Feature #15: AI Strategy Generator (3 weeks)
- PDF report generation (1 week)
- Executive dashboards (1 week)

**Deliverables:**
- Full-site audit engine
- AI strategy document generator
- Premium feature (high-ticket pricing)

---

## Success Criteria

### Technical
- API response time: <500ms (p95) for all endpoints
- Content generation time: <60s (p95)
- Drift detection accuracy: >90%
- SEO score correlation: >0.7 with actual rankings

### Business
- Feature adoption: >60% of Professional+ users
- Content publication rate: >70% of AI-generated content published
- Customer retention: >92% annually
- NPS score: >55

### Revenue
- MRR growth: 25% month-over-month
- ARPA: $1,500/month (up from $999)
- LTV: >$60,000
- Churn reduction: <3% monthly

---

## Conclusion

These **8 priority features** represent the future of SEO intelligence:
1. ✅ Built on proven technology (BACOWR + SEI-X)
2. ✅ Unique in the market (no direct competitors)
3. ✅ High-value for customers (justify premium pricing)
4. ✅ Leverages existing infrastructure (11 backend modules)
5. ✅ Scalable architecture (microservices + async jobs)

**Next Steps:**
1. Validate Feature #1 with 5 beta customers
2. Build MVP in 2-3 weeks
3. Iterate based on feedback
4. Roll out Phase 1 features to all users

---

**Ready to start implementation!** 🚀

Would you like me to expand any specific feature into a full technical specification?
