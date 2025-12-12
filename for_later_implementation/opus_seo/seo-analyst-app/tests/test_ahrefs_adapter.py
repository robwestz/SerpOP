"""Tests for Ahrefs adapter."""
import pytest
import tempfile
import polars as pl
import duckdb
import os
import shutil
from ingest.adapters.ahrefs_backlinks import AhrefsBacklinksAdapter


class TestAhrefsAdapter:
    """Test Ahrefs CSV adapter."""
    
    @pytest.fixture
    def temp_db(self):
        """Create temporary database file inside a temp directory (Windows-safe)."""
        tmpdir = tempfile.mkdtemp()
        db_path = os.path.join(tmpdir, 'test.db')
        try:
            yield db_path
        finally:
            try:
                shutil.rmtree(tmpdir)
            except Exception:
                pass

    @pytest.fixture
    def sample_csv(self):
        """Create sample Ahrefs CSV."""
        data = {
            'Referring Page URL': [
                'https://source1.com/page1',
                'https://source2.com/page2'
            ],
            'Referring Domain': [
                'source1.com',
                'source2.com'
            ],
            'Target URL': [
                'https://target.com/page1',
                'https://target.com/page2'
            ],
            'Anchor': [
                'click here',
                'best guide'
            ],
            'Type': [
                'Dofollow',
                'Nofollow'
            ],
            'First Seen': [
                '2024-01-01',
                '2024-01-02'
            ],
            'Last Seen': [
                '2024-01-15',
                '2024-01-16'
            ]
        }
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as f:
            df = pl.DataFrame(data)
            df.write_csv(f.name)
            yield f.name
            try:
                os.remove(f.name)
            except Exception:
                pass

    def test_process_file(self, temp_db, sample_csv):
        """Test processing Ahrefs CSV file."""
        adapter = AhrefsBacklinksAdapter(temp_db)
        
        stats = adapter.process_file(sample_csv, 'test_customer')
        
        assert stats['total_rows'] == 2
        assert stats['inserted_rows'] == 2
        assert stats['failed_rows'] == 0
        
        # Verify data in database
        con = duckdb.connect(temp_db)
        result = con.execute("SELECT COUNT(*) FROM backlinks").fetchone()
        assert result[0] == 2
        
    def test_column_validation(self, temp_db):
        """Test column validation."""
        adapter = AhrefsBacklinksAdapter(temp_db)
        
        # Missing columns
        df = pl.DataFrame({'wrong_column': ['value']})
        mapping, missing = adapter.validate_columns(df)
        
        assert len(missing) > 0
        assert 'src_url' in str(missing)
