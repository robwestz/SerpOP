"""Ahrefs Backlinks CSV adapter for SEO Analyst App.
Robust CSV parsing with strict column validation and mapping.
"""
import sys
import argparse
from pathlib import Path
from datetime import datetime
import polars as pl
import duckdb
from typing import Optional, Dict, List, Tuple

# Add parent directory to path for imports
sys.path.append(str(Path(__file__).parent.parent.parent))
from ingest.url_canon import canonicalize_url


class AhrefsBacklinksAdapter:
    """Adapter for ingesting Ahrefs backlinks CSV exports."""
    
    # Required column mappings (Ahrefs CSV -> our schema)
    COLUMN_MAPPINGS = {
        'referring page url': 'src_url',
        'referring page': 'src_url',  # Alternative name
        'referring domain': 'src_domain',
        'target url': 'dst_url',
        'target': 'dst_url',  # Alternative name
        'anchor': 'anchor_text',
        'anchor text': 'anchor_text',  # Alternative name
        'type': 'rel',
        'link type': 'rel',  # Alternative name
        'first seen': 'first_seen',
        'last seen': 'last_seen'
    }
    
    # Rel type normalization
    REL_MAPPING = {
        'dofollow': 'dofollow',
        'nofollow': 'nofollow',
        'ugc': 'UGC',
        'sponsored': 'sponsored',
        'follow': 'dofollow',  # Some exports use 'follow' instead
        'text': 'dofollow',    # Default for text links
        'image': 'dofollow',   # Default for image links
    }
    
    def __init__(self, db_path: str = "seo_analyst.db"):
        """Initialize adapter with database connection."""
        self.db_path = db_path
        self.con = duckdb.connect(db_path)
        self._ensure_table()
        
    def _ensure_table(self):
        """Ensure backlinks table exists."""
        self.con.execute("""
            CREATE TABLE IF NOT EXISTS backlinks (
                id INTEGER,
                customer_id VARCHAR,
                src_url VARCHAR,
                src_domain VARCHAR,
                dst_url VARCHAR,
                target_domain VARCHAR,
                anchor_text VARCHAR,
                rel VARCHAR,
                first_seen DATE,
                last_seen DATE,
                source VARCHAR DEFAULT 'ahrefs',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

    def validate_columns(self, df: pl.DataFrame) -> Tuple[Dict[str, str], List[str]]:
        """
        Validate required columns exist in DataFrame.
        Returns mapping dict and list of missing columns.
        """
        df_columns_lower = {col.lower(): col for col in df.columns}
        
        mapping = {}
        missing = []
        
        # Check each required mapping
        for ahrefs_col, our_col in self.COLUMN_MAPPINGS.items():
            if ahrefs_col in df_columns_lower:
                actual_col = df_columns_lower[ahrefs_col]
                if actual_col not in mapping.values():  # Avoid duplicates
                    mapping[actual_col] = our_col
                    
        # Determine what's actually missing
        mapped_targets = set(mapping.values())
        required_targets = {'src_url', 'src_domain', 'dst_url', 'anchor_text', 'rel', 'first_seen', 'last_seen'}
        missing_targets = required_targets - mapped_targets
        
        if missing_targets:
            # Provide helpful error message with actual columns
            missing_msg = []
            for target in missing_targets:
                possible = [k for k, v in self.COLUMN_MAPPINGS.items() if v == target]
                missing_msg.append(f"{target} (look for: {', '.join(possible)})")
            missing = missing_msg
            
        return mapping, missing
        
    def process_file(self, file_path: str, customer_id: str, batch_size: int = 10000) -> Dict[str, int]:
        """
        Process Ahrefs backlinks CSV file and insert to database.
        
        Args:
            file_path: Path to CSV file
            customer_id: Customer identifier
            batch_size: Number of rows to process at once
            
        Returns:
            Dict with processing statistics
        """
        stats = {
            'total_rows': 0,
            'inserted_rows': 0,
            'failed_rows': 0,
            'duplicate_rows': 0
        }
        
        # Read CSV with Polars
        try:
            df = pl.read_csv(file_path, ignore_errors=True, truncate_ragged_lines=True)
        except Exception as e:
            raise ValueError(f"Failed to read CSV file: {e}")
            
        stats['total_rows'] = len(df)
        
        # Validate columns
        mapping, missing = self.validate_columns(df)
        if missing:
            raise ValueError(
                f"Missing required columns in CSV. Missing mappings for: {', '.join(missing)}. "
                f"Available columns: {', '.join(df.columns)}"
            )
            
        # Rename columns according to mapping
        df = df.rename(mapping)
        
        # Select only needed columns
        needed_cols = list(set(mapping.values()))
        df = df.select(needed_cols)
        
        # Process data
        processed_data = []
        
        for row in df.iter_rows(named=True):
            try:
                # Canonicalize URLs
                src_url = canonicalize_url(row.get('src_url', ''))
                dst_url = canonicalize_url(row.get('dst_url', ''))
                
                if not src_url or not dst_url:
                    stats['failed_rows'] += 1
                    continue
                    
                # Extract domains
                src_domain = row.get('src_domain', '')
                if not src_domain and src_url:
                    # Extract from URL if not provided
                    from urllib.parse import urlparse
                    src_domain = urlparse(src_url).netloc
                    
                target_domain = ''
                if dst_url:
                    from urllib.parse import urlparse
                    target_domain = urlparse(dst_url).netloc
                    
                # Normalize rel type
                rel_raw = str(row.get('rel', 'dofollow')).lower()
                rel = self.REL_MAPPING.get(rel_raw, 'dofollow')
                
                # Parse dates
                first_seen = self._parse_date(row.get('first_seen'))
                last_seen = self._parse_date(row.get('last_seen'))
                
                processed_data.append({
                    'customer_id': customer_id,
                    'src_url': src_url,
                    'src_domain': src_domain.lower(),
                    'dst_url': dst_url,
                    'target_domain': target_domain.lower(),
                    'anchor_text': row.get('anchor_text', ''),
                    'rel': rel,
                    'first_seen': first_seen,
                    'last_seen': last_seen,
                    'source': 'ahrefs'
                })
                
                # Insert in batches
                if len(processed_data) >= batch_size:
                    self._insert_batch(processed_data)
                    stats['inserted_rows'] += len(processed_data)
                    processed_data = []
                    
            except Exception as e:
                stats['failed_rows'] += 1
                continue
                
        # Insert remaining data
        if processed_data:
            self._insert_batch(processed_data)
            stats['inserted_rows'] += len(processed_data)
            
        return stats
        
    def _parse_date(self, date_str: Optional[str]) -> Optional[str]:
        """Parse date string to standard format."""
        if not date_str:
            return None
            
        # Try common date formats
        formats = [
            '%Y-%m-%d',
            '%d/%m/%Y',
            '%m/%d/%Y',
            '%Y/%m/%d',
            '%d-%m-%Y',
            '%d.%m.%Y'
        ]
        
        for fmt in formats:
            try:
                dt = datetime.strptime(str(date_str), fmt)
                return dt.strftime('%Y-%m-%d')
            except ValueError:
                continue
                
        return None
        
    def _insert_batch(self, data: List[Dict]):
        """Insert batch of data to database."""
        if not data:
            return

        # Convert to Polars DataFrame and use Arrow table for fast DuckDB insertion
        insert_df = pl.DataFrame(data)

        try:
            # Polars -> Arrow -> register in DuckDB
            arrow_table = insert_df.to_arrow()
            self.con.register('temp_backlinks', arrow_table)
        except Exception:
            # Fallback to pandas if arrow/pyarrow not available
            import pandas as pd
            insert_df_pd = pd.DataFrame(data)
            self.con.register('temp_backlinks', insert_df_pd)

        # Insert with conflict handling (skip duplicates)
        self.con.execute("""
            INSERT INTO backlinks (
                customer_id, src_url, src_domain, dst_url, target_domain,
                anchor_text, rel, first_seen, last_seen, source
            )
            SELECT DISTINCT
                customer_id, src_url, src_domain, dst_url, target_domain,
                anchor_text, rel, first_seen, last_seen, source
            FROM temp_backlinks
            WHERE NOT EXISTS (
                SELECT 1 FROM backlinks b
                WHERE b.src_url = temp_backlinks.src_url
                AND b.dst_url = temp_backlinks.dst_url
                AND b.customer_id = temp_backlinks.customer_id
            )
        """)

        self.con.unregister('temp_backlinks')
        

def main():
    """CLI interface for Ahrefs adapter."""
    parser = argparse.ArgumentParser(description='Import Ahrefs backlinks CSV')
    parser.add_argument('--file', required=True, help='Path to CSV file')
    parser.add_argument('--customer', required=True, help='Customer ID')
    parser.add_argument('--db', default='seo_analyst.db', help='Database path')
    
    args = parser.parse_args()
    
    adapter = AhrefsBacklinksAdapter(args.db)
    
    try:
        stats = adapter.process_file(args.file, args.customer)
        print(f"Import completed successfully:")
        print(f"  Total rows: {stats['total_rows']}")
        print(f"  Inserted: {stats['inserted_rows']}")
        print(f"  Failed: {stats['failed_rows']}")
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
        

if __name__ == "__main__":
    main()
