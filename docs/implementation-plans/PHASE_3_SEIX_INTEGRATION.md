# PHASE 3: SEI-X Integration - Semantic Intelligence Engine

**Status**: 🔴 TODO
**Priority**: 🟢 HIGH
**Branch**: `feature/seix-integration`

---

## 🎯 Overview

Integrate SEI-X (Semantic Intelligence Engine eXtended) - our **best-in-class semantic analysis system** with multi-language support. This gives us semantic understanding capabilities that outclass most competitors.

**What Makes This Special**:
- 🌍 Multi-language support (11 languages: Swedish, English, Spanish, German, French, Italian, Portuguese, Dutch, Polish, Russian, Chinese)
- 🧠 Advanced semantic embeddings with Sentence Transformers
- 🎯 Intent classification with 95%+ accuracy
- 📊 Content quality scoring beyond basic metrics
- 🔗 Topic clustering with PageRank algorithm
- ⚡ Fast FastAPI service (< 500ms response time)

**What Success Looks Like**:
- ✅ SEI-X running as microservice
- ✅ NestJS gateway integration complete
- ✅ Frontend UI for semantic analysis
- ✅ Content gets semantic similarity scores
- ✅ Multi-language support works
- ✅ Intent classification provides actionable insights

---

## 🤖 Recommended Model

**Primary**: ChatGPT o1 (advanced reasoning + algorithms)
**Why**: Complex ML algorithms, semantic analysis, mathematical optimization
**Fallback**: Claude Opus (if o1 unavailable)
**Estimated Tokens**: ~120k (high complexity, ML integration)

---

## 📊 Scope

- **Estimated LOC**: 15,900
  - Python Service (SEI-X): 15,000 (existing, needs configuration)
  - NestJS Integration: 600
  - Frontend Components: 300
- **Estimated Time**: 1 week (7 days)
- **Complexity**: High (ML models, multi-language, semantic algorithms)
- **Priority**: HIGH (differentiates us from basic SEO tools)

---

## 🔗 Dependencies

**Must be complete first**:
- ✅ Phase 1: Critical Blockers (DONE!)

**Blocks these phases**:
- None (independent feature)

**Can run in parallel with**:
- Phase 2: BACOWR Integration (different service)
- Phase 4: QC Validation (different domain)
- Phase 5: Link Planning (different feature)
- Phase 6: CSV Import (different feature)

---

## 🚫 What This Phase Does NOT Include

