"""
Tests for Recommendations API Router
Tests FastAPI endpoints for SEO recommendations
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


class TestRecommendationsRouter:
    """Test suite for recommendations API endpoints"""

    def test_generate_recommendations_success(self, sample_analysis_data):
        """Test successful recommendation generation via API"""
        response = client.post(
            "/api/v1/recommendations/generate-recommendations",
            json={
                "analysis_data": sample_analysis_data,
                "priority": "all"
            }
        )

        assert response.status_code == 200
        data = response.json()

        # Verify response structure
        assert "recommendations" in data
        assert "summary" in data
        assert "total_recommendations" in data

        # Verify recommendation categories
        recs = data["recommendations"]
        assert "keyword_optimization" in recs
        assert "content_improvement" in recs
        assert "technical_seo" in recs
        assert "user_experience" in recs
        assert "link_building" in recs

    def test_generate_recommendations_high_priority_filter(self, low_quality_content_data):
        """Test filtering by high priority"""
        response = client.post(
            "/api/v1/recommendations/generate-recommendations",
            json={
                "analysis_data": low_quality_content_data,
                "priority": "high"
            }
        )

        assert response.status_code == 200
        data = response.json()

        # Collect all recommendations
        all_recs = []
        for category_recs in data["recommendations"].values():
            all_recs.extend(category_recs)

        # All should be high priority
        for rec in all_recs:
            assert rec["priority"] == "high"

    def test_generate_recommendations_medium_priority_filter(self, sample_analysis_data):
        """Test filtering by medium priority"""
        response = client.post(
            "/api/v1/recommendations/generate-recommendations",
            json={
                "analysis_data": sample_analysis_data,
                "priority": "medium"
            }
        )

        assert response.status_code == 200
        data = response.json()

        # Collect all recommendations
        all_recs = []
        for category_recs in data["recommendations"].values():
            all_recs.extend(category_recs)

        # All should be medium priority
        for rec in all_recs:
            assert rec["priority"] == "medium"

    def test_generate_recommendations_invalid_data(self):
        """Test with invalid request data"""
        response = client.post(
            "/api/v1/recommendations/generate-recommendations",
            json={}  # Missing required field
        )

        # Should return validation error
        assert response.status_code == 422

    def test_generate_recommendations_default_priority(self, sample_analysis_data):
        """Test default priority filter (all)"""
        response = client.post(
            "/api/v1/recommendations/generate-recommendations",
            json={
                "analysis_data": sample_analysis_data
                # priority defaults to "all"
            }
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total_recommendations"] >= 0

    def test_extract_topics_success(self, sample_text_for_topics):
        """Test topic extraction endpoint"""
        response = client.post(
            "/api/v1/recommendations/extract-topics",
            json={
                "text": sample_text_for_topics,
                "max_topics": 10,
                "include_entities": True,
                "include_keyphrases": True
            }
        )

        assert response.status_code == 200
        # Topic extraction should return topics data
        data = response.json()
        assert data is not None

    def test_extract_topics_minimal_params(self, sample_text_for_topics):
        """Test topic extraction with minimal parameters"""
        response = client.post(
            "/api/v1/recommendations/extract-topics",
            json={
                "text": sample_text_for_topics
            }
        )

        assert response.status_code == 200

    def test_extract_topics_text_too_short(self):
        """Test topic extraction with text that's too short"""
        response = client.post(
            "/api/v1/recommendations/extract-topics",
            json={
                "text": "short"  # Less than 10 characters
            }
        )

        # Should return validation error
        assert response.status_code == 422

    def test_analyze_sentiment_success(self):
        """Test sentiment analysis endpoint"""
        response = client.post(
            "/api/v1/recommendations/analyze-sentiment",
            json={
                "text": "This is a great product! I love it."
            }
        )

        assert response.status_code == 200
        data = response.json()
        assert data is not None

    def test_extract_relationships_success(self):
        """Test relationship extraction endpoint"""
        response = client.post(
            "/api/v1/recommendations/extract-relationships",
            json={
                "text": "Google launched a new search algorithm. The update improves ranking quality."
            }
        )

        assert response.status_code == 200
        data = response.json()
        assert "relationships" in data
        assert "total" in data

    def test_extract_questions_success(self):
        """Test question extraction endpoint"""
        response = client.post(
            "/api/v1/recommendations/extract-questions",
            json={
                "text": "What is SEO? How does it work? SEO is important for websites."
            }
        )

        assert response.status_code == 200
        data = response.json()
        assert "questions" in data
        assert "total" in data

    def test_summarize_content_success(self):
        """Test content summarization endpoint"""
        long_text = """
        Search engine optimization is a critical aspect of digital marketing.
        It involves optimizing websites to rank higher in search results.
        This includes on-page optimization, technical SEO, and link building.
        Content quality is also very important for SEO success.
        """

        response = client.post(
            "/api/v1/recommendations/summarize",
            json={
                "text": long_text,
                "num_sentences": 2
            }
        )

        assert response.status_code == 200
        data = response.json()
        assert "summary" in data
        assert "original_length" in data
        assert "summary_length" in data

    def test_summarize_content_text_too_short(self):
        """Test summarization with text that's too short"""
        response = client.post(
            "/api/v1/recommendations/summarize",
            json={
                "text": "Short text",  # Less than 50 characters
                "num_sentences": 2
            }
        )

        # Should return validation error
        assert response.status_code == 422

    def test_summarize_content_invalid_num_sentences(self):
        """Test summarization with invalid number of sentences"""
        response = client.post(
            "/api/v1/recommendations/summarize",
            json={
                "text": "This is a longer text that meets the minimum length requirement for testing.",
                "num_sentences": 20  # Exceeds maximum of 10
            }
        )

        # Should return validation error
        assert response.status_code == 422

    def test_response_models(self, sample_analysis_data):
        """Test that responses match defined models"""
        response = client.post(
            "/api/v1/recommendations/generate-recommendations",
            json={
                "analysis_data": sample_analysis_data,
                "priority": "all"
            }
        )

        assert response.status_code == 200
        data = response.json()

        # Should match RecommendationResponse model
        assert isinstance(data["recommendations"], dict)
        assert isinstance(data["summary"], dict)
        assert isinstance(data["total_recommendations"], int)
