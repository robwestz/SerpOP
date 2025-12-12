"""
ML Service - Machine Learning models for SEO Intelligence Platform

Provides:
- Quality scoring (pre and post generation)
- Intent classification
- Trend prediction
- Clustering algorithms
"""

import os
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import redis.asyncio as redis
import uvicorn

from quality_scorer import (
    QualityScorer,
    QualityFeatures,
    QualityPrediction,
    ContentQualityScore,
)

# ═══════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))


# ═══════════════════════════════════════════════════════════════════════════
# REQUEST/RESPONSE MODELS
# ═══════════════════════════════════════════════════════════════════════════

class PredictQualityRequest(BaseModel):
    keyword: str
    keyword_search_volume: Optional[float] = None
    keyword_difficulty: Optional[float] = None
    entities: List[str] = Field(default_factory=list)
    target_word_count: int = 1200
    include_faq: bool = False
    outline_sections: int = 5
    publisher_formality: float = 0.5
    publisher_avg_words: int = 1200
    marriage_score: Optional[float] = None


class ScoreContentRequest(BaseModel):
    content: str
    keyword: str
    target_word_count: int = 1200
    required_entities: List[str] = Field(default_factory=list)


class ClassifyIntentRequest(BaseModel):
    keywords: List[str]


class IntentResult(BaseModel):
    keyword: str
    intent: str  # informational, navigational, transactional, commercial
    confidence: float


class ClusterKeywordsRequest(BaseModel):
    keywords: List[str]
    num_clusters: int = 5


class ClusterResult(BaseModel):
    clusters: Dict[str, List[str]]
    cluster_labels: Dict[str, str]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str
    models_loaded: Dict[str, bool]