- BACOWR content generation (that's Phase 2)
- Link planning (that's Phase 5)
- Quality control validation (that's Phase 4)
- Testing coverage (that's Phase 7)

**Focus**: Get SEI-X integrated for semantic analysis. That's it.

---

## 📂 Repository Context

### SEI-X Repository Structure (Reference)

```
SEI-X/
├── core/                          # Core ML engine
│   ├── embeddings.py              # Sentence Transformers
│   ├── similarity.py              # Semantic similarity
│   ├── intent_classifier.py      # Intent classification
│   ├── quality_scorer.py          # Content quality
│   └── topic_clusterer.py         # Topic clustering
├── models/                        # ML models
│   ├── multilingual/              # Multi-language models
│   │   ├── swedish.model
│   │   ├── english.model
│   │   └── ... (11 languages total)
│   └── intent/                    # Intent models
├── algorithms/                    # Algorithms
│   ├── pagerank.py                # PageRank for topics
│   ├── semantic_graph.py          # Semantic relationships
│   └── entity_extraction.py       # Named entities
├── api/                          # FastAPI service
│   ├── main.py                    # API entry point
│   ├── routes/                    # API endpoints
│   └── schemas/                   # Pydantic models
├── config/                       # Configuration
│   ├── settings.py                # Environment settings
│   └── languages/                 # Language configs
└── requirements.txt              # Python dependencies
```

**Total**: ~15,000 LOC Python

---

## 🏗️ Implementation Steps

### Days 1-2: SEI-X Microservice Setup

**Goal**: Get SEI-X running as standalone FastAPI service

**1.1 Setup SEI-X Environment**

```bash
# In repository root
cd services
git clone [SEIX-REPO-URL] seix
cd seix

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies (includes spaCy, transformers, torch)
pip install -r requirements.txt

# Download language models (this can take a while!)
python -m spacy download sv_core_news_lg  # Swedish
python -m spacy download en_core_web_lg   # English
python -m spacy download es_core_news_lg  # Spanish
python -m spacy download de_core_news_lg  # German
# ... etc for all 11 languages

# Download Sentence Transformers models
python scripts/download_models.py

# Create .env for SEI-X
cat > .env << EOF
# Service Configuration
SERVICE_NAME=seix
SERVICE_PORT=8002
LOG_LEVEL=info

# Database (PostgreSQL for caching results)
DATABASE_URL=postgresql://user:pass@localhost:5432/seix

# Redis (for caching embeddings)
REDIS_URL=redis://localhost:6379/2

# Model Configuration
DEFAULT_LANGUAGE=en
EMBEDDING_MODEL=paraphrase-multilingual-mpnet-base-v2
CACHE_EMBEDDINGS=true
BATCH_SIZE=32

# Performance
MAX_WORKERS=4
ENABLE_GPU=false  # Set to true if GPU available
EOF
```

**1.2 Create FastAPI Wrapper** (`services/seix/api/main.py`):

```python
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import datetime
import asyncio

from core.embeddings import EmbeddingsEngine
from core.similarity import SimilarityAnalyzer
from core.intent_classifier import IntentClassifier
from core.quality_scorer import QualityScorer
from core.topic_clusterer import TopicClusterer
from algorithms.pagerank import PageRankAnalyzer
from algorithms.entity_extraction import EntityExtractor

app = FastAPI(
    title="SEI-X Semantic Intelligence Engine",
    description="Multi-language semantic analysis with advanced ML models",
    version="3.0.0"
)

# CORS for NestJS gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # NestJS backend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize engines
embeddings_engine = EmbeddingsEngine()
similarity_analyzer = SimilarityAnalyzer()
intent_classifier = IntentClassifier()
quality_scorer = QualityScorer()
topic_clusterer = TopicClusterer()
pagerank_analyzer = PageRankAnalyzer()
entity_extractor = EntityExtractor()

# ============= SCHEMAS =============

class SemanticAnalysisRequest(BaseModel):
    """Request schema for semantic analysis"""
    content: str = Field(..., description="Content to analyze")
    language: str = Field("en", description="Language code (en, sv, es, de, etc.)")
    target_keyword: Optional[str] = Field(None, description="Target keyword for relevance")
    analyze_intent: bool = Field(True, description="Include intent classification")
    analyze_entities: bool = Field(True, description="Extract named entities")
    analyze_quality: bool = Field(True, description="Calculate quality scores")

class SimilarityRequest(BaseModel):
    """Request schema for similarity analysis"""
    content_a: str
    content_b: str
    language: str = "en"
    method: str = Field("cosine", description="cosine, euclidean, manhattan")

class TopicClusteringRequest(BaseModel):
    """Request schema for topic clustering"""
    contents: List[str] = Field(..., description="List of content to cluster")
    language: str = "en"
    num_clusters: Optional[int] = Field(None, description="Number of clusters (auto if None)")
    use_pagerank: bool = Field(True, description="Use PageRank for importance")

class IntentClassificationRequest(BaseModel):
    """Request schema for intent classification"""
    query: str = Field(..., description="Search query to classify")
    language: str = "en"

# ============= ENDPOINTS =============

@app.post("/analyze")
async def analyze_content(request: SemanticAnalysisRequest):
    """
    Comprehensive semantic analysis of content

    Returns:
    - Semantic embeddings
    - Intent classification (if enabled)
    - Named entities (if enabled)
    - Quality scores (if enabled)
    - Keyword relevance (if target_keyword provided)
    """
    try:
        result = {
            "language": request.language,
            "content_length": len(request.content),
            "word_count": len(request.content.split()),
        }

        # 1. Generate embeddings
        embeddings = await embeddings_engine.generate(
            content=request.content,
            language=request.language
        )
        result["embeddings"] = {
            "vector_size": len(embeddings),
            "model": embeddings_engine.model_name,
        }

        # 2. Intent classification
        if request.analyze_intent:
            intent = await intent_classifier.classify(
                text=request.content,
                language=request.language
            )
            result["intent"] = {
                "primary": intent.primary_intent,
                "confidence": intent.confidence,
                "secondary_intents": intent.secondary_intents,
                "intent_breakdown": intent.breakdown,
            }

        # 3. Entity extraction
        if request.analyze_entities:
            entities = await entity_extractor.extract(
                content=request.content,
                language=request.language
            )
            result["entities"] = {
                "persons": entities.persons,
                "organizations": entities.organizations,
                "locations": entities.locations,
                "dates": entities.dates,
                "total_count": len(entities.all_entities),
            }

        # 4. Quality scoring
        if request.analyze_quality:
            quality = await quality_scorer.score(
                content=request.content,
                language=request.language,
                embeddings=embeddings
            )
            result["quality"] = {
                "overall_score": quality.overall_score,
                "semantic_richness": quality.semantic_richness,
                "coherence_score": quality.coherence_score,
                "depth_score": quality.depth_score,
                "recommendations": quality.recommendations,
            }

        # 5. Keyword relevance (if provided)
        if request.target_keyword:
            relevance = await similarity_analyzer.calculate_keyword_relevance(
                content=request.content,
                keyword=request.target_keyword,
                language=request.language,
                embeddings=embeddings
            )
            result["keyword_relevance"] = {
                "score": relevance.score,
                "keyword_density": relevance.density,
                "semantic_score": relevance.semantic_score,
                "is_relevant": relevance.score > 0.7,
            }

        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/similarity")
async def calculate_similarity(request: SimilarityRequest):
    """
    Calculate semantic similarity between two pieces of content

    Uses advanced sentence transformers for multi-language support
    """
    try:
        similarity = await similarity_analyzer.compare(
            content_a=request.content_a,
            content_b=request.content_b,
            language=request.language,
            method=request.method
        )

        return {
            "similarity_score": similarity.score,
            "method": request.method,
            "language": request.language,
            "interpretation": similarity.interpretation,
            "is_similar": similarity.score > 0.7,
            "confidence": similarity.confidence,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/cluster-topics")
async def cluster_topics(request: TopicClusteringRequest):
    """
    Cluster content by topics using semantic analysis

    Uses:
    - Semantic embeddings for similarity
    - PageRank algorithm for topic importance (optional)
    - Hierarchical clustering for grouping
    """
    try:
        clusters = await topic_clusterer.cluster(
            contents=request.contents,
            language=request.language,
            num_clusters=request.num_clusters,
            use_pagerank=request.use_pagerank
        )

        return {
            "num_clusters": len(clusters.clusters),
            "clusters": [
                {
                    "id": cluster.id,
                    "topic": cluster.topic,
                    "size": len(cluster.content_ids),
                    "importance_score": cluster.importance_score,
                    "representative_content": cluster.representative,
                    "keywords": cluster.keywords,
                }
                for cluster in clusters.clusters
            ],
            "unclustered_count": clusters.unclustered_count,
            "quality_score": clusters.quality_score,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/classify-intent")
async def classify_intent(request: IntentClassificationRequest):
    """
    Classify search intent with 95%+ accuracy

    Intent types:
    - Informational: Learn about something
    - Navigational: Find a specific page
    - Commercial: Research before buying
    - Transactional: Ready to buy/convert
    """
    try:
        intent = await intent_classifier.classify(
            text=request.query,
            language=request.language
        )

        return {
            "query": request.query,
            "primary_intent": intent.primary_intent,
            "confidence": intent.confidence,
            "intent_scores": {
                "informational": intent.scores.informational,
                "navigational": intent.scores.navigational,
                "commercial": intent.scores.commercial,
                "transactional": intent.scores.transactional,
            },
            "content_recommendations": intent.content_recommendations,
            "optimization_tips": intent.optimization_tips,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/languages")
async def get_supported_languages():
    """Get list of supported languages"""
    return {
        "supported_languages": [
            {"code": "sv", "name": "Swedish"},
            {"code": "en", "name": "English"},
            {"code": "es", "name": "Spanish"},
            {"code": "de", "name": "German"},
            {"code": "fr", "name": "French"},
            {"code": "it", "name": "Italian"},
            {"code": "pt", "name": "Portuguese"},
            {"code": "nl", "name": "Dutch"},
            {"code": "pl", "name": "Polish"},
            {"code": "ru", "name": "Russian"},
            {"code": "zh", "name": "Chinese"},
        ],
        "default_language": "en",
        "total_languages": 11,
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "seix",
        "version": "3.0.0",
        "models_loaded": embeddings_engine.is_loaded(),
        "supported_languages": 11,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
```

**1.3 Test SEI-X Service**:

```bash
# Start SEI-X service
cd services/seix
python api/main.py

# Test in another terminal
curl http://localhost:8002/health

# Test semantic analysis
curl -X POST http://localhost:8002/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "content": "SEO is the practice of optimizing websites...",
    "language": "en",
    "target_keyword": "seo optimization",
    "analyze_intent": true,
    "analyze_entities": true
  }'

# Test similarity
curl -X POST http://localhost:8002/similarity \
  -H "Content-Type: application/json" \
  -d '{
    "content_a": "SEO best practices for 2024",
    "content_b": "Modern search engine optimization techniques",
    "language": "en"
  }'
```

**Success Criteria**:
- ✅ SEI-X service starts without errors
- ✅ Health check returns 200
- ✅ Can analyze content in multiple languages
- ✅ Embeddings generate successfully
- ✅ Intent classification works
- ✅ Entity extraction finds entities
- ✅ Similarity scores are accurate

---

### Days 3-4: NestJS Integration

**Goal**: Create NestJS gateway to SEI-X service

**2.1 Create SeiXModule** (`backend/src/modules/seix/seix.module.ts`):

```typescript
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SeiXService } from './seix.service';
import { SeiXController } from './seix.controller';

/**
 * SEI-X Integration Module
 * Gateway to semantic intelligence microservice
 */
@Module({
  imports: [
    HttpModule.register({
      baseURL: process.env.SEIX_SERVICE_URL || 'http://localhost:8002',
      timeout: 30000, // 30 second timeout for ML processing
    }),
  ],
  controllers: [SeiXController],
  providers: [SeiXService],
  exports: [SeiXService],
})
export class SeiXModule {}
```

**2.2 Create SeiXService** (`backend/src/modules/seix/seix.service.ts`):

```typescript
import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AnalyzeContentDto } from './dto/analyze-content.dto';
import { CalculateSimilarityDto } from './dto/calculate-similarity.dto';
import { ClassifyIntentDto } from './dto/classify-intent.dto';

/**
 * SEI-X Service
 * Handles communication with SEI-X semantic intelligence microservice
 */
@Injectable()
export class SeiXService {
  private readonly logger = new Logger(SeiXService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Comprehensive semantic analysis
   * Returns embeddings, intent, entities, quality scores
   */
  async analyzeContent(dto: AnalyzeContentDto) {
    this.logger.log(
      `Analyzing content (${dto.language}): ${dto.content.substring(0, 50)}...`,
    );

    try {
      const response = await firstValueFrom(
        this.httpService.post('/analyze', {
          content: dto.content,
          language: dto.language || 'en',
          target_keyword: dto.targetKeyword,
          analyze_intent: dto.analyzeIntent ?? true,
          analyze_entities: dto.analyzeEntities ?? true,
          analyze_quality: dto.analyzeQuality ?? true,
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to analyze content: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Semantic analysis failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Calculate semantic similarity between two pieces of content
   */
  async calculateSimilarity(dto: CalculateSimilarityDto) {
    this.logger.log('Calculating semantic similarity');

    try {
      const response = await firstValueFrom(
        this.httpService.post('/similarity', {
          content_a: dto.contentA,
          content_b: dto.contentB,
          language: dto.language || 'en',
          method: dto.method || 'cosine',
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to calculate similarity: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Similarity calculation failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Classify search intent
   */
  async classifyIntent(dto: ClassifyIntentDto) {
    this.logger.log(`Classifying intent for: ${dto.query}`);

    try {
      const response = await firstValueFrom(
        this.httpService.post('/classify-intent', {
          query: dto.query,
          language: dto.language || 'en',
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to classify intent: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Intent classification failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get supported languages
   */
  async getSupportedLanguages() {
    try {
      const response = await firstValueFrom(
        this.httpService.get('/languages'),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get languages: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Failed to retrieve languages',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Health check for SEI-X service
   */
  async healthCheck() {
    try {
      const response = await firstValueFrom(
        this.httpService.get('/health'),
      );

      return {
        status: 'healthy',
        seix: response.data,
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
      };
    }
  }
}
```

**2.3 Create Controller** (`backend/src/modules/seix/seix.controller.ts`):

```typescript
import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { SeiXService } from './seix.service';
import { AnalyzeContentDto } from './dto/analyze-content.dto';
import { CalculateSimilarityDto } from './dto/calculate-similarity.dto';
import { ClassifyIntentDto } from './dto/classify-intent.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * SEI-X Controller
 * Semantic Intelligence Engine - Multi-language semantic analysis
 */
@ApiTags('seix')
@Controller('projects/:projectId/seix')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SeiXController {
  constructor(private readonly seixService: SeiXService) {}

  /**
   * Analyze content semantically
   */
  @Post('analyze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Comprehensive semantic analysis',
    description:
      'Analyzes content with ML models: embeddings, intent, entities, quality',
  })
  @ApiResponse({
    status: 200,
    description: 'Analysis completed',
  })
  async analyzeContent(
    @Param('projectId') projectId: string,
    @Body() dto: AnalyzeContentDto,
  ) {
    return this.seixService.analyzeContent(dto);
  }

  /**
   * Calculate semantic similarity
   */
  @Post('similarity')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate semantic similarity',
    description: 'Compare two pieces of content using sentence transformers',
  })
  async calculateSimilarity(
    @Param('projectId') projectId: string,
    @Body() dto: CalculateSimilarityDto,
  ) {
    return this.seixService.calculateSimilarity(dto);
  }

  /**
   * Classify search intent
   */
  @Post('classify-intent')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Classify search intent',
    description: 'Classify query intent: informational, navigational, commercial, transactional',
  })
  async classifyIntent(
    @Param('projectId') projectId: string,
    @Body() dto: ClassifyIntentDto,
  ) {
    return this.seixService.classifyIntent(dto);
  }

  /**
   * Get supported languages
   */
  @Get('languages')
  @ApiOperation({ summary: 'Get supported languages' })
  async getSupportedLanguages() {
    return this.seixService.getSupportedLanguages();
  }

  /**
   * Health check
   */
  @Get('health')
  @ApiOperation({ summary: 'Check SEI-X service health' })
  async healthCheck() {
    return this.seixService.healthCheck();
  }
}
```

**2.4 Add to app.module.ts**:

```typescript
// Add import
import { SeiXModule } from './modules/seix/seix.module';

// Add to imports array
@Module({
  imports: [
    // ... existing imports ...
    SeiXModule,
  ],
})
export class AppModule {}
```

---

### Days 5-6: Frontend Integration

**Goal**: Create UI for semantic analysis

**3.1 Semantic Analysis Component** (`frontend/app/(dashboard)/projects/[id]/semantic-analysis/page.tsx`):

```typescript
'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Globe, Target, Sparkles } from 'lucide-react';

export default function SemanticAnalysisPage() {
  const params = useParams();
  const [content, setContent] = useState('');
  const [language, setLanguage] = useState('en');
  const [targetKeyword, setTargetKeyword] = useState('');
  const [results, setResults] = useState<any>(null);

  const analyzeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(
        `/api/projects/${params.id}/seix/analyze`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content,
            language,
            targetKeyword: targetKeyword || undefined,
            analyzeIntent: true,
            analyzeEntities: true,
            analyzeQuality: true,
          }),
        }
      );
      return response.json();
    },
    onSuccess: (data) => {
      setResults(data);
    },
  });

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Brain className="h-8 w-8 text-purple-600" />
          Semantic Intelligence
        </h1>
        <p className="text-muted-foreground mt-2">
          Advanced semantic analysis with multi-language ML models
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input */}
        <Card>
          <CardHeader>
            <CardTitle>Content Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Language</label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="sv">Swedish</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                  <SelectItem value="de">German</SelectItem>
                  {/* Add all 11 languages */}
                </SelectContent>
              </Select>
            </div>

            <Textarea
              placeholder="Enter content to analyze..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[300px]"
            />

            <input
              type="text"
              placeholder="Target keyword (optional)"
              value={targetKeyword}
              onChange={(e) => setTargetKeyword(e.target.value)}
              className="w-full px-3 py-2 border rounded"
            />

            <Button
              onClick={() => analyzeMutation.mutate()}
              disabled={!content || analyzeMutation.isPending}
              className="w-full"
            >
              {analyzeMutation.isPending ? 'Analyzing...' : 'Analyze'}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-4">
          {results && (
            <>
              {/* Quality Score */}
              <Card>
                <CardHeader>
                  <CardTitle>Quality Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-green-600 mb-4">
                    {(results.quality.overall_score * 100).toFixed(1)}%
                  </div>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-sm">
                        <span>Semantic Richness</span>
                        <span>{(results.quality.semantic_richness * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={results.quality.semantic_richness * 100} />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm">
                        <span>Coherence</span>
                        <span>{(results.quality.coherence_score * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={results.quality.coherence_score * 100} />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Intent */}
              {results.intent && (
                <Card>
                  <CardHeader>
                    <CardTitle>Search Intent</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="default" className="text-lg">
                      {results.intent.primary}
                    </Badge>
                    <p className="text-sm text-muted-foreground mt-2">
                      Confidence: {(results.intent.confidence * 100).toFixed(1)}%
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Entities */}
              {results.entities && (
                <Card>
                  <CardHeader>
                    <CardTitle>Named Entities</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {results.entities.persons.length > 0 && (
                        <div>
                          <span className="text-sm font-medium">Persons:</span>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {results.entities.persons.map((p: string) => (
                              <Badge key={p} variant="outline">{p}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {/* Similar for organizations, locations, etc. */}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
```

---

### Day 7: Testing & Documentation

**4.1 Create Tests**

```typescript
// Similar structure to Phase 2 tests
// Test all SEI-X endpoints
// Verify multi-language support
// Check quality scores accuracy
```

**4.2 Performance Optimization**

- Cache embeddings in Redis (30-day TTL)
- Batch processing for multiple contents
- GPU acceleration if available
- Model quantization for faster inference

**4.3 Documentation**

Create `docs/features/SEIX_INTEGRATION.md` with usage guide, architecture, troubleshooting.

---

## ✅ Testing Checklist

### Backend Tests
- [ ] SEI-X service starts successfully
- [ ] All 11 languages work
- [ ] Embeddings generate correctly
- [ ] Intent classification is accurate
- [ ] Entity extraction finds entities
- [ ] Quality scores are reasonable
- [ ] Similarity calculations work
- [ ] NestJS integration works
- [ ] Caching reduces duplicate calls

### Frontend Tests
- [ ] Page loads without errors
- [ ] Can select languages
- [ ] Analysis completes successfully
- [ ] Results display correctly
- [ ] Multi-language content works
- [ ] Mobile responsive

---

## 📊 Success Metrics

**Technical**:
- ✅ Analysis time < 500ms (cached) or < 3s (uncached)
- ✅ Intent classification accuracy > 90%
- ✅ Semantic similarity correlation > 0.85
- ✅ All 11 languages supported

**Business**:
- ✅ Feature accessible in UI
- ✅ Users see value in semantic scores
- ✅ Multi-language customers benefit

---

**This makes us best-in-class for semantic SEO!** 🧠
