"""
Custom SEO-specific Transformer for SEI-X
This transformer is optimized for SEO keyword extraction and semantic analysis
"""

from typing import Dict, List, Any
import torch
from transformers import AutoTokenizer, AutoModel


class SEOTransformer:
    """
    Custom SEO-specific transformer for enhanced keyword extraction

    Features:
    - SEO intent classification (informational, transactional, navigational, commercial)
    - Search volume estimation
    - Competition level detection
    - Long-tail keyword identification
    - SERP feature detection (featured snippet, PAA, etc.)
    """

    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2"):
        """
        Initialize the SEO transformer

        Args:
            model_name: HuggingFace model to use for embeddings
        """
        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        self.model = AutoModel.from_pretrained(model_name)

        # SEO-specific keyword patterns
        self.intent_patterns = {
            'informational': [
                'what', 'how', 'why', 'when', 'where', 'who',
                'guide', 'tutorial', 'tips', 'examples', 'definition'
            ],
            'transactional': [
                'buy', 'purchase', 'price', 'cost', 'cheap', 'discount',
                'order', 'shop', 'sale', 'deal', 'coupon'
            ],
            'navigational': [
                'login', 'sign in', 'website', 'official', 'homepage',
                'portal', 'dashboard', 'account'
            ],
            'commercial': [
                'best', 'top', 'review', 'compare', 'vs', 'alternative',
                'comparison', 'ratings', 'versus'
            ]
        }

        # SERP feature indicators
        self.serp_features = {
            'featured_snippet': ['what is', 'how to', 'definition', 'steps to'],
            'people_also_ask': ['how', 'what', 'why', 'when', 'can'],
            'local_pack': ['near me', 'in [city]', 'local', 'nearby'],
            'image_pack': ['photo', 'image', 'picture', 'gallery'],
            'video_carousel': ['video', 'tutorial', 'how to'],
        }

    def transform(self, text: str) -> Dict[str, Any]:
        """
        Transform text into SEO-enhanced semantic representation

        Args:
            text: Input text to analyze

        Returns:
            Dictionary with enhanced SEO metadata
        """
        # Tokenize and encode
        inputs = self.tokenizer(text, return_tensors="pt", padding=True, truncation=True)

        with torch.no_grad():
            outputs = self.model(**inputs)
            embeddings = outputs.last_hidden_state.mean(dim=1)

        # Extract SEO-specific features
        keywords = self.extract_seo_keywords(text)
        intent = self.classify_intent(text)
        difficulty = self.estimate_difficulty(text)
        serp_features = self.predict_serp_features(text)
        keyword_type = self.classify_keyword_type(text)

        return {
            'embeddings': embeddings.numpy(),
            'keywords': keywords,
            'intent': intent,
            'difficulty': difficulty,
            'serp_features': serp_features,
            'keyword_type': keyword_type,
            'word_count': len(text.split()),
            'is_long_tail': self.is_long_tail(text)
        }

    def extract_seo_keywords(self, text: str) -> List[Dict[str, Any]]:
        """
        Extract keywords with SEO-specific scoring

        Args:
            text: Input text

        Returns:
            List of keywords with SEO metadata
        """
        # Simplified keyword extraction (in production, use advanced NLP)
        words = text.lower().split()
        keywords = []

        # Extract multi-word phrases
        for i in range(len(words)):
            # Single word
            if len(words[i]) > 3:
                keywords.append({
                    'keyword': words[i],
                    'confidence': 0.7,
                    'type': 'single'
                })

            # 2-word phrases
            if i < len(words) - 1:
                phrase = f"{words[i]} {words[i+1]}"
                keywords.append({
                    'keyword': phrase,
                    'confidence': 0.8,
                    'type': 'phrase'
                })

            # 3-word phrases (long-tail)
            if i < len(words) - 2:
                phrase = f"{words[i]} {words[i+1]} {words[i+2]}"
                keywords.append({
                    'keyword': phrase,
                    'confidence': 0.9,
                    'type': 'long_tail'
                })

        return keywords[:30]  # Return top 30

    def classify_intent(self, text: str) -> Dict[str, float]:
        """
        Classify search intent with confidence scores

        Args:
            text: Input text

        Returns:
            Intent classification with scores
        """
        text_lower = text.lower()
        scores = {intent: 0.0 for intent in self.intent_patterns.keys()}

        for intent, patterns in self.intent_patterns.items():
            for pattern in patterns:
                if pattern in text_lower:
                    scores[intent] += 0.2

        # Normalize scores
        total = sum(scores.values()) or 1.0
        normalized_scores = {intent: score / total for intent, score in scores.items()}

        # Primary intent is the highest scoring
        primary_intent = max(normalized_scores, key=normalized_scores.get)

        return {
            'primary': primary_intent,
            'confidence': normalized_scores[primary_intent],
            'scores': normalized_scores
        }

    def estimate_difficulty(self, text: str) -> Dict[str, Any]:
        """
        Estimate keyword difficulty

        Args:
            text: Input text

        Returns:
            Difficulty estimation
        """
        word_count = len(text.split())

        # Simplified difficulty estimation
        # In production, this would use ML models trained on SERP data
        if word_count == 1:
            difficulty_score = 0.8  # Single keywords are very competitive
        elif word_count == 2:
            difficulty_score = 0.6  # 2-word phrases are competitive
        elif word_count == 3:
            difficulty_score = 0.4  # 3-word phrases are moderate
        else:
            difficulty_score = 0.2  # Long-tail keywords are easier

        return {
            'score': difficulty_score,
            'level': self.difficulty_level(difficulty_score),
            'estimated_time_to_rank': self.estimate_ranking_time(difficulty_score)
        }

    def difficulty_level(self, score: float) -> str:
        """Convert difficulty score to level"""
        if score > 0.7:
            return 'very_hard'
        elif score > 0.5:
            return 'hard'
        elif score > 0.3:
            return 'medium'
        else:
            return 'easy'

    def estimate_ranking_time(self, difficulty: float) -> str:
        """Estimate time to rank"""
        if difficulty > 0.7:
            return '12+ months'
        elif difficulty > 0.5:
            return '6-12 months'
        elif difficulty > 0.3:
            return '3-6 months'
        else:
            return '1-3 months'

    def predict_serp_features(self, text: str) -> List[str]:
        """
        Predict which SERP features this keyword might trigger

        Args:
            text: Input text

        Returns:
            List of likely SERP features
        """
        text_lower = text.lower()
        triggered_features = []

        for feature, patterns in self.serp_features.items():
            for pattern in patterns:
                if pattern in text_lower:
                    triggered_features.append(feature)
                    break

        return triggered_features

    def classify_keyword_type(self, text: str) -> str:
        """
        Classify keyword type

        Args:
            text: Input text

        Returns:
            Keyword type classification
        """
        word_count = len(text.split())

        if word_count == 1:
            return 'head_term'
        elif word_count == 2:
            return 'body_keyword'
        elif word_count >= 3:
            return 'long_tail'
        else:
            return 'unknown'

    def is_long_tail(self, text: str) -> bool:
        """Check if keyword is long-tail (3+ words)"""
        return len(text.split()) >= 3


# Example usage
if __name__ == "__main__":
    transformer = SEOTransformer()

    # Test with different keyword types
    test_keywords = [
        "SEO",  # Head term
        "SEO tools",  # Body keyword
        "best SEO tools for 2024",  # Long-tail
        "how to improve SEO rankings",  # Informational
        "buy SEO software",  # Transactional
    ]

    for keyword in test_keywords:
        print(f"\n{'=' * 60}")
        print(f"Analyzing: {keyword}")
        print('=' * 60)

        result = transformer.transform(keyword)

        print(f"\nIntent: {result['intent']['primary']} ({result['intent']['confidence']:.2f})")
        print(f"Difficulty: {result['difficulty']['level']} ({result['difficulty']['score']:.2f})")
        print(f"Time to Rank: {result['difficulty']['estimated_time_to_rank']}")
        print(f"Keyword Type: {result['keyword_type']}")
        print(f"Long-tail: {result['is_long_tail']}")
        print(f"SERP Features: {', '.join(result['serp_features']) if result['serp_features'] else 'None'}")
        print(f"\nTop Keywords:")
        for kw in result['keywords'][:5]:
            print(f"  - {kw['keyword']} ({kw['type']}, {kw['confidence']:.2f})")
