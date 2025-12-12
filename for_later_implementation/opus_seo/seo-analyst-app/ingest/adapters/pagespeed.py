"""
PageSpeed Insights adapter for SEO Analyst App.
Fetches Core Web Vitals data from PageSpeed Insights API v5.
"""
import sys
import argparse
import time
import json
from pathlib import Path
from typing import Dict, List, Optional
from datetime import datetime
import requests
import duckdb

sys.path.append(str(Path(__file__).parent.parent.parent))
from ingest.url_canon import canonicalize_url


class PageSpeedAdapter:
    """Adapter for PageSpeed Insights API v5."""
    
    API_URL = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"
    
    def __init__(self, db_path: str = "seo_analyst.db", api_key: Optional[str] = None):
        """Initialize adapter."""
        self.db_path = db_path
        self.con = duckdb.connect(db_path)
        self.api_key = api_key or os.environ.get('PAGESPEED_API_KEY')
        self._ensure_table()
        
    def _ensure_table(self):
        """Ensure pagespeed table exists."""
        self.con.execute("""
            CREATE TABLE IF NOT EXISTS pagespeed (
                id INTEGER PRIMARY KEY DEFAULT nextval('pagespeed_seq'),
                url VARCHAR,
                strategy VARCHAR,
                fetched_at TIMESTAMP,
                lcp_ms INTEGER,
                cls DOUBLE,
                fid_ms INTEGER,
                score DOUBLE,
                raw_json JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        self.con.execute("""
            CREATE SEQUENCE IF NOT EXISTS pagespeed_seq
        """)
        
    def fetch_batch(self, urls: List[str], strategy: str = 'mobile') -> Dict[str, int]:
        """
        Fetch PageSpeed data for multiple URLs.
        
        Args:
            urls: List of URLs to analyze
            strategy: 'mobile' or 'desktop'
            
        Returns:
            Statistics dict
        """
        stats = {
            'total_urls': len(urls),
            'successful': 0,
            'failed': 0,
            'skipped': 0
        }
        
        for url in urls:
            # Canonicalize URL
            canonical_url = canonicalize_url(url)
            
            # Check if we already have recent data
            existing = self._check_existing(canonical_url, strategy)
            if existing:
                stats['skipped'] += 1
                continue
                
            try:
                # Fetch from API
                data = self._fetch_single(canonical_url, strategy)
                
                if data:
                    self._save_result(canonical_url, strategy, data)
                    stats['successful'] += 1
                else:
                    stats['failed'] += 1
                    
                # Rate limiting
                time.sleep(1)
                
            except Exception as e:
                print(f"Error fetching {url}: {e}")
                stats['failed'] += 1
                
        return stats
        
    def _check_existing(self, url: str, strategy: str, hours: int = 24) -> bool:
        """Check if we have recent data."""
        result = self.con.execute("""
            SELECT COUNT(*) 
            FROM pagespeed 
            WHERE url = ? 
            AND strategy = ?
            AND fetched_at > CURRENT_TIMESTAMP - INTERVAL ? HOUR
        """, [url, strategy, hours]).fetchone()
        
        return result[0] > 0
        
    def _fetch_single(self, url: str, strategy: str) -> Optional[Dict]:
        """Fetch PageSpeed data for single URL."""
        params = {
            'url': url,
            'strategy': strategy,
            'category': 'performance'
        }
        
        if self.api_key:
            params['key'] = self.api_key
            
        try:
            response = requests.get(self.API_URL, params=params, timeout=30)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            print(f"API request failed for {url}: {e}")
            return None
            
    def _save_result(self, url: str, strategy: str, data: Dict):
        """Save PageSpeed result to database."""
        # Extract metrics
        lighthouse = data.get('lighthouseResult', {})
        audits = lighthouse.get('audits', {})
        
        # Get CWV metrics
        lcp_data = audits.get('largest-contentful-paint', {})
        cls_data = audits.get('cumulative-layout-shift', {}) 
        fid_data = audits.get('first-input-delay', {})
        
        lcp_ms = lcp_data.get('numericValue', 0) if lcp_data else 0
        cls = cls_data.get('numericValue', 0) if cls_data else 0
        fid_ms = fid_data.get('numericValue', 0) if fid_data else 0
        
        # Get performance score
        categories = lighthouse.get('categories', {})
        perf_category = categories.get('performance', {})
        score = perf_category.get('score', 0) * 100 if perf_category else 0
        
        # Insert to database
        self.con.execute("""
            INSERT INTO pagespeed (
                url, strategy, fetched_at, lcp_ms, cls, fid_ms, score, raw_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, [
            url,
            strategy,
            datetime.now(),
            int(lcp_ms),
            float(cls),
            int(fid_ms),
            float(score),
            json.dumps(data)
        ])
        

def main():
    """CLI interface."""
    parser = argparse.ArgumentParser(description='Fetch PageSpeed Insights data')
    parser.add_argument('--urls', required=True, help='Comma-separated URLs or path to file')
    parser.add_argument('--strategy', default='mobile', choices=['mobile', 'desktop'])
    parser.add_argument('--db', default='seo_analyst.db', help='Database path')
    parser.add_argument('--api-key', help='PageSpeed API key')
    
    args = parser.parse_args()
    
    # Parse URLs
    if Path(args.urls).exists():
        with open(args.urls, 'r') as f:
            urls = [line.strip() for line in f if line.strip()]
    else:
        urls = [u.strip() for u in args.urls.split(',')]
        
    adapter = PageSpeedAdapter(args.db, args.api_key)
    stats = adapter.fetch_batch(urls, args.strategy)
    
    print(f"PageSpeed fetch completed:")
    print(f"  Total URLs: {stats['total_urls']}")
    print(f"  Successful: {stats['successful']}")
    print(f"  Failed: {stats['failed']}")
    print(f"  Skipped (recent): {stats['skipped']}")
    

if __name__ == "__main__":
    import os
    main()
