"""
Common Crawl adapter for SEO Analyst App.
Processes Common Crawl index data to extract backlinks.
"""
import os
import sys
import argparse
import gzip
import json
from pathlib import Path
from typing import Dict, List, Optional, Iterator
from datetime import datetime
import polars as pl
import duckdb
import requests

sys.path.append(str(Path(__file__).parent.parent.parent))
from ingest.url_canon import canonicalize_url


class CommonCrawlAdapter:
    """Adapter for Common Crawl data processing."""
    
    CC_INDEX_SERVER = "http://index.commoncrawl.org"
    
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
                source VARCHAR DEFAULT 'commoncrawl',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        self.con.execute("""
            CREATE SEQUENCE IF NOT EXISTS backlinks_seq
        """)
        
    def process_domains(self, domains: List[str], customer_id: str = 'default',
                       crawl_id: str = 'CC-MAIN-2024-10') -> Dict[str, int]:
        """
        Process domains from Common Crawl index.
        
        Args:
            domains: List of domains to find backlinks for
            customer_id: Customer identifier
            crawl_id: Common Crawl dataset ID
            
        Returns:
            Statistics dict
        """
        stats = {
            'domains_processed': 0,
            'links_found': 0,
            'links_inserted': 0,
            'failed': 0
        }
        
        for domain in domains:
            domain = domain.lower().replace('http://', '').replace('https://', '')
            
            try:
                # Query CC index
                links = self._query_cc_index(domain, crawl_id)
                
                if links:
                    # Process and insert links
                    inserted = self._process_links(links, domain, customer_id)
                    stats['links_found'] += len(links)
                    stats['links_inserted'] += inserted
                    
                stats['domains_processed'] += 1
                
            except Exception as e:
                print(f"Error processing {domain}: {e}")
                stats['failed'] += 1
                
        return stats
        
    def process_local_file(self, file_path: str, customer_id: str = 'default') -> Dict[str, int]:
        """
        Process local Common Crawl index CSV/JSON file.
        
        Args:
            file_path: Path to local CC index file
            customer_id: Customer identifier
            
        Returns:
            Statistics dict
        """
        stats = {
            'total_rows': 0,
            'links_found': 0,
            'links_inserted': 0,
            'failed': 0
        }
        
        try:
            # Determine file type
            if file_path.endswith('.csv') or file_path.endswith('.csv.gz'):
                links = self._read_csv_index(file_path)
            elif file_path.endswith('.json') or file_path.endswith('.json.gz'):
                links = self._read_json_index(file_path)
            else:
                raise ValueError("Unsupported file format. Use CSV or JSON.")
                
            stats['total_rows'] = len(links)
            
            # Process links
            if links:
                processed = self._process_index_data(links, customer_id)
                stats['links_inserted'] = processed
                
        except Exception as e:
            print(f"Error processing file: {e}")
            stats['failed'] = 1
            
        return stats
        
    def _query_cc_index(self, domain: str, crawl_id: str) -> List[Dict]:
        """Query Common Crawl index for domain."""
        # Build query URL
        query_url = f"{self.CC_INDEX_SERVER}/{crawl_id}-index"
        params = {
            'url': f'*.{domain}/*',
            'output': 'json'
        }
        
        try:
            response = requests.get(query_url, params=params, timeout=30)
            response.raise_for_status()
            
            # Parse NDJSON response
            links = []
            for line in response.text.strip().split('\n'):
                if line:
                    data = json.loads(line)
                    links.append(data)
                    
            return links
            
        except Exception as e:
            print(f"CC Index query failed: {e}")
            return []
            
    def _read_csv_index(self, file_path: str) -> List[Dict]:
        """Read CSV format Common Crawl index."""
        # Handle gzipped files
        if file_path.endswith('.gz'):
            df = pl.read_csv(gzip.open(file_path), ignore_errors=True)
        else:
            df = pl.read_csv(file_path, ignore_errors=True)
            
        # Convert to dict format
        links = []
        for row in df.iter_rows(named=True):
            links.append({
                'url': row.get('url', ''),
                'timestamp': row.get('timestamp', ''),
                'digest': row.get('digest', ''),
                'length': row.get('length', 0),
                'offset': row.get('offset', 0),
                'filename': row.get('filename', '')
            })
            
        return links
        
    def _read_json_index(self, file_path: str) -> List[Dict]:
        """Read JSON format Common Crawl index."""
        links = []
        
        # Handle gzipped files
        if file_path.endswith('.gz'):
            f = gzip.open(file_path, 'rt')
        else:
            f = open(file_path, 'r')
            
        try:
            for line in f:
                if line.strip():
                    links.append(json.loads(line))
        finally:
            f.close()
            
        return links
        
    def _process_links(self, index_data: List[Dict], target_domain: str, customer_id: str) -> int:
        """Process Common Crawl index data to extract backlinks."""
        # In a full implementation, we would:
        # 1. Download WARC files referenced in index
        # 2. Parse HTML to extract outgoing links
        # 3. Filter for links to target_domain
        
        # For this implementation, we simulate with index URLs
        processed_data = []
        
        for entry in index_data:
            src_url = entry.get('url', '')
            if not src_url:
                continue
                
            # Skip if it's the target domain itself
            if target_domain in src_url:
                continue
                
            # Create simulated backlink entry
            src_url_canon = canonicalize_url(src_url)
            dst_url = f"https://{target_domain}/"  # Simplified
            
            from urllib.parse import urlparse
            src_domain = urlparse(src_url_canon).netloc
            
            processed_data.append({
                'customer_id': customer_id,
                'src_url': src_url_canon,
                'src_domain': src_domain,
                'dst_url': dst_url,
                'target_domain': target_domain,
                'anchor_text': '',  # Would be extracted from HTML
                'rel': 'dofollow',  # Would be extracted from HTML
                'first_seen': datetime.now().date(),
                'last_seen': datetime.now().date(),
                'source': 'commoncrawl'
            })
            
        # Insert to database
        if processed_data:
            return self._insert_batch(processed_data)
            
        return 0
        
    def _process_index_data(self, index_data: List[Dict], customer_id: str) -> int:
        """Process index data from local file."""
        # Group by domain for processing
        domain_links = {}
        
        for entry in index_data:
            url = entry.get('url', '')
            if url:
                from urllib.parse import urlparse
                domain = urlparse(url).netloc
                if domain:
                    if domain not in domain_links:
                        domain_links[domain] = []
                    domain_links[domain].append(entry)
                    
        # Process each domain's links
        total_inserted = 0
        
        for domain, links in domain_links.items():
            inserted = self._process_links(links, domain, customer_id)
            total_inserted += inserted
            
        return total_inserted
        
    def _insert_batch(self, data: List[Dict]) -> int:
        """Insert batch and return count."""
        if not data:
            return 0
            
        # Convert to DataFrame
        insert_df = pl.DataFrame(data)
        initial_count = self.con.execute("SELECT COUNT(*) FROM backlinks").fetchone()[0]
        
        # Register as temp table
        self.con.register('temp_cc', insert_df)
        
        # Insert with duplicate handling
        self.con.execute("""
            INSERT INTO backlinks (
                customer_id, src_url, src_domain, dst_url, target_domain,
                anchor_text, rel, first_seen, last_seen, source
            )
            SELECT DISTINCT
                customer_id, src_url, src_domain, dst_url, target_domain,
                anchor_text, rel, first_seen, last_seen, source
            FROM temp_cc
            WHERE NOT EXISTS (
                SELECT 1 FROM backlinks b
                WHERE b.src_url = temp_cc.src_url
                AND b.dst_url = temp_cc.dst_url
                AND b.customer_id = temp_cc.customer_id
            )
        """)
        
        self.con.unregister('temp_cc')
        
        # Return actual inserted count
        final_count = self.con.execute("SELECT COUNT(*) FROM backlinks").fetchone()[0]
        return final_count - initial_count
        

