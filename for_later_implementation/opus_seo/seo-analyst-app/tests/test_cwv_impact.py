"""Tests for CWV impact analysis."""
import pytest
import duckdb
from datetime import datetime, timedelta
from algos.cwv_impact import CWVImpactAnalyzer


class TestCWVImpact:
    """Test CWV impact correlation analysis."""
    
    @pytest.fixture
    def test_db(self):
        """Create test database with sample data."""
        con = duckdb.connect(':memory:')
        
        # Create tables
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
        
        # Insert correlated test data
        base_date = datetime.now().date()
        test_url = 'https://example.com/test-page'
        
        # PageSpeed scores (declining)
        for i in range(10):
            date = base_date - timedelta(days=20-i*2)
            score = 80 - i*5  # Declining score
            lcp = 2000 + i*200  # Worsening LCP
            
            con.execute("""
                INSERT INTO pagespeed VALUES (?, ?, ?, ?, ?, ?)
            """, [test_url, 'mobile', date, score, lcp, 0.1 + i*0.01])
            
        # GSC data (position worsening with lag)
        for i in range(15):
            date = base_date - timedelta(days=15-i)
            # Position gets worse as score declined (with lag)
            position = 10 + max(0, (i-7)) * 2  
            ctr = 0.1 - max(0, (i-7)) * 0.01
            
            con.execute("""
                INSERT INTO gsc_performance VALUES (?, ?, ?, ?, ?, ?)
            """, [test_url, date, position, ctr, 100-i*5, 1000])
            
        yield con
        
    def test_correlation_detection(self, test_db):
        """Test correlation between CWV and performance."""
        analyzer = CWVImpactAnalyzer(test_db)
        results = analyzer.analyze(lag_days=7, min_data_points=5)
        
        assert len(results) > 0
        
        row = results.row(0, named=True)
        assert row['url'] == 'https://example.com/test-page'
        assert row['impact_score'] > 0  # Should detect impact
        assert row['n_points'] >= 5
        assert 'recommendation_text' in row
        
    def test_empty_data(self, test_db):
        """Test handling of empty data."""
        # Clear tables
        test_db.execute("DELETE FROM pagespeed")
        test_db.execute("DELETE FROM gsc_performance")
        
        analyzer = CWVImpactAnalyzer(test_db)
        results = analyzer.analyze()
        
        assert len(results) == 0
