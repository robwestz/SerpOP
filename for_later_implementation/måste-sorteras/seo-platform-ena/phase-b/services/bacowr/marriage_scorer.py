"""
Marriage Scorer

Calculates the "marriage score" between:
- Target keyword
- Required entities
- Target URL context

A high marriage score indicates the entities will naturally fit
with the keyword topic, resulting in better content quality.
"""

import os
import logging
from typing import Optional, List, Dict, Any
from dataclasses import dataclass, field

import httpx
from pydantic import BaseModel

logger = logging.getLogger(__name__)

# SIE-X service for semantic analysis
SIEX_URL = os.getenv("SIEX_SERVICE_URL", "http://localhost:8002")


# ═══════════════════════════════════════════════════════════════════════════
# MODELS
# ═══════════════════════════════════════════════════════════════════════════

class MarriageScore(BaseModel):
    """Marriage score result"""
    score: float  # 0-100
    keyword: str
    entities_analyzed: int
    
    # Individual entity scores
    entity_scores: Dict[str, float]
    
    # Issues found
    weak_connections: List[str]
    strong_connections: List[str]
    
    # Predictions
    estimated_quality: float
    estimated_naturalness: float
    
    # Details
    semantic_coherence: float
    topic_relevance: float
    entity_diversity: float


class EntitySuggestion(BaseModel):
    """Suggested entity to add"""
    name: str
    type: str
    relevance_score: float
    reason: str


# ═══════════════════════════════════════════════════════════════════════════
# SCORER
# ═══════════════════════════════════════════════════════════════════════════

