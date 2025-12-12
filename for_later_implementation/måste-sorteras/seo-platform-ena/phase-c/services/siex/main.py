"""
SIE-X: Semantic Intelligence Engine

Advanced NLP/ML service for:
- Text embeddings (sentence-transformers)
- Entity extraction
- Topic modeling
- Semantic clustering
- Content similarity
- Named entity recognition
"""

import os
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime
from contextlib import asynccontextmanager
from functools import lru_cache
import hashlib

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import numpy as np
import redis.asyncio as redis
import uvicorn

# ═══════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
MODEL_NAME = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")


# ═══════════════════════════════════════════════════════════════════════════
# REQUEST/RESPONSE MODELS
# ═══════════════════════════════════════════════════════════════════════════

class EmbedRequest(BaseModel):
    texts: List[str]


class EmbedResponse(BaseModel):
    embeddings: List[List[float]]
    model: str
    dimensions: int


class AnalyzeRequest(BaseModel):
    content: str
    language: str = "en"
    extract_entities: bool = True
    extract_topics: bool = True
    extract_keywords: bool = True
    max_entities: int = 20
    max_topics: int = 10
    max_keywords: int = 15


class Entity(BaseModel):
    text: str
    type: str
    confidence: float
    start: int
    end: int


class Topic(BaseModel):
    name: str
    score: float
    keywords: List[str]


class AnalyzeResponse(BaseModel):
    entities: List[Entity] = Field(default_factory=list)
    topics: List[Topic] = Field(default_factory=list)
    keywords: List[str] = Field(default_factory=list)
    language: str
    word_count: int
    sentence_count: int


class ClusterRequest(BaseModel):
    documents: List[Dict[str, Any]]  # [{id, text or embedding}]
    num_clusters: int = 5
    method: str = "kmeans"  # kmeans, hierarchical, dbscan


class ClusterResponse(BaseModel):
    clusters: Dict[str, List[str]]  # cluster_id -> [doc_ids]
    assignments: List[int]  # cluster assignment per document
    centroids: Optional[List[List[float]]] = None


class SimilarityRequest(BaseModel):
    text1: str
    text2: str


class SimilarityResponse(BaseModel):
    similarity: float
    method: str


class ContentGapRequest(BaseModel):
    our_content: str
    competitor_content: str
    focus_keyword: str


class ContentGapResponse(BaseModel):
    missing_entities: List[str]
    missing_topics: List[str]
    coverage_score: float
    recommendations: List[str]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    model_loaded: bool
    timestamp: str


# ═══════════════════════════════════════════════════════════════════════════
# NLP ENGINE
# ═══════════════════════════════════════════════════════════════════════════

