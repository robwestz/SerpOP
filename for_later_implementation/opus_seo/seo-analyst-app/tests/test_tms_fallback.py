"""Tests for TMS embeddings with fallback."""
import pytest
import duckdb
from algos.tms_embeddings import TMSScorer


class TestTMSFallback:
    """Test TMS scoring with heuristic fallback."""
    
    @pytest.fixture
    def test_db(self):
        """Create test database."""
        con = duckdb.connect(':memory:')
        
        con.execute("""
            CREATE TABLE backlinks (
                dst_url VARCHAR,
                src_url VARCHAR,
                anchor_text VARCHAR,
                target_domain VARCHAR
            )
        """)
        
        # Insert test data
        test_data = [
            ('https://example.com/seo-tools', 'https://blog.com/p1', 'seo tools', 'example.com'),
            ('https://example.com/seo-tools', 'https://blog.com/p2', 'best tools for seo', 'example.com'),
            ('https://example.com/seo-tools', 'https://blog.com/p3', 'click here', 'example.com'),
            ('https://example.com/marketing', 'https://site.com/p1', 'marketing', 'example.com'),
            ('https://example.com/marketing', 'https://site.com/p2', 'example.com', 'example.com'),
        ]
        
        for dst, src, anchor, domain in test_data:
            con.execute("INSERT INTO backlinks VALUES (?, ?, ?, ?)", [dst, src, anchor, domain])
            
        yield con
        
    def test_heuristic_scoring(self, test_db):
        """Test heuristic scoring when embeddings not available."""
        scorer = TMSScorer(test_db, use_embeddings=False)
        results = scorer.score_links()
        
        assert len(results) > 0
        assert 'tms_score' in results.columns
        assert 'method' in results.columns
        
        # Check all scores use heuristic method
        assert all(results['method'] == 'heuristic')
        
        # Check score ranges
        assert all(0 <= score <= 1 for score in results['tms_score'])
        
        # Verify exact matches get high scores
        exact_matches = results.filter(results['anchor_text'] == 'marketing')
        assert len(exact_matches) > 0
        assert exact_matches['tms_score'][0] > 0.7
