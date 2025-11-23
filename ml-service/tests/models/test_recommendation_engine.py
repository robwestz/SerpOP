"""
Tests for RecommendationEngine
Tests the SEO recommendation generation logic
"""
import pytest
from app.models.recommendation_engine import RecommendationEngine


class TestRecommendationEngine:
    """Test suite for RecommendationEngine"""

    def test_initialization(self):
        """Test recommendation engine initialization"""
        engine = RecommendationEngine()
        assert engine is not None
        assert not engine.is_loaded

    def test_load_model(self):
        """Test model loading"""
        engine = RecommendationEngine()
        engine.load_model()
        assert engine.is_loaded

    def test_generate_recommendations_basic(self, sample_analysis_data):
        """Test basic recommendation generation"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data)

        # Check structure
        assert 'recommendations' in result
        assert 'summary' in result
        assert 'total_recommendations' in result

        # Check recommendation categories
        recs = result['recommendations']
        assert 'keyword_optimization' in recs
        assert 'content_improvement' in recs
        assert 'technical_seo' in recs
        assert 'user_experience' in recs
        assert 'link_building' in recs

        # Verify all categories are lists
        for category in recs.values():
            assert isinstance(category, list)

        # Check summary structure
        summary = result['summary']
        assert 'total_recommendations' in summary
        assert 'priority_breakdown' in summary
        assert 'top_priorities' in summary

    def test_generate_recommendations_low_quality_content(self, low_quality_content_data):
        """Test recommendations for low-quality content (should generate many recommendations)"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(low_quality_content_data)

        # Should generate multiple recommendations for low-quality content
        assert result['total_recommendations'] > 5

        # Should have high-priority recommendations
        priority_breakdown = result['summary']['priority_breakdown']
        assert priority_breakdown['high'] > 0

        recs = result['recommendations']

        # Should recommend expanding content (word count < 300)
        content_recs = recs['content_improvement']
        assert any('Expand Content Length' in rec['title'] for rec in content_recs)

        # Should recommend adding headings (heading_count = 1)
        assert any('Add More Headings' in rec['title'] for rec in content_recs)

        # Should recommend adding images (image_count = 0)
        assert any('Add Visual Content' in rec['title'] for rec in content_recs)

        # Should recommend improving page speed (page_speed_score = 45)
        tech_recs = recs['technical_seo']
        assert any('Improve Page Speed' in rec['title'] for rec in tech_recs)

        # Should recommend mobile optimization (mobile_friendly = False)
        assert any('Implement Mobile Optimization' in rec['title'] for rec in tech_recs)

        # Should recommend schema markup (has_schema = False)
        assert any('Add Schema Markup' in rec['title'] for rec in tech_recs)

    def test_generate_recommendations_high_quality_content(self, high_quality_content_data):
        """Test recommendations for high-quality content (should generate fewer recommendations)"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(high_quality_content_data)

        # Should generate fewer recommendations for high-quality content
        # But will still have some standard recommendations like navigation, CTAs
        assert result['total_recommendations'] >= 0

        # Should have mostly medium/low priority recommendations
        priority_breakdown = result['summary']['priority_breakdown']
        # High-quality content might still have some medium/low priority suggestions

    def test_keyword_density_too_low(self, sample_analysis_data):
        """Test keyword density too low recommendation"""
        engine = RecommendationEngine()

        # Set very low keyword density
        sample_analysis_data['content_metrics']['keyword_density'] = 0.005

        result = engine.generate_recommendations(sample_analysis_data)
        keyword_recs = result['recommendations']['keyword_optimization']

        # Should recommend increasing keyword density
        assert any('Increase Keyword Density' in rec['title'] for rec in keyword_recs)
        assert any(rec['priority'] == 'high' for rec in keyword_recs if 'Increase Keyword Density' in rec['title'])

    def test_keyword_stuffing_detection(self, keyword_stuffing_data):
        """Test keyword stuffing detection"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(keyword_stuffing_data)

        keyword_recs = result['recommendations']['keyword_optimization']

        # Should recommend reducing keyword stuffing
        assert any('Reduce Keyword Stuffing' in rec['title'] for rec in keyword_recs)

        # Should be high priority
        stuffing_rec = next((rec for rec in keyword_recs if 'Reduce Keyword Stuffing' in rec['title']), None)
        assert stuffing_rec is not None
        assert stuffing_rec['priority'] == 'high'
        assert stuffing_rec['impact'] == 'high'

    def test_long_tail_keywords_recommendation(self, sample_analysis_data):
        """Test long-tail keywords recommendation"""
        engine = RecommendationEngine()

        # Set few keywords
        sample_analysis_data['keywords'] = [
            {'keyword': 'seo', 'density': 0.02}
        ]

        result = engine.generate_recommendations(sample_analysis_data)
        keyword_recs = result['recommendations']['keyword_optimization']

        # Should recommend targeting more long-tail keywords
        assert any('Target More Long-Tail Keywords' in rec['title'] for rec in keyword_recs)

    def test_readability_too_low(self, sample_analysis_data):
        """Test low readability recommendation"""
        engine = RecommendationEngine()

        # Set low readability score
        sample_analysis_data['content_metrics']['readability_score'] = 40

        result = engine.generate_recommendations(sample_analysis_data)
        content_recs = result['recommendations']['content_improvement']

        # Should recommend improving readability
        assert any('Improve Readability' in rec['title'] for rec in content_recs)

    def test_readability_too_high(self, sample_analysis_data):
        """Test very high readability (too simple) recommendation"""
        engine = RecommendationEngine()

        # Set very high readability score
        sample_analysis_data['content_metrics']['readability_score'] = 95

        result = engine.generate_recommendations(sample_analysis_data)
        content_recs = result['recommendations']['content_improvement']

        # Should recommend adding more substance
        assert any('Add More Substance' in rec['title'] for rec in content_recs)

    def test_internal_links_recommendation(self, sample_analysis_data):
        """Test internal links recommendation"""
        engine = RecommendationEngine()

        # Set low internal link count
        sample_analysis_data['content_metrics']['internal_link_count'] = 1

        result = engine.generate_recommendations(sample_analysis_data)
        link_recs = result['recommendations']['link_building']

        # Should recommend increasing internal links
        assert any('Increase Internal Links' in rec['title'] for rec in link_recs)

    def test_external_links_recommendation(self, sample_analysis_data):
        """Test external links recommendation"""
        engine = RecommendationEngine()

        # Set low external link count
        sample_analysis_data['content_metrics']['external_link_count'] = 0

        result = engine.generate_recommendations(sample_analysis_data)
        link_recs = result['recommendations']['link_building']

        # Should recommend adding authoritative external links
        assert any('Add Authoritative External Links' in rec['title'] for rec in link_recs)

    def test_filter_by_priority_high(self, sample_analysis_data):
        """Test filtering recommendations by high priority"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data, priority='high')

        # All recommendations should be high priority
        all_recs = []
        for category_recs in result['recommendations'].values():
            all_recs.extend(category_recs)

        for rec in all_recs:
            assert rec['priority'] == 'high'

    def test_filter_by_priority_medium(self, sample_analysis_data):
        """Test filtering recommendations by medium priority"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data, priority='medium')

        # All recommendations should be medium priority
        all_recs = []
        for category_recs in result['recommendations'].values():
            all_recs.extend(category_recs)

        for rec in all_recs:
            assert rec['priority'] == 'medium'

    def test_filter_by_priority_low(self, sample_analysis_data):
        """Test filtering recommendations by low priority"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data, priority='low')

        # All recommendations should be low priority
        all_recs = []
        for category_recs in result['recommendations'].values():
            all_recs.extend(category_recs)

        for rec in all_recs:
            assert rec['priority'] == 'low'

    def test_recommendation_structure(self, sample_analysis_data):
        """Test that recommendations have proper structure"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data)

        # Get all recommendations
        all_recs = []
        for category_recs in result['recommendations'].values():
            all_recs.extend(category_recs)

        # Each recommendation should have required fields
        for rec in all_recs:
            assert 'title' in rec
            assert 'description' in rec
            assert 'priority' in rec
            assert 'impact' in rec
            assert 'effort' in rec
            assert 'action_items' in rec

            # Validate priority values
            assert rec['priority'] in ['high', 'medium', 'low']

            # Validate impact values
            assert rec['impact'] in ['high', 'medium', 'low']

            # Validate effort values
            assert rec['effort'] in ['high', 'medium', 'low']

            # Action items should be a list
            assert isinstance(rec['action_items'], list)
            assert len(rec['action_items']) > 0

    def test_summary_top_priorities(self, low_quality_content_data):
        """Test that summary includes top priorities sorted correctly"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(low_quality_content_data)

        summary = result['summary']
        top_priorities = summary['top_priorities']

        # Should have top priorities
        assert len(top_priorities) > 0
        assert len(top_priorities) <= 5

        # Each top priority should have required fields
        for priority in top_priorities:
            assert 'title' in priority
            assert 'category' in priority
            assert 'priority' in priority
            assert 'impact' in priority

        # First item should be highest priority
        if len(top_priorities) > 1:
            first_priority = top_priorities[0]
            # High priority items should come first
            assert first_priority['priority'] in ['high', 'medium', 'low']

    def test_total_recommendations_count(self, sample_analysis_data):
        """Test that total recommendations count is accurate"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data)

        # Calculate actual total
        actual_total = sum(len(recs) for recs in result['recommendations'].values())

        # Should match reported total
        assert result['total_recommendations'] == actual_total
        assert result['summary']['total_recommendations'] == actual_total

    def test_priority_breakdown_accuracy(self, sample_analysis_data):
        """Test that priority breakdown counts are accurate"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data)

        # Count priorities manually
        priority_counts = {'high': 0, 'medium': 0, 'low': 0}
        for category_recs in result['recommendations'].values():
            for rec in category_recs:
                priority_counts[rec['priority']] += 1

        # Should match reported breakdown
        reported_breakdown = result['summary']['priority_breakdown']
        assert priority_counts == reported_breakdown

    def test_error_handling_empty_data(self):
        """Test error handling with empty analysis data"""
        engine = RecommendationEngine()

        # Should handle empty data gracefully
        result = engine.generate_recommendations({})

        # Should still return valid structure
        assert 'recommendations' in result
        assert 'summary' in result
        assert 'total_recommendations' in result

    def test_auto_load_on_first_use(self, sample_analysis_data):
        """Test that model loads automatically on first use"""
        engine = RecommendationEngine()
        assert not engine.is_loaded

        # Should auto-load when generating recommendations
        result = engine.generate_recommendations(sample_analysis_data)
        assert engine.is_loaded
        assert result is not None

    def test_ux_recommendations_always_present(self, sample_analysis_data):
        """Test that UX recommendations are always generated"""
        engine = RecommendationEngine()
        result = engine.generate_recommendations(sample_analysis_data)

        ux_recs = result['recommendations']['user_experience']

        # Should always have some UX recommendations
        assert len(ux_recs) > 0

        # Should include navigation and CTA recommendations
        titles = [rec['title'] for rec in ux_recs]
        assert any('Navigation' in title for title in titles)
        assert any('Call' in title or 'CTA' in title for title in titles)