class SemanticEngine:
    """Core semantic analysis engine"""

    def __init__(self):
        self.model = None
        self.nlp = None
        self.model_name = MODEL_NAME
        self._load_models()

    def _load_models(self):
        """Load ML models"""
        try:
            from sentence_transformers import SentenceTransformer
            self.model = SentenceTransformer(self.model_name)
            logger.info(f"Loaded embedding model: {self.model_name}")
        except ImportError:
            logger.warning("sentence-transformers not installed, using fallback")
        except Exception as e:
            logger.warning(f"Could not load embedding model: {e}")

        try:
            import spacy
            self.nlp = spacy.load("en_core_web_sm")
            logger.info("Loaded spaCy model")
        except ImportError:
            logger.warning("spaCy not installed")
        except OSError:
            logger.warning("spaCy model not found. Run: python -m spacy download en_core_web_sm")

    def embed(self, texts: List[str]) -> np.ndarray:
        """Generate embeddings for texts"""
        if self.model:
            return self.model.encode(texts, convert_to_numpy=True)
        
        # Fallback: deterministic hash-based embeddings
        embeddings = []
        for text in texts:
            hash_bytes = hashlib.md5(text.encode()).digest()
            embedding = [float(b) / 255.0 for b in hash_bytes]
            # Extend to 384 dimensions (MiniLM size)
            while len(embedding) < 384:
                embedding.extend(embedding[:384 - len(embedding)])
            embeddings.append(embedding[:384])
        return np.array(embeddings)

    def analyze(self, content: str, config: AnalyzeRequest) -> AnalyzeResponse:
        """Analyze content for entities, topics, keywords"""
        entities = []
        topics = []
        keywords = []

        # Word and sentence counts
        words = content.split()
        word_count = len(words)
        sentence_count = content.count('.') + content.count('!') + content.count('?')

        if self.nlp:
            doc = self.nlp(content[:100000])  # Limit for performance

            # Extract entities
            if config.extract_entities:
                seen_entities = set()
                for ent in doc.ents:
                    if ent.text.lower() not in seen_entities:
                        seen_entities.add(ent.text.lower())
                        entities.append(Entity(
                            text=ent.text,
                            type=ent.label_,
                            confidence=0.85,  # spaCy doesn't provide confidence
                            start=ent.start_char,
                            end=ent.end_char,
                        ))
                        if len(entities) >= config.max_entities:
                            break

            # Extract keywords (noun chunks)
            if config.extract_keywords:
                chunk_counts: Dict[str, int] = {}
                for chunk in doc.noun_chunks:
                    text = chunk.text.lower().strip()
                    if len(text) > 2 and not text.isdigit():
                        chunk_counts[text] = chunk_counts.get(text, 0) + 1
                
                keywords = sorted(chunk_counts.keys(), key=lambda k: -chunk_counts[k])
                keywords = keywords[:config.max_keywords]

        else:
            # Fallback: simple extraction
            if config.extract_keywords:
                # Simple TF extraction
                word_freq: Dict[str, int] = {}
                for word in words:
                    clean = word.lower().strip('.,!?;:"\'()[]{}')
                    if len(clean) > 3 and clean.isalpha():
                        word_freq[clean] = word_freq.get(clean, 0) + 1
                
                keywords = sorted(word_freq.keys(), key=lambda k: -word_freq[k])
                keywords = keywords[:config.max_keywords]

        # Simple topic extraction from keywords
        if config.extract_topics and keywords:
            topics = [
                Topic(name=kw, score=0.8 - (i * 0.05), keywords=[kw])
                for i, kw in enumerate(keywords[:config.max_topics])
            ]

        return AnalyzeResponse(
            entities=entities,
            topics=topics,
            keywords=keywords,
            language=config.language,
            word_count=word_count,
            sentence_count=max(sentence_count, 1),
        )

    def cluster(self, documents: List[Dict], num_clusters: int, method: str) -> ClusterResponse:
        """Cluster documents"""
        from sklearn.cluster import KMeans, AgglomerativeClustering, DBSCAN

        # Get embeddings
        if all("embedding" in doc for doc in documents):
            embeddings = np.array([doc["embedding"] for doc in documents])
        else:
            texts = [doc.get("text", "") for doc in documents]
            embeddings = self.embed(texts)

        # Perform clustering
        if method == "kmeans":
            clusterer = KMeans(n_clusters=num_clusters, random_state=42, n_init=10)
            assignments = clusterer.fit_predict(embeddings)
            centroids = clusterer.cluster_centers_.tolist()
        elif method == "hierarchical":
            clusterer = AgglomerativeClustering(n_clusters=num_clusters)
            assignments = clusterer.fit_predict(embeddings)
            centroids = None
        elif method == "dbscan":
            clusterer = DBSCAN(eps=0.5, min_samples=2)
            assignments = clusterer.fit_predict(embeddings)
            centroids = None
        else:
            raise ValueError(f"Unknown clustering method: {method}")

        # Group by cluster
        clusters: Dict[str, List[str]] = {}
        for i, cluster_id in enumerate(assignments):
            cluster_key = str(cluster_id)
            if cluster_key not in clusters:
                clusters[cluster_key] = []
            clusters[cluster_key].append(documents[i].get("id", str(i)))

        return ClusterResponse(
            clusters=clusters,
            assignments=assignments.tolist(),
            centroids=centroids,
        )

    def similarity(self, text1: str, text2: str) -> float:
        """Calculate semantic similarity between texts"""
        embeddings = self.embed([text1, text2])
        
        # Cosine similarity
        a, b = embeddings[0], embeddings[1]
        similarity = np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))
        
        return float(similarity)

    def content_gap(
        self,
        our_content: str,
        competitor_content: str,
        focus_keyword: str,
    ) -> ContentGapResponse:
        """Analyze content gap between our content and competitor"""
        # Analyze both contents
        our_analysis = self.analyze(
            our_content,
            AnalyzeRequest(content=our_content, extract_entities=True, extract_topics=True),
        )
        their_analysis = self.analyze(
            competitor_content,
            AnalyzeRequest(content=competitor_content, extract_entities=True, extract_topics=True),
        )

        # Find missing entities
        our_entities = {e.text.lower() for e in our_analysis.entities}
        their_entities = {e.text.lower() for e in their_analysis.entities}
        missing_entities = list(their_entities - our_entities)[:10]

        # Find missing topics
        our_topics = {t.name.lower() for t in our_analysis.topics}
        their_topics = {t.name.lower() for t in their_analysis.topics}
        missing_topics = list(their_topics - our_topics)[:5]

        # Calculate coverage score
        if their_entities:
            entity_coverage = len(our_entities & their_entities) / len(their_entities)
        else:
            entity_coverage = 1.0

        if their_topics:
            topic_coverage = len(our_topics & their_topics) / len(their_topics)
        else:
            topic_coverage = 1.0

        coverage_score = (entity_coverage * 0.6 + topic_coverage * 0.4) * 100

        # Generate recommendations
        recommendations = []
        if missing_entities:
            recommendations.append(f"Add coverage for: {', '.join(missing_entities[:3])}")
        if missing_topics:
            recommendations.append(f"Include topics: {', '.join(missing_topics[:3])}")
        if our_analysis.word_count < their_analysis.word_count * 0.8:
            recommendations.append(
                f"Expand content (you: {our_analysis.word_count} vs competitor: {their_analysis.word_count} words)"
            )

        return ContentGapResponse(
            missing_entities=missing_entities,
            missing_topics=missing_topics,
            coverage_score=round(coverage_score, 2),
            recommendations=recommendations,
        )


