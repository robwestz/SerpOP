"""
Semrush Backlinks CSV adapter for SEO Analyst App.
Handles Semrush export format with proper column mapping.
"""
import sys
import argparse
from pathlib import Path
from datetime import datetime
import polars as pl
import duckdb
from typing import Optional, Dict, List, Tuple

sys.path.append(str(Path(__file__).parent.parent.parent))
from ingest.url_canon import canonicalize_url


class SemrushBacklinksAdapter:
    """Adapter for ingesting Semrush backlinks CSV exports."""
    
    # Column mappings for Semrush format
    COLUMN_MAPPINGS = {
        'source url': 'src_url',
        'source': 'src_url',  # Alternative
        'source domain': 'src_domain',
        'target url': 'dst_url',
        'target': 'dst_url',  # Alternative
        'anchor': 'anchor_text',
        'anchor text': 'anchor_text',  # Alternative
        'type': 'rel',
        'link type': 'rel',  # Alternative
        'first seen': 'first_seen',
        'last seen': 'last_seen',
        'first found': 'first_seen',  # Semrush alternative
        'last found': 'last_seen'     # Semrush alternative
    }
    
    # Rel type normalization for Semrush
    REL_MAPPING = {
        'follow': 'dofollow',
        'nofollow': 'nofollow',
        'ugc': 'UGC',
        'sponsored': 'sponsored',
        'text': 'dofollow',
        'image': 'dofollow',
        'form': 'dofollow',
        'redirect': 'dofollow'
    }
    
    def __init__(self, db_path: str = "seo_analyst.db"):
        """Initialize adapter."""
        self.db_path = db_path
        self.con = duckdb.connect(db_path)
        self._ensure_table()
        
    def _ensure_table(self):
        """Ensure backlinks table exists."""
        self.con.execute("""
            CREATE TABLE IF NOT EXISTS backlinks (
                id INTEGER PRIMARY KEY DEFAULT nextval('backlinks_seq'),
                customer_id VARCHAR,
                src_url VARCHAR,
                src_domain VARCHAR,
                dst_url VARCHAR,
                target_domain VARCHAR,
                anchor_text VARCHAR,
                rel VARCHAR,
                first_seen DATE,
                last_seen DATE,
                source VARCHAR DEFAULT 'semrush',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        self.con.execute("""
            CREATE SEQUENCE IF NOT EXISTS backlinks_seq
        """)
        
    def validate_columns(self, df: pl.DataFrame) -> Tuple[Dict[str, str], List[str]]:
        """Validate and map columns."""
        df_columns_lower = {col.lower(): col for col in df.columns}
        
        mapping = {}
        missing = []
        
        # Check each required mapping
        for semrush_col, our_col in self.COLUMN_MAPPINGS.items():
            if semrush_col in df_columns_lower:
                actual_col = df_columns_lower[semrush_col]
                if actual_col not in mapping.values():
                    mapping[actual_col] = our_col
                    
        # Check what's missing
        mapped_targets = set(mapping.values())
        required_targets = {'src_url', 'src_domain', 'dst_url', 'anchor_text', 'rel', 'first_seen', 'last_seen'}
        missing_targets = required_targets - mapped_targets
        
        if missing_targets:
            missing_msg = []
            for target in missing_targets:
                possible = [k for k, v in self.COLUMN_MAPPINGS.items() if v == target]
                missing_msg.append(f"{target} (look for: {', '.join(possible)})")
            missing = missing_msg
            
        return mapping, missing
        
    def process_file(self, file_path: str, customer_id: str, batch_size: int = 10000) -> Dict[str, int]:
        """Process Semrush CSV file."""
        stats = {
            'total_rows': 0,
            'inserted_rows': 0,
            'failed_rows': 0,
            'duplicate_rows': 0
        }
        
        # Read CSV
        try:
            # Semrush sometimes uses different encodings
            try:
                df = pl.read_csv(file_path, ignore_errors=True)
            except:
                df = pl.read_csv(file_path, encoding='latin-1', ignore_errors=True)
        except Exception as e:
            raise ValueError(f"Failed to read CSV file: {e}")
            
        stats['total_rows'] = len(df)
        
        # Validate columns
        mapping, missing = self.validate_columns(df)
        if missing:
            raise ValueError(
                f"Missing required columns. Missing: {', '.join(missing)}. "
                f"Available columns: {', '.join(df.columns)}"
            )
            
        # Rename columns
        df = df.rename(mapping)
        
        # Select needed columns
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
                    
                # Get domains
                src_domain = row.get('src_domain', '')
                if not src_domain and src_url:
                    from urllib.parse import urlparse
                    src_domain = urlparse(src_url).netloc
                    
                target_domain = ''
                if dst_url:
                    from urllib.parse import urlparse
                    target_domain = urlparse(dst_url).netloc
                    
                # Normalize rel
                rel_raw = str(row.get('rel', 'follow')).lower()
                rel = self.REL_MAPPING.get(rel_raw, 'dofollow')
                
                # Parse dates (Semrush format)
                first_seen = self._parse_semrush_date(row.get('first_seen'))
                last_seen = self._parse_semrush_date(row.get('last_seen'))
                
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
                    'source': 'semrush'
                })
                
                # Insert in batches
                if len(processed_data) >= batch_size:
                    self._insert_batch(processed_data)
                    stats['inserted_rows'] += len(processed_data)
                    processed_data = []
                    
            except Exception as e:
                stats['failed_rows'] += 1
                continue
                
        # Insert remaining
        if processed_data:
            self._insert_batch(processed_data)
            stats['inserted_rows'] += len(processed_data)
            
        return stats
        
    def _parse_semrush_date(self, date_str: Optional[str]) -> Optional[str]:
        """Parse Semrush date formats."""
        if not date_str:
            return None
            
        # Semrush formats
        formats = [
            '%Y-%m-%d',
            '%d/%m/%Y',
            '%m/%d/%Y',
            '%b %d, %Y',  # Jan 15, 2024
            '%d %b %Y',   # 15 Jan 2024
            '%Y%m%d'      # 20240115
        ]
        
        date_str = str(date_str).strip()
        
        for fmt in formats:
            try:
                dt = datetime.strptime(date_str, fmt)
                return dt.strftime('%Y-%m-%d')
            except ValueError:
                continue
                
        # Try to parse as timestamp
        try:
            if date_str.isdigit() and len(date_str) >= 10:
                ts = int(date_str[:10])
                dt = datetime.fromtimestamp(ts)
                return dt.strftime('%Y-%m-%d')
        except:
            pass
            
        return None
        
    def _insert_batch(self, data: List[Dict]):
        """Insert batch to database."""
        if not data:
            return
            
        # Convert to DataFrame
        insert_df = pl.DataFrame(data)
        
        # Register as temp table
        self.con.register('temp_semrush', insert_df)
        
        # Insert with duplicate handling
        self.con.execute("""
            INSERT INTO backlinks (
                customer_id, src_url, src_domain, dst_url, target_domain,
                anchor_text, rel, first_seen, last_seen, source
            )
            SELECT DISTINCT
                customer_id, src_url, src_domain, dst_url, target_domain,
                anchor_text, rel, first_seen, last_seen, source
            FROM temp_semrush
            WHERE NOT EXISTS (
                SELECT 1 FROM backlinks b
                WHERE b.src_url = temp_semrush.src_url
                AND b.dst_url = temp_semrush.dst_url
                AND b.customer_id = temp_semrush.customer_id
            )
        """)
        
        self.con.unregister('temp_semrush')
        

def main():
    """CLI interface."""
    parser = argparse.ArgumentParser(description='Import Semrush backlinks CSV')
    parser.add_argument('--file', required=True, help='Path to CSV file')
    parser.add_argument('--customer', required=True, help='Customer ID')
    parser.add_argument('--db', default='seo_analyst.db', help='Database path')
    
    args = parser.parse_args()
    
    adapter = SemrushBacklinksAdapter(args.db)
    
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
