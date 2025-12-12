"""Integration tests for recommendations engine."""
import pytest
import tempfile
import duckdb
from pathlib import Path
from algos.recommendations import RecommendationEngine


class TestRecommendationsIntegration:
    """Test full recommendations workflow."""
    
    @pytest.fixture
    def test_db_with_data(self):
        """Create test database with comprehensive data."""
        con = duckdb.connect(':memory:')
        
        # Create all required tables
        con.execute("""
            CREATE TABLE priority_pages (
                url VARCHAR,
                priority_score DOUBLE
            )
        """)
        
        con.execute("""
            CREATE TABLE backlinks (
                dst_url VARCHAR,
                src_url VARCHAR,
                src_domain VARCHAR,
                anchor_text VARCHAR,
                target_domain VARCHAR,
                rel VARCHAR
            )
        """)
        
        con.execute("""
            CREATE TABLE pagespeed (
                url VARCHAR,
                strategy VARCHAR,
                fetched_at TIMESTAMP,
                score DOUBLE,
                lcp_ms INTEGER,
                cls DOUBLE
            )
        """)
        
        con.execute("""
            CREATE TABLE gsc_performance (
                url VARCHAR,
                day DATE,
                position DOUBLE,
                ctr DOUBLE,
                clicks INTEGER,
                impressions INTEGER
            )
        """)
        
        # Insert test data
        # Priority pages with low coverage
        con.execute("""
            INSERT INTO priority_pages VALUES
            ('https://example.com/important-page', 0.9),
            ('https://example.com/another-page', 0.8)
        """)
        
        # Backlinks with poor anchor distribution
        for i in range(20):
            if i < 15:  # 75% exact match - policy violation
                anchor = 'important page'
            else:
                anchor = 'click here'
                
            con.execute("""
                INSERT INTO backlinks VALUES
                (?, ?, ?, ?, ?, ?)
            """, ['https://example.com/important-page', f'https://site{i}.com/page',
                  f'site{i}.com', anchor, 'example.com', 'dofollow'])
                  
        yield con
        
    def test_full_recommendation_run(self, test_db_with_data, tmp_path):
        """Test complete recommendation generation."""
        engine = RecommendationEngine(test_db_with_data, str(tmp_path))
        recommendations = engine.run()
        
        # Should have recommendations
        assert len(recommendations) > 0
        
        # Check recommendation structure
        for rec in recommendations:
            assert 'type' in rec
            assert 'severity' in rec
            assert 'target_url' in rec
            assert 'action' in rec
            assert 'reason' in rec
            assert 'metrics' in rec
            
        # Check output files created
        assert (tmp_path / 'recommendations.json').exists()
        
    def test_recommendation_types(self, test_db_with_data, tmp_path):
        """Test different recommendation types generated."""
        engine = RecommendationEngine(test_db_with_data, str(tmp_path))
        recommendations = engine.run()
        
        types = {rec['type'] for rec in recommendations}
        
        # Should have at least coverage and anchor policy
        assert 'coverage' in types
        assert 'anchor_policy' in types
