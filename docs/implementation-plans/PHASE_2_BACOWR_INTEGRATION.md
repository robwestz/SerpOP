# PHASE 2: BACOWR Integration - AI-Powered Content Generation

**Status**: 🔴 TODO
**Priority**: 🔥 CRITICAL (KILLER USP!)
**Branch**: `feature/bacowr-integration`

---

## 🎯 Overview

Integrate BACOWR (Backlink Content Writer) - our **KILLER DIFFERENTIATOR** that NO competitor has. This AI-powered content generation system uses Claude API with proprietary Next-A1 Framework to create SEO-optimized backlink content that actually works.

**What Makes This Special**:
- 🤖 AI-powered content generation with Claude API
- 🎯 SERP-first approach with intent modeling
- 📊 Publisher profiling and automated targeting
- ✅ Quality scoring with preflight validation
- 💰 Premium feature ($99/mo add-on) - high margin

**What Success Looks Like**:
- ✅ BACOWR running as microservice
- ✅ NestJS gateway integration complete
- ✅ Frontend UI for content generation
- ✅ Users can generate AI backlink content in <30 seconds
- ✅ Quality scores displayed with recommendations
- ✅ Publisher profiles automatically matched

---

## 🤖 Recommended Model

**Primary**: Claude Opus (advanced reasoning)
**Why**: Complex integration with AI systems, proprietary framework, microservices architecture
**Fallback**: Claude Sonnet (if Opus unavailable)
**Estimated Tokens**: ~150k (high complexity, lots of integration code)

---

## 📊 Scope

- **Estimated LOC**: 21,500
  - Python Service (BACOWR): 20,000 (existing, needs configuration)
  - NestJS Integration: 800
  - Frontend Components: 700
- **Estimated Time**: 1-2 weeks (10-14 days)
- **Complexity**: High (microservice integration, AI systems, proprietary framework)
- **Priority**: CRITICAL (this is our competitive advantage!)

---

## 🔗 Dependencies

**Must be complete first**:
- ✅ Phase 1: Critical Blockers (DONE!)

**Blocks these phases**:
- Phase 4: QC Validation (needs BACOWR content for validation)

**Can run in parallel with**:
- Phase 3: SEI-X Integration (different service)
- Phase 5: Link Planning (different domain)
- Phase 6: CSV Import (different feature)

---

## 🚫 What This Phase Does NOT Include