class MarriageScorer:
    """Calculates keyword-entity marriage scores"""

    def __init__(self):
        self.http_client = httpx.AsyncClient(timeout=30.0)
        self.siex_url = SIEX_URL

    async def calculate(
        self,
        keyword: str,
        entities: List[str],
        target_url: Optional[str] = None,
    ) -> MarriageScore:
        """Calculate marriage score for keyword and entities"""
        
        logger.info(f"Calculating marriage score: '{keyword}' with {len(entities)} entities")
        
        if not entities:
            return MarriageScore(
                score=50.0,  # Neutral score with no entities
                keyword=keyword,
                entities_analyzed=0,
                entity_scores={},
                weak_connections=[],
                strong_connections=[],
                estimated_quality=60.0,
                estimated_naturalness=70.0,
                semantic_coherence=50.0,
                topic_relevance=50.0,
                entity_diversity=0.0,
            )
        
        # Get keyword embedding
        keyword_embedding = await self._get_embedding(keyword)
        
        # Get entity embeddings and calculate similarities
        entity_scores = {}
        weak = []
        strong = []
        
        for entity in entities:
            entity_embedding = await self._get_embedding(entity)
            similarity = self._cosine_similarity(keyword_embedding, entity_embedding)
            
            # Normalize to 0-100
            score = (similarity + 1) * 50  # Cosine is -1 to 1
            entity_scores[entity] = score
            
            if score < 40:
                weak.append(entity)
            elif score > 70:
                strong.append(entity)
        
        # Calculate aggregate scores
        avg_score = sum(entity_scores.values()) / len(entity_scores)
        
        # Semantic coherence - how well entities relate to each other
        coherence = await self._calculate_coherence(entities)
        
        # Topic relevance - keyword centrality
        relevance = avg_score
        
        # Entity diversity - variety in entity types
        diversity = self._calculate_diversity(entities)
        
        # Final marriage score (weighted)
        final_score = (
            relevance * 0.4 +
            coherence * 0.35 +
            diversity * 0.25
        )
        
        # Predictions
        estimated_quality = self._predict_quality(final_score, len(entities))
        estimated_naturalness = self._predict_naturalness(avg_score, len(weak))
        
        return MarriageScore(
            score=round(final_score, 2),
            keyword=keyword,
            entities_analyzed=len(entities),
            entity_scores={k: round(v, 2) for k, v in entity_scores.items()},
            weak_connections=weak,
            strong_connections=strong,
            estimated_quality=round(estimated_quality, 2),
            estimated_naturalness=round(estimated_naturalness, 2),
            semantic_coherence=round(coherence, 2),
            topic_relevance=round(relevance, 2),
            entity_diversity=round(diversity, 2),
        )

    def get_recommendations(self, marriage: MarriageScore) -> List[str]:
        """Generate recommendations based on marriage score"""
        recommendations = []
        
        if marriage.score < 50:
            recommendations.append(
                "⚠️ Low marriage score - entities may feel forced in content"
            )
        
        if marriage.weak_connections:
            weak_list = ", ".join(marriage.weak_connections[:3])
            recommendations.append(
                f"Consider removing or replacing weak-fit entities: {weak_list}"
            )
        
        if marriage.entity_diversity < 30:
            recommendations.append(
                "Add more diverse entity types (people, organizations, concepts)"
            )
        
        if marriage.semantic_coherence < 40:
            recommendations.append(
                "Entities lack thematic coherence - consider a more focused set"
            )
        
        if marriage.estimated_naturalness < 60:
            recommendations.append(
                "Risk of unnatural entity placement - reduce entity count or improve fit"
            )
        
        if not recommendations:
            recommendations.append(
                "✅ Good marriage score - entities should integrate naturally"
            )
        
        return recommendations

    async def suggest_entities(
        self,
        keyword: str,
        existing_entities: List[str],
        max_suggestions: int = 5,
    ) -> List[Dict[str, Any]]:
        """Suggest additional entities that would improve marriage score"""
        
        suggestions = []
        
        # Get related terms from SIE-X
        try:
            response = await self.http_client.post(
                f"{self.siex_url}/analyze",
                json={"content": keyword, "extract_entities": False, "include_topics": True},
            )
            
            if response.status_code == 200:
                data = response.json()
                topics = data.get("topics", [])
                
                for topic in topics[:max_suggestions]:
                    if topic not in existing_entities:
                        suggestions.append({
                            "name": topic,
                            "type": "concept",
                            "relevance_score": 0.8,
                            "reason": f"Semantically related to '{keyword}'",
                        })
        except Exception as e:
            logger.warning(f"Could not get entity suggestions: {e}")
        
        # Add common SEO entity types if not present
        common_types = ["expert", "statistic", "tool", "resource"]
        for entity_type in common_types:
            if len(suggestions) >= max_suggestions:
                break
            
            if not any(entity_type in e.lower() for e in existing_entities):
                suggestions.append({
                    "name": f"Add a {entity_type}",
                    "type": entity_type,
                    "relevance_score": 0.6,
                    "reason": f"Including {entity_type}s improves content authority",
                })
        
        return suggestions[:max_suggestions]

    async def _get_embedding(self, text: str) -> List[float]:
        """Get embedding from SIE-X service"""
        try:
            response = await self.http_client.post(
                f"{self.siex_url}/embed",
                json={"content": text},
            )
            
            if response.status_code == 200:
                return response.json().get("embedding", [])
        except Exception as e:
            logger.warning(f"Could not get embedding for '{text}': {e}")
        
        # Return random-ish embedding as fallback (deterministic based on text)
        import hashlib
        hash_bytes = hashlib.md5(text.encode()).digest()
        return [((b - 128) / 128) for b in hash_bytes]  # Normalize to -1 to 1

    def _cosine_similarity(self, a: List[float], b: List[float]) -> float:
        """Calculate cosine similarity between two vectors"""
        if not a or not b or len(a) != len(b):
            return 0.0
        
        dot_product = sum(x * y for x, y in zip(a, b))
        norm_a = sum(x * x for x in a) ** 0.5
        norm_b = sum(x * x for x in b) ** 0.5
        
        if norm_a == 0 or norm_b == 0:
            return 0.0
        
        return dot_product / (norm_a * norm_b)

    async def _calculate_coherence(self, entities: List[str]) -> float:
        """Calculate semantic coherence among entities"""
        if len(entities) < 2:
            return 50.0
        
        # Get pairwise similarities
        embeddings = [await self._get_embedding(e) for e in entities]
        similarities = []
        
        for i in range(len(embeddings)):
            for j in range(i + 1, len(embeddings)):
                sim = self._cosine_similarity(embeddings[i], embeddings[j])
                similarities.append(sim)
        
        if not similarities:
            return 50.0
        
        # Average similarity normalized to 0-100
        avg_sim = sum(similarities) / len(similarities)
        return (avg_sim + 1) * 50

    def _calculate_diversity(self, entities: List[str]) -> float:
        """Calculate diversity of entity types"""
        # Simple heuristic based on entity length/structure variance
        if not entities:
            return 0.0
        
        lengths = [len(e.split()) for e in entities]
        avg_len = sum(lengths) / len(lengths)
        variance = sum((l - avg_len) ** 2 for l in lengths) / len(lengths)
        
        # More variance = more diversity
        return min(variance * 20, 100)

    def _predict_quality(self, marriage_score: float, entity_count: int) -> float:
        """Predict content quality based on marriage score"""
        base_quality = 40 + (marriage_score * 0.5)
        
        # Entity count bonus
        if 3 <= entity_count <= 8:
            base_quality += 10
        elif entity_count > 8:
            base_quality -= 5  # Too many entities
        
        return min(base_quality, 95)

    def _predict_naturalness(self, avg_entity_score: float, weak_count: int) -> float:
        """Predict how natural entities will feel in content"""
        base = avg_entity_score
        
        # Penalty for weak connections
        penalty = weak_count * 8
        
        return max(base - penalty, 20)

    async def close(self):
        """Close HTTP client"""
        await self.http_client.aclose()