# ═══════════════════════════════════════════════════════════════════════════
# APP SETUP
# ═══════════════════════════════════════════════════════════════════════════

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown"""
    logger.info("Starting SIE-X Service...")
    
    app.state.redis = redis.Redis(
        host=REDIS_HOST,
        port=REDIS_PORT,
        decode_responses=True,
    )
    app.state.engine = SemanticEngine()
    
    logger.info("SIE-X Service ready")
    yield
    
    logger.info("Shutting down SIE-X Service...")
    await app.state.redis.close()


app = FastAPI(
    title="SIE-X: Semantic Intelligence Engine",
    description="Advanced NLP/ML service for semantic analysis",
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

def get_engine() -> SemanticEngine:
    return app.state.engine


def get_redis() -> redis.Redis:
    return app.state.redis


# ═══════════════════════════════════════════════════════════════════════════
# ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════════

@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    engine = get_engine()
    return HealthResponse(
        status="healthy",
        service="sie-x",
        version="1.0.0",
        model_loaded=engine.model is not None,
        timestamp=datetime.utcnow().isoformat(),
    )


@app.post("/embed", response_model=EmbedResponse)
async def embed_texts(
    request: EmbedRequest,
    engine: SemanticEngine = Depends(get_engine),
):
    """Generate embeddings for texts"""
    try:
        embeddings = engine.embed(request.texts)
        return EmbedResponse(
            embeddings=embeddings.tolist(),
            model=engine.model_name,
            dimensions=embeddings.shape[1],
        )
    except Exception as e:
        logger.error(f"Embedding failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_content(
    request: AnalyzeRequest,
    engine: SemanticEngine = Depends(get_engine),
):
    """Analyze content for entities, topics, keywords"""
    try:
        return engine.analyze(request.content, request)
    except Exception as e:
        logger.error(f"Analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/cluster", response_model=ClusterResponse)
async def cluster_documents(
    request: ClusterRequest,
    engine: SemanticEngine = Depends(get_engine),
):
    """Cluster documents semantically"""
    try:
        return engine.cluster(
            request.documents,
            request.num_clusters,
            request.method,
        )
    except Exception as e:
        logger.error(f"Clustering failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/similarity", response_model=SimilarityResponse)
async def calculate_similarity(
    request: SimilarityRequest,
    engine: SemanticEngine = Depends(get_engine),
):
    """Calculate semantic similarity between two texts"""
    try:
        similarity = engine.similarity(request.text1, request.text2)
        return SimilarityResponse(
            similarity=round(similarity, 4),
            method="cosine",
        )
    except Exception as e:
        logger.error(f"Similarity calculation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/content-gap", response_model=ContentGapResponse)
async def analyze_content_gap(
    request: ContentGapRequest,
    engine: SemanticEngine = Depends(get_engine),
):
    """Analyze content gap vs competitor"""
    try:
        return engine.content_gap(
            request.our_content,
            request.competitor_content,
            request.focus_keyword,
        )
    except Exception as e:
        logger.error(f"Content gap analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ═══════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8002,
        reload=os.getenv("ENV", "development") == "development",
    )
