"""Tests for anchor policy analysis."""
import pytest
import duckdb
import tempfile
from algos.anchor_policy import AnchorPolicyAnalyzer


class TestAnchorPolicy:
    """Test anchor policy algorithm."""
    
    @pytest.fixture
    def test_db(self):
        """Create test database with sample data."""
        con = duckdb.connect(':memory:')
        
        # Create table
        con.execute("""
            CREATE TABLE backlinks (
                dst_url VARCHAR,
                anchor_text VARCHAR,
                target_domain VARCHAR
            )
        """)
        
        # Insert test data
        test_data = [
            # URL with exact match problem
            ('https://example.com/seo-guide', 'seo guide', 'example.com'),
            ('https://example.com/seo-guide', 'seo guide', 'example.com'),
            ('https://example.com/seo-guide', 'seo guide', 'example.com'),
            ('https://example.com/seo-guide', 'best seo guide tips', 'example.com'),
            ('https://example.com/seo-guide', 'example.com', 'example.com'),
            ('https://example.com/seo-guide', 'click here', 'example.com'),
            ('https://example.com/seo-guide', 'https://example.com/seo-guide', 'example.com'),
            ('https://example.com/seo-guide', 'learn more', 'example.com'),
            ('https://example.com/seo-guide', 'Example Official', 'example.com'),
            ('https://example.com/seo-guide', 'visit Example', 'example.com'),
            ('https://example.com/seo-guide', 'read more', 'example.com'),
        ]
        
        for url, anchor, domain in test_data:
            con.execute("INSERT INTO backlinks VALUES (?, ?, ?)", [url, anchor, domain])
            
        yield con
        
    def test_anchor_distribution(self, test_db):
        """Test anchor distribution calculation."""
        analyzer = AnchorPolicyAnalyzer(test_db)
        results = analyzer.analyze(min_links=10)
        
        assert len(results) == 1
        result = results[0]
        
        assert result.target_url == 'https://example.com/seo-guide'
        assert result.total_links == 11
        
        # Check distribution
        assert result.anchor_distribution['exact'] > 20  # Should be high
        assert result.anchor_distribution['brand'] > 0
        assert result.anchor_distribution['generic'] > 0
        
    def test_violations_detection(self, test_db):
        """Test policy violation detection."""
        analyzer = AnchorPolicyAnalyzer(test_db)
        results = analyzer.analyze(min_links=10)
        
        result = results[0]
        assert len(result.violations) > 0
        assert any('Exact match' in v for v in result.violations)
