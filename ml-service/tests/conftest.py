"""
Shared test fixtures for ML Service tests
"""
import pytest
from typing import Dict, List


@pytest.fixture
def sample_keywords() -> List[str]:
    """Sample keywords for testing clustering"""
    return [
        "seo optimization",
        "search engine optimization",
        "seo best practices",
        "keyword research",
        "keyword analysis",
        "keyword strategy",
        "content marketing",
        "content strategy",
        "content creation",
        "link building",
        "backlink analysis",
        "link acquisition",
        "on page seo",
        "technical seo",
        "seo audit",
        "rank tracking",
        "serp analysis",
        "search rankings"
    ]


@pytest.fixture
def sample_analysis_data() -> Dict:
    """Sample analysis data for recommendation generation"""
    return {
        'content_score': {
            'overall_score': 75,
            'readability': 65,
            'seo_score': 80
        },
        'keywords': [
            {'keyword': 'seo optimization', 'density': 0.02},
            {'keyword': 'search engine', 'density': 0.015}
        ],
        'content_metrics': {
            'word_count': 1200,
            'keyword_density': 0.02,
            'readability_score': 65,
            'heading_count': 5,
            'image_count': 3,
            'internal_link_count': 4,
            'external_link_count': 2
        },
        'technical_metrics': {
            'page_speed_score': 75,
            'mobile_friendly': True,
            'has_schema': False
        }
    }


@pytest.fixture
def low_quality_content_data() -> Dict:
    """Sample data for low-quality content (triggers many recommendations)"""
    return {
        'content_score': {
            'overall_score': 35,
            'readability': 40,
            'seo_score': 30
        },
        'keywords': [
            {'keyword': 'test', 'density': 0.005}
        ],
        'content_metrics': {
            'word_count': 250,
            'keyword_density': 0.005,
            'readability_score': 40,
            'heading_count': 1,
            'image_count': 0,
            'internal_link_count': 1,
            'external_link_count': 0
        },
        'technical_metrics': {
            'page_speed_score': 45,
            'mobile_friendly': False,
            'has_schema': False
        }
    }


@pytest.fixture
def high_quality_content_data() -> Dict:
    """Sample data for high-quality content (triggers fewer recommendations)"""
    return {
        'content_score': {
            'overall_score': 90,
            'readability': 85,
            'seo_score': 95
        },
        'keywords': [
            {'keyword': 'seo', 'density': 0.02},
            {'keyword': 'optimization', 'density': 0.018},
            {'keyword': 'content', 'density': 0.015},
            {'keyword': 'marketing', 'density': 0.012},
            {'keyword': 'strategy', 'density': 0.01}
        ],
        'content_metrics': {
            'word_count': 2500,
            'keyword_density': 0.02,
            'readability_score': 70,
            'heading_count': 8,
            'image_count': 5,
            'internal_link_count': 10,
            'external_link_count': 5
        },
        'technical_metrics': {
            'page_speed_score': 95,
            'mobile_friendly': True,
            'has_schema': True
        }
    }


@pytest.fixture
def keyword_stuffing_data() -> Dict:
    """Sample data with keyword stuffing"""
    return {
        'content_score': {
            'overall_score': 50,
            'readability': 60,
            'seo_score': 40
        },
        'keywords': [
            {'keyword': 'seo', 'density': 0.08}
        ],
        'content_metrics': {
            'word_count': 1000,
            'keyword_density': 0.08,  # Too high
            'readability_score': 60,
            'heading_count': 4,
            'image_count': 2,
            'internal_link_count': 3,
            'external_link_count': 2
        },
        'technical_metrics': {
            'page_speed_score': 80,
            'mobile_friendly': True,
            'has_schema': True
        }
    }


@pytest.fixture
def sample_text_for_topics() -> str:
    """Sample text for topic extraction tests"""
    return """
    Search engine optimization (SEO) is the process of improving the quality and quantity
    of website traffic to a website or a web page from search engines. SEO targets unpaid
    traffic (known as "natural" or "organic" results) rather than direct traffic or paid traffic.

    Effective SEO strategies include keyword research, content creation, and link building.
    Google Analytics and Google Search Console are essential tools for tracking SEO performance.
    Technical SEO focuses on website architecture, mobile optimization, and page speed.
    """
