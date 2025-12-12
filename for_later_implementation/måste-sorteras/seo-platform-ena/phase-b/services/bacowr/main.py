"""
BACOWR Service - FastAPI wrapper for APEX Engine

Provides HTTP API for:
- Content generation
- Content rewriting
- Patch generation
- Publisher profiling
- Preflight checks (marriage scores)
"""

import os
import logging
import asyncio
from typing import Optional, List, Dict, Any
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import redis.asyncio as redis
import uvicorn

from apex_engine import (
    ApexEngine,
    ApexRewriter,
    ApexPatcher,
    GenerationRequest,
    RewriteRequest,
    PatchRequest,
    GeneratedArticle,
    RewriteResult,
    PatchResult,
    Tone,
    ContentType,
    EntityRequirement,
    PublisherProfile,
)
from publisher_profiler import PublisherProfiler, PublisherAnalysis
from marriage_scorer import MarriageScorer, MarriageScore

# ═══════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_DB = int(os.getenv("REDIS_DB", 1))


# ═══════════════════════════════════════════════════════════════════════════
# REQUEST/RESPONSE MODELS
# ═══════════════════════════════════════════════════════════════════════════

class EntityInput(BaseModel):
    name: str
    type: str = "concept"
    context: Optional[str] = None
    importance: float = 1.0


class PublisherInput(BaseModel):
    name: str
    url: Optional[str] = None
    tone: str = "professional"
    avg_word_count: int = 1200
    avg_paragraph_length: int = 100
    uses_subheadings: bool = True
    subheading_frequency: int = 200
    bullet_point_usage: str = "moderate"
    preferred_sentence_length: str = "medium"
    category: Optional[str] = None
    audience: Optional[str] = None
    style_notes: Optional[str] = None


class GenerateRequest(BaseModel):
    topic: str
    keyword: str
    target_url: Optional[str] = None
    word_count: int = 1200
    tone: str = "professional"
    content_type: str = "article"
    required_entities: List[EntityInput] = Field(default_factory=list)
    publisher_profile: Optional[PublisherInput] = None
    lsi_terms: List[str] = Field(default_factory=list)
    outline: Optional[List[str]] = None
    include_faq: bool = False
    faq_count: int = 3


class RewriteRequestModel(BaseModel):
    content: str
    instructions: Optional[str] = None
    preserve_length: bool = True
    preserve_tone: bool = True
    target_tone: Optional[str] = None
    improve_seo: bool = False
    target_keyword: Optional[str] = None


class PatchRequestModel(BaseModel):
    existing_content: str
    missing_entities: List[str]
    keyword: str
    insertion_point: str = "auto"
    max_words: int = 300


class PreflightRequest(BaseModel):
    keyword: str
    target_url: Optional[str] = None
    entities: List[str] = Field(default_factory=list)
    competitor_urls: List[str] = Field(default_factory=list)


class PreflightResponse(BaseModel):
    marriage_score: float
    recommendations: List[str]
    entity_suggestions: List[Dict[str, Any]]
    competitor_analysis: Optional[Dict[str, Any]] = None
    estimated_quality: float


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str
    redis_connected: bool


# ═══════════════════════════════════════════════════════════════════════════
# APP SETUP
# ═══════════════════════════════════════════════════════════════════════════

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    # Startup
    logger.info("Starting BACOWR service...")
    
    # Initialize Redis
    app.state.redis = redis.Redis(
        host=REDIS_HOST,
        port=REDIS_PORT,
        db=REDIS_DB,
        decode_responses=True,
    )
    
    # Initialize engines
    app.state.engine = ApexEngine()
    app.state.rewriter = ApexRewriter()
    app.state.patcher = ApexPatcher()
    app.state.profiler = PublisherProfiler()
    app.state.scorer = MarriageScorer()
    
    logger.info("BACOWR service ready")
    
    yield
    
    # Shutdown
    logger.info("Shutting down BACOWR service...")
    await app.state.redis.close()