# ═══════════════════════════════════════════════════════════════════════════
# APP SETUP
# ═══════════════════════════════════════════════════════════════════════════

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown"""
    logger.info("Starting ML Service...")
    
    # Initialize components
    app.state.redis = redis.Redis(
        host=REDIS_HOST,
        port=REDIS_PORT,
        decode_responses=True,
    )
    app.state.quality_scorer = QualityScorer()
    
    logger.info("ML Service ready")
    yield
    
    logger.info("Shutting down ML Service...")
    await app.state.redis.close()


app = FastAPI(
    title="ML Service",
    description="Machine Learning models for SEO Intelligence Platform",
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

def get_quality_scorer() -> QualityScorer:
    return app.state.quality_scorer


def get_redis() -> redis.Redis:
    return app.state.redis


# ═══════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    scorer = get_quality_scorer()
    
    return HealthResponse(
        status="healthy",
        service="ml-service",
        version="1.0.0",
        timestamp=datetime.utcnow().isoformat(),
        models_loaded={
            "quality_scorer": scorer.model is not None,
            "feature_scaler": scorer.scaler is not None,
        },
    )


@app.post("/predict-quality", response_model=QualityPrediction)
async def predict_quality(
    request: PredictQualityRequest,
    scorer: QualityScorer = Depends(get_quality_scorer),
):
    """Predict content quality before generation"""
    try:
        # Build features
        entities = request.entities
        avg_entity_length = (
            sum(len(e) for e in entities) / len(entities) if entities else 0
        )
        
        # Simple diversity calculation
        unique_first_chars = len(set(e[0].lower() for e in entities if e))
        diversity = unique_first_chars / max(len(entities), 1)
        
        features = QualityFeatures(
            keyword_length=len(request.keyword),
            keyword_word_count=len(request.keyword.split()),
            keyword_search_volume=request.keyword_search_volume,
            keyword_difficulty=request.keyword_difficulty,
            entity_count=len(entities),
            avg_entity_length=avg_entity_length,
            entity_type_diversity=diversity,
            target_word_count=request.target_word_count,
            include_faq=request.include_faq,
            outline_sections=request.outline_sections,
            publisher_formality=request.publisher_formality,
            publisher_avg_words=request.publisher_avg_words,
            marriage_score=request.marriage_score,
        )
        
        prediction = scorer.predict_quality(features)
        return prediction
        
    except Exception as e:
        logger.error(f"Quality prediction failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/score-content", response_model=ContentQualityScore)
async def score_content(
    request: ScoreContentRequest,
    scorer: QualityScorer = Depends(get_quality_scorer),
):
    """Score generated content"""
    try:
        score = scorer.score_content(
            content=request.content,
            keyword=request.keyword,
            target_word_count=request.target_word_count,
            required_entities=request.required_entities,
        )
        return score
        
    except Exception as e:
        logger.error(f"Content scoring failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/classify-intent", response_model=List[IntentResult])
async def classify_intent(
    request: ClassifyIntentRequest,
    redis_client: redis.Redis = Depends(get_redis),
):
    """Classify search intent for keywords"""
    try:
        results = []
        
        for keyword in request.keywords:
            # Check cache
            cache_key = f"intent:{keyword}"
            cached = await redis_client.get(cache_key)
            
            if cached:
                import json
                results.append(IntentResult(**json.loads(cached)))
                continue
            
            # Classify based on keywords
            intent, confidence = _classify_single_intent(keyword)
            
            result = IntentResult(
                keyword=keyword,
                intent=intent,
                confidence=confidence,
            )
            results.append(result)
            
            # Cache for 24 hours
            import json
            await redis_client.setex(cache_key, 86400, json.dumps(result.model_dump()))
        
        return results
        
    except Exception as e:
        logger.error(f"Intent classification failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/cluster-keywords", response_model=ClusterResult)
async def cluster_keywords(request: ClusterKeywordsRequest):
    """Cluster keywords into groups"""
    try:
        clusters = _cluster_keywords(request.keywords, request.num_clusters)
        
        # Generate labels
        labels = {}
        for cluster_id, keywords in clusters.items():
            # Use most common word as label
            all_words = " ".join(keywords).lower().split()
            word_counts = {}
            for word in all_words:
                if len(word) > 3:  # Skip short words
                    word_counts[word] = word_counts.get(word, 0) + 1
            
            if word_counts:
                label = max(word_counts, key=word_counts.get)
                labels[cluster_id] = label.title()
            else:
                labels[cluster_id] = f"Group {cluster_id}"
        
        return ClusterResult(clusters=clusters, cluster_labels=labels)
        
    except Exception as e:
        logger.error(f"Keyword clustering failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════

def _classify_single_intent(keyword: str) -> tuple[str, float]:
    """Classify intent for a single keyword"""
    lower = keyword.lower()
    
    # Transactional indicators
    transactional = ['buy', 'purchase', 'price', 'cost', 'cheap', 'deal', 'discount', 'order', 'shop']
    if any(word in lower for word in transactional):
        return "transactional", 0.85
    
    # Commercial investigation
    commercial = ['best', 'top', 'review', 'vs', 'versus', 'compare', 'comparison', 'alternative']
    if any(word in lower for word in commercial):
        return "commercial", 0.80
    
    # Navigational
    navigational = ['login', 'sign in', 'website', 'official', 'homepage', '.com', '.org']
    if any(word in lower for word in navigational):
        return "navigational", 0.75
    
    # Informational (default)
    informational = ['how', 'what', 'why', 'when', 'where', 'who', 'guide', 'tutorial', 'learn', 'tips']
    if any(word in lower for word in informational):
        return "informational", 0.85
    
    # Default to informational
    return "informational", 0.60


def _cluster_keywords(keywords: List[str], num_clusters: int) -> Dict[str, List[str]]:
    """Simple keyword clustering based on word overlap"""
    if len(keywords) <= num_clusters:
        return {str(i): [kw] for i, kw in enumerate(keywords)}
    
    # Use simple word-based clustering
    clusters: Dict[str, List[str]] = {}
    
    # Get word vectors (bag of words)
    word_sets = [set(kw.lower().split()) for kw in keywords]
    
    # Assign first keywords to clusters
    for i in range(min(num_clusters, len(keywords))):
        clusters[str(i)] = [keywords[i]]
    
    # Assign remaining keywords to nearest cluster
    for i in range(num_clusters, len(keywords)):
        kw = keywords[i]
        kw_words = word_sets[i]
        
        best_cluster = "0"
        best_overlap = -1
        
        for cluster_id, cluster_keywords in clusters.items():
            # Calculate average overlap with cluster
            total_overlap = 0
            for ckw in cluster_keywords:
                ckw_idx = keywords.index(ckw)
                overlap = len(kw_words & word_sets[ckw_idx])
                total_overlap += overlap
            
            avg_overlap = total_overlap / len(cluster_keywords)
            if avg_overlap > best_overlap:
                best_overlap = avg_overlap
                best_cluster = cluster_id
        
        clusters[best_cluster].append(kw)
    
    return clusters


# ═══════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8003,
        reload=os.getenv("ENV", "development") == "development",
    )