def main():
    """CLI interface."""
    parser = argparse.ArgumentParser(description='Import Common Crawl data')
    parser.add_argument('--domains', help='Comma-separated domains to analyze')
    parser.add_argument('--file', help='Local CC index file to process')
    parser.add_argument('--customer', default='default', help='Customer ID')
    parser.add_argument('--crawl', default='CC-MAIN-2024-10', help='Crawl ID')
    parser.add_argument('--db', default='seo_analyst.db', help='Database path')
    
    args = parser.parse_args()
    
    if not args.domains and not args.file:
        parser.error("Either --domains or --file must be provided")
        
    adapter = CommonCrawlAdapter(args.db)
    
    try:
        if args.domains:
            domains = [d.strip() for d in args.domains.split(',')]
            stats = adapter.process_domains(domains, args.customer, args.crawl)
            print(f"Domain processing completed:")
            print(f"  Domains processed: {stats['domains_processed']}")
            print(f"  Links found: {stats['links_found']}")
            print(f"  Links inserted: {stats['links_inserted']}")
            
        elif args.file:
            stats = adapter.process_local_file(args.file, args.customer)
            print(f"File processing completed:")
            print(f"  Total rows: {stats['total_rows']}")
            print(f"  Links inserted: {stats['links_inserted']}")
            
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
        

if __name__ == "__main__":
    main()