app = FastAPI(
    title="BACOWR Service",
    description="Backlink Article Content Optimizer With Research - AI Content Generation",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ═══════════════════════════════════════════════════════════════════════════
# DEPENDENCIES
# ═══════════════════════════════════════════════════════════════════════════

def get_engine() -> ApexEngine:
    return app.state.engine


def get_rewriter() -> ApexRewriter:
    return app.state.rewriter


def get_patcher() -> ApexPatcher:
    return app.state.patcher


def get_profiler() -> PublisherProfiler:
    return app.state.profiler


def get_scorer() -> MarriageScorer:
    return app.state.scorer


def get_redis() -> redis.Redis:
    return app.state.redis


# ═══════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@app.get("/health", response_model=HealthResponse)
async def health_check(redis_client: redis.Redis = Depends(get_redis)):
    """Health check endpoint"""
    redis_ok = False
    try:
        await redis_client.ping()
        redis_ok = True
    except Exception:
        pass
    
    return HealthResponse(
        status="healthy" if redis_ok else "degraded",
        service="bacowr",
        version="1.0.0",
        timestamp=datetime.utcnow().isoformat(),
        redis_connected=redis_ok,
    )


@app.post("/generate", response_model=GeneratedArticle)
async def generate_content(
    request: GenerateRequest,
    background_tasks: BackgroundTasks,
    engine: ApexEngine = Depends(get_engine),
    redis_client: redis.Redis = Depends(get_redis),
):
    """Generate a complete article"""
    try:
        # Convert to internal request model
        entities = [
            EntityRequirement(
                name=e.name,
                type=e.type,
                context=e.context,
                importance=e.importance,
            )
            for e in request.required_entities
        ]
        
        publisher = None
        if request.publisher_profile:
            pp = request.publisher_profile
            publisher = PublisherProfile(
                name=pp.name,
                url=pp.url,
                tone=Tone(pp.tone),
                avg_word_count=pp.avg_word_count,
                avg_paragraph_length=pp.avg_paragraph_length,
                uses_subheadings=pp.uses_subheadings,
                subheading_frequency=pp.subheading_frequency,
                bullet_point_usage=pp.bullet_point_usage,
                preferred_sentence_length=pp.preferred_sentence_length,
                category=pp.category,
                audience=pp.audience,
                style_notes=pp.style_notes,
            )
        
        gen_request = GenerationRequest(
            topic=request.topic,
            keyword=request.keyword,
            target_url=request.target_url,
            word_count=request.word_count,
            tone=Tone(request.tone),
            content_type=ContentType(request.content_type),
            required_entities=entities,
            publisher_profile=publisher,
            lsi_terms=request.lsi_terms,
            outline=request.outline,
            include_faq=request.include_faq,
            faq_count=request.faq_count,
        )
        
        # Generate content
        article = await engine.generate(gen_request)
        
        # Cache result
        background_tasks.add_task(
            cache_generation,
            redis_client,
            request.keyword,
            article,
        )
        
        return article
        
    except Exception as e:
        logger.error(f"Generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/rewrite", response_model=RewriteResult)
async def rewrite_content(
    request: RewriteRequestModel,
    rewriter: ApexRewriter = Depends(get_rewriter),
):
    """Rewrite existing content"""
    try:
        rewrite_req = RewriteRequest(
            content=request.content,
            instructions=request.instructions,
            preserve_length=request.preserve_length,
            preserve_tone=request.preserve_tone,
            target_tone=Tone(request.target_tone) if request.target_tone else None,
            improve_seo=request.improve_seo,
            target_keyword=request.target_keyword,
        )
        
        result = await rewriter.rewrite(rewrite_req)
        return result
        
    except Exception as e:
        logger.error(f"Rewrite failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/patch", response_model=PatchResult)
async def generate_patch(
    request: PatchRequestModel,
    patcher: ApexPatcher = Depends(get_patcher),
):
    """Generate content patch for missing entities"""
    try:
        patch_req = PatchRequest(
            existing_content=request.existing_content,
            missing_entities=request.missing_entities,
            keyword=request.keyword,
            insertion_point=request.insertion_point,
            max_words=request.max_words,
        )
        
        result = await patcher.generate_patch(patch_req)
        return result
        
    except Exception as e:
        logger.error(f"Patch generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/analyze-publisher", response_model=PublisherAnalysis)
async def analyze_publisher(
    url: str,
    profiler: PublisherProfiler = Depends(get_profiler),
    redis_client: redis.Redis = Depends(get_redis),
):
    """Analyze a publisher's content style"""
    try:
        # Check cache
        cache_key = f"publisher:{url}"
        cached = await redis_client.get(cache_key)
        if cached:
            import json
            return PublisherAnalysis(**json.loads(cached))
        
        # Analyze
        result = await profiler.analyze(url)
        
        # Cache for 24 hours
        import json
        await redis_client.setex(cache_key, 86400, json.dumps(result.model_dump()))
        
        return result
        
    except Exception as e:
        logger.error(f"Publisher analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/preflight", response_model=PreflightResponse)
async def preflight_check(
    request: PreflightRequest,
    scorer: MarriageScorer = Depends(get_scorer),
    profiler: PublisherProfiler = Depends(get_profiler),
):
    """Run preflight checks before content generation"""
    try:
        # Calculate marriage score
        marriage = await scorer.calculate(
            keyword=request.keyword,
            entities=request.entities,
            target_url=request.target_url,
        )
        
        # Get recommendations
        recommendations = scorer.get_recommendations(marriage)
        
        # Suggest additional entities
        entity_suggestions = await scorer.suggest_entities(
            keyword=request.keyword,
            existing_entities=request.entities,
        )
        
        # Analyze competitors if provided
        competitor_analysis = None
        if request.competitor_urls:
            competitor_analysis = await profiler.analyze_competitors(
                request.competitor_urls[:3]  # Limit to 3
            )
        
        return PreflightResponse(
            marriage_score=marriage.score,
            recommendations=recommendations,
            entity_suggestions=entity_suggestions,
            competitor_analysis=competitor_analysis,
            estimated_quality=marriage.estimated_quality,
        )
        
    except Exception as e:
        logger.error(f"Preflight failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/cached/{keyword}")
async def get_cached_content(
    keyword: str,
    redis_client: redis.Redis = Depends(get_redis),
):
    """Get cached generated content"""
    cache_key = f"generated:{keyword}"
    cached = await redis_client.get(cache_key)
    
    if not cached:
        raise HTTPException(status_code=404, detail="No cached content found")
    
    import json
    return json.loads(cached)


# ═══════════════════════════════════════════════════════════════════════════
# BACKGROUND TASKS
# ═══════════════════════════════════════════════════════════════════════════

async def cache_generation(
    redis_client: redis.Redis,
    keyword: str,
    article: GeneratedArticle,
):
    """Cache generated content"""
    try:
        import json
        cache_key = f"generated:{keyword}"
        await redis_client.setex(
            cache_key,
            3600,  # 1 hour
            json.dumps(article.model_dump()),
        )
    except Exception as e:
        logger.error(f"Failed to cache generation: {e}")


# ═══════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=os.getenv("ENV", "development") == "development",
    )