- SEI-X semantic analysis (that's Phase 3)
- Link planning functionality (that's Phase 5)
- Quality control validation (that's Phase 4)
- Testing coverage (that's Phase 7)

**Focus**: Get BACOWR integrated and generating AI content. Period.

---

## 📂 Repository Context

### BACOWR Repository Structure (Reference)

```
BACOWR/
├── core/                           # Core AI engine
│   ├── claude_client.py           # Claude API integration
│   ├── next_a1_framework.py       # Proprietary framework
│   ├── content_generator.py       # Main generation engine
│   ├── serp_analyzer.py           # SERP-first approach
│   └── intent_modeler.py          # Intent classification
├── publishers/                     # Publisher profiling
│   ├── profiler.py                # Publisher analysis
│   ├── matcher.py                 # Auto-matching algorithm
│   └── database.py                # Publisher database
├── validation/                     # Quality control
│   ├── preflight.py               # Preflight validation
│   ├── quality_scorer.py          # Content quality scoring
│   └── self_correction.py         # Auto-correction
├── api/                           # FastAPI service
│   ├── main.py                    # API entry point
│   ├── routes/                    # API endpoints
│   └── schemas/                   # Pydantic models
├── config/                        # Configuration
│   ├── settings.py                # Environment settings
│   └── prompts/                   # Claude prompts library
└── requirements.txt               # Python dependencies
```

**Total**: ~20,000 LOC Python

---

## 🏗️ Implementation Steps

### WEEK 1: Microservice Setup & NestJS Integration

#### Day 1-2: BACOWR Microservice Setup

**Goal**: Get BACOWR running as standalone FastAPI service

**1.1 Setup BACOWR Environment**

```bash
# In repository root
mkdir services
cd services
git clone [BACOWR-REPO-URL] bacowr
cd bacowr

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env for BACOWR
cat > .env << EOF
# Claude API
ANTHROPIC_API_KEY=your_key_here
CLAUDE_MODEL=claude-3-opus-20240229

# Service Configuration
SERVICE_NAME=bacowr
SERVICE_PORT=8001
LOG_LEVEL=info

# Database (PostgreSQL for publisher profiles)
DATABASE_URL=postgresql://user:pass@localhost:5432/bacowr

# Redis (for caching)
REDIS_URL=redis://localhost:6379/1

# Next-A1 Framework Settings
NEXT_A1_OPTIMIZATION_LEVEL=high
NEXT_A1_SERP_DEPTH=10
NEXT_A1_QUALITY_THRESHOLD=0.85
EOF
```

**1.2 Create FastAPI Wrapper** (`services/bacowr/api/main.py`):

```python
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import asyncio
from datetime import datetime

from core.content_generator import ContentGenerator
from core.serp_analyzer import SerpAnalyzer
from publishers.profiler import PublisherProfiler
from publishers.matcher import PublisherMatcher
from validation.quality_scorer import QualityScorer

app = FastAPI(
    title="BACOWR AI Content Generation Service",
    description="AI-powered backlink content generation with Claude API",
    version="2.0.0"
)

# CORS for NestJS gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # NestJS backend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
content_generator = ContentGenerator()
serp_analyzer = SerpAnalyzer()
publisher_profiler = PublisherProfiler()
publisher_matcher = PublisherMatcher()
quality_scorer = QualityScorer()

# ============= SCHEMAS =============

class ContentGenerationRequest(BaseModel):
    """Request schema for content generation"""
    target_url: str = Field(..., description="URL to create backlink content for")
    target_keyword: str = Field(..., description="Primary keyword to target")
    publisher_profile_id: Optional[str] = Field(None, description="Specific publisher profile")
    content_type: str = Field("article", description="article, blog_post, guest_post")
    word_count: int = Field(800, ge=300, le=3000, description="Target word count")
    tone: str = Field("professional", description="professional, casual, technical")
    include_examples: bool = Field(True, description="Include real-world examples")
    serp_optimization: bool = Field(True, description="Optimize for SERP intent")

class ContentGenerationResponse(BaseModel):
    """Response schema for generated content"""
    job_id: str
    status: str  # pending, processing, completed, failed
    content: Optional[str] = None
    quality_score: Optional[float] = None
    serp_alignment_score: Optional[float] = None
    matched_publisher: Optional[dict] = None
    recommendations: List[str] = []
    metadata: dict = {}
    generated_at: Optional[datetime] = None

class PublisherProfileRequest(BaseModel):
    """Request schema for publisher profiling"""
    domain: str
    analyze_content: bool = True
    analyze_backlinks: bool = True
    depth: int = Field(5, ge=1, le=20, description="Number of articles to analyze")

# ============= ENDPOINTS =============

@app.post("/generate", response_model=ContentGenerationResponse)
async def generate_content(
    request: ContentGenerationRequest,
    background_tasks: BackgroundTasks
):
    """
    Generate AI-powered backlink content

    This is the KILLER FEATURE! Uses Claude API + Next-A1 Framework
    to create SERP-optimized content that publishers actually want.
    """
    try:
        # Create job ID
        job_id = f"gen_{datetime.now().timestamp()}"

        # Start async generation
        background_tasks.add_task(
            _generate_content_async,
            job_id=job_id,
            request=request
        )

        return ContentGenerationResponse(
            job_id=job_id,
            status="processing",
            metadata={"started_at": datetime.now().isoformat()}
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def _generate_content_async(job_id: str, request: ContentGenerationRequest):
    """Background task for content generation"""
    try:
        # Step 1: SERP Analysis (if enabled)
        serp_data = None
        if request.serp_optimization:
            serp_data = await serp_analyzer.analyze(
                keyword=request.target_keyword,
                depth=10
            )

        # Step 2: Publisher Matching
        matched_publisher = None
        if request.publisher_profile_id:
            matched_publisher = await publisher_matcher.get_profile(
                request.publisher_profile_id
            )
        else:
            matched_publisher = await publisher_matcher.find_best_match(
                target_url=request.target_url,
                keyword=request.target_keyword,
                serp_data=serp_data
            )

        # Step 3: Generate Content (KILLER FEATURE!)
        content = await content_generator.generate(
            target_url=request.target_url,
            target_keyword=request.target_keyword,
            word_count=request.word_count,
            tone=request.tone,
            content_type=request.content_type,
            serp_data=serp_data,
            publisher_profile=matched_publisher,
            include_examples=request.include_examples
        )

        # Step 4: Quality Scoring
        quality_score = await quality_scorer.score(content)

        # Step 5: SERP Alignment Score
        serp_score = None
        if serp_data:
            serp_score = await serp_analyzer.calculate_alignment(
                content=content,
                serp_data=serp_data
            )

        # Step 6: Generate Recommendations
        recommendations = await quality_scorer.get_recommendations(
            content=content,
            quality_score=quality_score,
            serp_score=serp_score
        )

        # Store result (implement your storage here)
        # For now, we'll use in-memory cache or Redis

        return {
            "job_id": job_id,
            "status": "completed",
            "content": content,
            "quality_score": quality_score,
            "serp_alignment_score": serp_score,
            "matched_publisher": matched_publisher,
            "recommendations": recommendations,
            "generated_at": datetime.now()
        }

    except Exception as e:
        # Log error and update job status
        print(f"Error generating content for job {job_id}: {e}")
        return {
            "job_id": job_id,
            "status": "failed",
            "error": str(e)
        }

@app.get("/status/{job_id}", response_model=ContentGenerationResponse)
async def get_generation_status(job_id: str):
    """Check status of content generation job"""
    # Implement job status retrieval from cache/database
    # This is a placeholder
    raise HTTPException(status_code=404, detail="Job not found")

@app.post("/publishers/profile")
async def create_publisher_profile(request: PublisherProfileRequest):
    """
    Create publisher profile for better content matching

    Analyzes publisher's content style, tone, topics, and backlink patterns
    to generate content that fits their editorial guidelines.
    """
    try:
        profile = await publisher_profiler.create_profile(
            domain=request.domain,
            analyze_content=request.analyze_content,
            analyze_backlinks=request.analyze_backlinks,
            depth=request.depth
        )

        return {
            "profile_id": profile.id,
            "domain": profile.domain,
            "writing_style": profile.writing_style,
            "average_word_count": profile.average_word_count,
            "common_topics": profile.common_topics,
            "tone": profile.tone,
            "quality_score": profile.quality_score,
            "created_at": profile.created_at
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring"""
    return {
        "status": "healthy",
        "service": "bacowr",
        "version": "2.0.0",
        "claude_api": "connected"  # Add actual check
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
```

**1.3 Test BACOWR Service**:

```bash
# Start BACOWR service
cd services/bacowr
python api/main.py

# Test in another terminal
curl http://localhost:8001/health

# Test content generation
curl -X POST http://localhost:8001/generate \
  -H "Content-Type: application/json" \
  -d '{
    "target_url": "https://example.com/seo-guide",
    "target_keyword": "seo best practices",
    "content_type": "article",
    "word_count": 800
  }'
```

**Success Criteria**:
- ✅ BACOWR service starts without errors
- ✅ Health check returns 200
- ✅ Can generate content (even if slow)
- ✅ Returns quality scores

---

#### Day 3-4: NestJS Integration

**Goal**: Create NestJS gateway to BACOWR service

**2.1 Create BacoModule** (`backend/src/modules/bacowr/bacowr.module.ts`):

```typescript
import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { BacoService } from './bacowr.service';
import { BacoController } from './bacowr.controller';

/**
 * BACOWR Integration Module
 * Gateway to AI-powered content generation microservice
 */
@Module({
  imports: [
    HttpModule.register({
      baseURL: process.env.BACOWR_SERVICE_URL || 'http://localhost:8001',
      timeout: 60000, // 60 second timeout for AI generation
    }),
  ],
  controllers: [BacoController],
  providers: [BacoService],
  exports: [BacoService],
})
export class BacoModule {}
```

**2.2 Create BacoService** (`backend/src/modules/bacowr/bacowr.service.ts`):

```typescript
import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { GenerateContentDto } from './dto/generate-content.dto';
import { CreatePublisherProfileDto } from './dto/create-publisher-profile.dto';

/**
 * BACOWR Service
 * Handles communication with BACOWR microservice
 */
@Injectable()
export class BacoService {
  private readonly logger = new Logger(BacoService.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Generate AI-powered backlink content
   * This is our KILLER FEATURE!
   */
  async generateContent(dto: GenerateContentDto) {
    this.logger.log(
      `Generating content for keyword: ${dto.targetKeyword}`,
    );

    try {
      const response = await firstValueFrom(
        this.httpService.post('/generate', {
          target_url: dto.targetUrl,
          target_keyword: dto.targetKeyword,
          publisher_profile_id: dto.publisherProfileId,
          content_type: dto.contentType || 'article',
          word_count: dto.wordCount || 800,
          tone: dto.tone || 'professional',
          include_examples: dto.includeExamples ?? true,
          serp_optimization: dto.serpOptimization ?? true,
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to generate content: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Content generation failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get generation job status
   */
  async getGenerationStatus(jobId: string) {
    try {
      const response = await firstValueFrom(
        this.httpService.get(`/status/${jobId}`),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to get job status: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Failed to retrieve job status',
        HttpStatus.NOT_FOUND,
      );
    }
  }

  /**
   * Create publisher profile
   */
  async createPublisherProfile(dto: CreatePublisherProfileDto) {
    this.logger.log(`Creating publisher profile for: ${dto.domain}`);

    try {
      const response = await firstValueFrom(
        this.httpService.post('/publishers/profile', {
          domain: dto.domain,
          analyze_content: dto.analyzeContent ?? true,
          analyze_backlinks: dto.analyzeBacklinks ?? true,
          depth: dto.depth || 5,
        }),
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to create publisher profile: ${error.message}`,
        error.stack,
      );
      throw new HttpException(
        'Publisher profile creation failed',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Health check for BACOWR service
   */
  async healthCheck() {
    try {
      const response = await firstValueFrom(
        this.httpService.get('/health'),
      );

      return {
        status: 'healthy',
        bacowr: response.data,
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

**2.3 Create DTOs** (`backend/src/modules/bacowr/dto/generate-content.dto.ts`):

```typescript
import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  Min,
  Max,
  IsEnum,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum ContentType {
  ARTICLE = 'article',
  BLOG_POST = 'blog_post',
  GUEST_POST = 'guest_post',
}

export enum ContentTone {
  PROFESSIONAL = 'professional',
  CASUAL = 'casual',
  TECHNICAL = 'technical',
}

export class GenerateContentDto {
  @ApiProperty({
    description: 'URL to create backlink content for',
    example: 'https://example.com/seo-guide',
  })
  @IsString()
  targetUrl: string;

  @ApiProperty({
    description: 'Primary keyword to target',
    example: 'seo best practices',
  })
  @IsString()
  targetKeyword: string;

  @ApiProperty({
    description: 'Publisher profile ID (optional, will auto-match if not provided)',
    required: false,
  })
  @IsOptional()
  @IsString()
  publisherProfileId?: string;

  @ApiProperty({
    enum: ContentType,
    description: 'Type of content to generate',
    default: ContentType.ARTICLE,
  })
  @IsOptional()
  @IsEnum(ContentType)
  contentType?: ContentType;

  @ApiProperty({
    description: 'Target word count',
    default: 800,
    minimum: 300,
    maximum: 3000,
  })
  @IsOptional()
  @IsInt()
  @Min(300)
  @Max(3000)
  wordCount?: number;

  @ApiProperty({
    enum: ContentTone,
    description: 'Writing tone',
    default: ContentTone.PROFESSIONAL,
  })
  @IsOptional()
  @IsEnum(ContentTone)
  tone?: ContentTone;

  @ApiProperty({
    description: 'Include real-world examples',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  includeExamples?: boolean;

  @ApiProperty({
    description: 'Optimize for SERP intent',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  serpOptimization?: boolean;
}
```

**2.4 Create Controller** (`backend/src/modules/bacowr/bacowr.controller.ts`):

```typescript
import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { BacoService } from './bacowr.service';
import { GenerateContentDto } from './dto/generate-content.dto';
import { CreatePublisherProfileDto } from './dto/create-publisher-profile.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * BACOWR Controller
 * AI-Powered Content Generation - Our KILLER USP!
 */
@ApiTags('bacowr')
@Controller('projects/:projectId/bacowr')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BacoController {
  constructor(private readonly bacoService: BacoService) {}

  /**
   * Generate AI-powered backlink content
   *
   * This is the feature that sets us apart from ALL competitors!
   */
  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate AI-powered backlink content',
    description:
      'Uses Claude API + Next-A1 Framework to create SERP-optimized content',
  })
  @ApiResponse({
    status: 200,
    description: 'Content generation started',
  })
  async generateContent(
    @Param('projectId') projectId: string,
    @Body() dto: GenerateContentDto,
  ) {
    return this.bacoService.generateContent(dto);
  }

  /**
   * Get generation status
   */
  @Get('status/:jobId')
  @ApiOperation({ summary: 'Get content generation status' })
  @ApiResponse({ status: 200, description: 'Job status retrieved' })
  async getStatus(
    @Param('projectId') projectId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.bacoService.getGenerationStatus(jobId);
  }

  /**
   * Create publisher profile
   */
  @Post('publishers/profile')
  @ApiOperation({ summary: 'Create publisher profile for better matching' })
  @ApiResponse({ status: 201, description: 'Publisher profile created' })
  async createPublisherProfile(
    @Param('projectId') projectId: string,
    @Body() dto: CreatePublisherProfileDto,
  ) {
    return this.bacoService.createPublisherProfile(dto);
  }

  /**
   * Health check
   */
  @Get('health')
  @ApiOperation({ summary: 'Check BACOWR service health' })
  async healthCheck() {
    return this.bacoService.healthCheck();
  }
}
```

**2.5 Add to app.module.ts**:

```typescript
// Add import
import { BacoModule } from './modules/bacowr/bacowr.module';

// Add to imports array
@Module({
  imports: [
    // ... existing imports ...
    BacoModule,
  ],
})
export class AppModule {}
```

**Success Criteria**:
- ✅ NestJS can communicate with BACOWR service
- ✅ API endpoints work: `/api/projects/:id/bacowr/generate`
- ✅ Swagger docs show BACOWR endpoints
- ✅ Can test via Postman/curl

---

### WEEK 2: Frontend Integration & Polish

#### Day 5-7: Frontend Components

**Goal**: Build UI for AI content generation

**3.1 Content Generation Page** (`frontend/app/(dashboard)/projects/[id]/bacowr/page.tsx`):

```typescript
'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Sparkles, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function BacoPage() {
  const params = useParams();
  const projectId = params.id as string;

  const [formData, setFormData] = useState({
    targetUrl: '',
    targetKeyword: '',
    contentType: 'article',
    wordCount: 800,
    tone: 'professional',
    includeExamples: true,
    serpOptimization: true,
  });

  const [generatedContent, setGeneratedContent] = useState<any>(null);

  // Mutation for content generation
  const generateMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await fetch(
        `/api/projects/${projectId}/bacowr/generate`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      );

      if (!response.ok) throw new Error('Generation failed');
      return response.json();
    },
    onSuccess: (data) => {
      toast.success('Content generation started!');
      // Poll for status
      pollStatus(data.job_id);
    },
    onError: () => {
      toast.error('Failed to start content generation');
    },
  });

  // Poll for generation status
  const pollStatus = async (jobId: string) => {
    const interval = setInterval(async () => {
      const response = await fetch(
        `/api/projects/${projectId}/bacowr/status/${jobId}`
      );
      const data = await response.json();

      if (data.status === 'completed') {
        clearInterval(interval);
        setGeneratedContent(data);
        toast.success('Content generated successfully!');
      } else if (data.status === 'failed') {
        clearInterval(interval);
        toast.error('Content generation failed');
      }
    }, 3000); // Poll every 3 seconds

    // Clear after 5 minutes
    setTimeout(() => clearInterval(interval), 300000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    generateMutation.mutate(formData);
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Sparkles className="h-8 w-8 text-purple-600" />
          AI Content Generation
        </h1>
        <p className="text-muted-foreground mt-2">
          Generate SEO-optimized backlink content powered by Claude AI
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle>Content Parameters</CardTitle>
            <CardDescription>
              Configure your AI-generated content
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="targetUrl">Target URL</Label>
                <Input
                  id="targetUrl"
                  type="url"
                  placeholder="https://example.com/page"
                  value={formData.targetUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, targetUrl: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <Label htmlFor="targetKeyword">Target Keyword</Label>
                <Input
                  id="targetKeyword"
                  placeholder="seo best practices"
                  value={formData.targetKeyword}
                  onChange={(e) =>
                    setFormData({ ...formData, targetKeyword: e.target.value })
                  }
                  required
                />
              </div>

              <div>
                <Label htmlFor="contentType">Content Type</Label>
                <Select
                  value={formData.contentType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, contentType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="article">Article</SelectItem>
                    <SelectItem value="blog_post">Blog Post</SelectItem>
                    <SelectItem value="guest_post">Guest Post</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="wordCount">Word Count</Label>
                <Input
                  id="wordCount"
                  type="number"
                  min={300}
                  max={3000}
                  value={formData.wordCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      wordCount: parseInt(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <Label htmlFor="tone">Tone</Label>
                <Select
                  value={formData.tone}
                  onValueChange={(value) =>
                    setFormData({ ...formData, tone: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={generateMutation.isPending}
              >
                {generateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Content
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Generated Content */}
        <Card>
          <CardHeader>
            <CardTitle>Generated Content</CardTitle>
            <CardDescription>
              AI-powered backlink content appears here
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!generatedContent && (
              <div className="text-center text-muted-foreground py-12">
                <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>Your generated content will appear here</p>
              </div>
            )}

            {generatedContent && (
              <div className="space-y-4">
                {/* Quality Scores */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg">
                    <div className="text-sm text-muted-foreground">
                      Quality Score
                    </div>
                    <div className="text-2xl font-bold text-green-600">
                      {(generatedContent.quality_score * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                    <div className="text-sm text-muted-foreground">
                      SERP Alignment
                    </div>
                    <div className="text-2xl font-bold text-blue-600">
                      {(generatedContent.serp_alignment_score * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Recommendations */}
                {generatedContent.recommendations?.length > 0 && (
                  <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>
                      <div className="font-semibold mb-2">Recommendations:</div>
                      <ul className="list-disc list-inside space-y-1">
                        {generatedContent.recommendations.map((rec: string, i: number) => (
                          <li key={i} className="text-sm">{rec}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                {/* Content */}
                <div className="border rounded-lg p-4 max-h-96 overflow-y-auto">
                  <Textarea
                    value={generatedContent.content}
                    readOnly
                    className="min-h-[300px] font-mono text-sm"
                  />
                </div>

                {/* Copy Button */}
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedContent.content);
                    toast.success('Content copied to clipboard!');
                  }}
                >
                  Copy to Clipboard
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

**Success Criteria**:
- ✅ Page loads without errors
- ✅ Form submission triggers generation
- ✅ Loading states show during generation
- ✅ Generated content displays with scores
- ✅ Recommendations show if available
- ✅ Can copy content to clipboard

---

#### Day 8-10: Testing & Optimization

**4.1 Create E2E Tests** (`backend/test/bacowr.e2e-spec.ts`):

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('BACOWR Integration (e2e)', () => {
  let app: INestApplication;
  let authToken: string;
  let projectId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Get auth token and create project
    // ... setup code ...
  });

  describe('/projects/:id/bacowr/generate (POST)', () => {
    it('should start content generation', () => {
      return request(app.getHttpServer())
        .post(`/projects/${projectId}/bacowr/generate`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          targetUrl: 'https://example.com/test',
          targetKeyword: 'test keyword',
          contentType: 'article',
          wordCount: 800,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('job_id');
          expect(res.body.status).toBe('processing');
        });
    });

    it('should reject invalid URLs', () => {
      return request(app.getHttpServer())
        .post(`/projects/${projectId}/bacowr/generate`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          targetUrl: 'not-a-url',
          targetKeyword: 'test keyword',
        })
        .expect(400);
    });
  });

  afterAll(async () => {
    await app.close();
  });
});
```

**4.2 Performance Optimization**:

- Add Redis caching for generated content
- Implement request queueing for high load
- Add rate limiting for API calls
- Monitor Claude API usage and costs

**4.3 Documentation**:

Create `docs/features/BACOWR_INTEGRATION.md`:

```markdown
# BACOWR Integration Guide

## Overview

BACOWR (Backlink Content Writer) is our AI-powered content generation system.
This is our KILLER DIFFERENTIATOR that no competitor has!

## Features

- AI content generation with Claude API
- SERP-first approach with intent modeling
- Publisher profiling and auto-matching
- Quality scoring with recommendations
- Preflight validation

## Usage

### Via API

```bash
POST /api/projects/:id/bacowr/generate
{
  "targetUrl": "https://example.com/page",
  "targetKeyword": "seo tips",
  "contentType": "article",
  "wordCount": 800
}
```

### Via Frontend

Navigate to Projects → [Your Project] → AI Content Generation

## Architecture

BACOWR runs as a Python microservice:
- FastAPI service on port 8001
- Communicates with NestJS via HTTP
- Uses Claude API for generation
- PostgreSQL for publisher profiles
- Redis for caching

## Pricing

Premium feature:
- $99/mo add-on
- 50 generations per month
- Priority queue processing
- Advanced publisher matching
```

---

## ✅ Testing Checklist

### Backend Tests

- [ ] BACOWR service starts successfully
- [ ] Health check returns 200
- [ ] Can generate content via API
- [ ] Quality scores are calculated
- [ ] Publisher matching works
- [ ] Error handling works (invalid input, API failures)
- [ ] NestJS can communicate with BACOWR
- [ ] API endpoints return correct responses
- [ ] Authentication works
- [ ] Rate limiting works

### Frontend Tests

- [ ] Page loads without errors
- [ ] Form validation works
- [ ] Can submit generation request
- [ ] Loading states show correctly
- [ ] Generated content displays
- [ ] Quality scores render
- [ ] Recommendations show
- [ ] Copy to clipboard works
- [ ] Error messages display properly
- [ ] Mobile responsive

### Integration Tests

- [ ] Full user flow works: Login → Navigate → Generate → View
- [ ] Multiple concurrent generations work
- [ ] Long content (3000 words) generates successfully
- [ ] SERP optimization improves alignment scores
- [ ] Publisher matching improves quality
- [ ] Caching reduces API calls
- [ ] Queue handles high load

### Performance Tests

- [ ] Generation completes in < 30 seconds
- [ ] Claude API usage is optimized
- [ ] Redis caching reduces duplicate calls
- [ ] Frontend doesn't freeze during generation
- [ ] Can handle 10 concurrent requests
- [ ] Memory usage is acceptable

---

## 📊 Success Metrics

**Technical Metrics**:
- ✅ BACOWR service uptime > 99%
- ✅ Average generation time < 30 seconds
- ✅ Quality scores > 0.80 average
- ✅ SERP alignment > 0.75 average
- ✅ API error rate < 1%

**Business Metrics**:
- ✅ Content generation feature accessible in UI
- ✅ Users can generate 50+ pieces per month
- ✅ Premium upsell flow works
- ✅ Cost per generation < $2 (Claude API)
- ✅ User satisfaction with content quality

---

## 🚀 Post-Implementation

After Phase 2 complete:

1. **Monitor Claude API Costs**:
   - Track usage per tenant
   - Implement budget alerts
   - Optimize prompts to reduce tokens

2. **Gather User Feedback**:
   - Quality of generated content
   - Feature requests
   - Pain points

3. **Optimize Performance**:
   - Cache common generations
   - Improve publisher matching
   - Reduce generation time

4. **Marketing**:
   - Highlight in pricing page
   - Create demo videos
   - Add to sales pitch

---

## 🐛 Troubleshooting

**BACOWR service won't start**:
- Check Python version (3.8+)
- Verify ANTHROPIC_API_KEY is set
- Check database connection

**Generation times out**:
- Increase timeout in NestJS (currently 60s)
- Check Claude API rate limits
- Verify network connectivity

**Low quality scores**:
- Check SERP optimization is enabled
- Verify target keyword is relevant
- Review publisher profile matching

**High costs**:
- Review Claude API usage
- Implement stricter rate limiting
- Add caching for similar requests

---

## 📚 Resources

- [Claude API Documentation](https://docs.anthropic.com/)
- [Next-A1 Framework Guide](./NEXT_A1_FRAMEWORK.md) (internal)
- [BACOWR Architecture](./BACOWR_ARCHITECTURE.md)
- [Publisher Profiling Guide](./PUBLISHER_PROFILING.md)

---

**This is our competitive advantage. Make it shine! ✨**
