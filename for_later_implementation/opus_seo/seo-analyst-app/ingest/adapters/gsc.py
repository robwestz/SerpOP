"""
Google Search Console adapter for SEO Analyst App.
Fetches search performance data via API.
"""
import os
import sys
import argparse
import json
from pathlib import Path
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import duckdb

# Google API client
try:
    from google.oauth2 import service_account
    from googleapiclient.discovery import build
    GOOGLE_API_AVAILABLE = True
except ImportError:
    GOOGLE_API_AVAILABLE = False
    
# Alternative: use requests for direct API calls
import requests

sys.path.append(str(Path(__file__).parent.parent.parent))
from ingest.url_canon import canonicalize_url


class GSCAdapter:
    """Adapter for Google Search Console API."""
    
    API_BASE = "https://searchconsole.googleapis.com/v1"
    
    def __init__(self, db_path: str = "seo_analyst.db", auth_token: Optional[str] = None):
        """Initialize adapter."""
        self.db_path = db_path
        self.con = duckdb.connect(db_path)
        self.auth_token = auth_token or os.environ.get('GOOGLE_AUTH_TOKEN')
        self.service = None
        self._ensure_table()
        self._setup_auth()
        
    def _ensure_table(self):
        """Ensure gsc_performance table exists."""
        self.con.execute("""
            CREATE TABLE IF NOT EXISTS gsc_performance (
                id INTEGER PRIMARY KEY DEFAULT nextval('gsc_seq'),
                day DATE,
                site VARCHAR,
                url VARCHAR,
                query VARCHAR,
                clicks INTEGER,
                impressions INTEGER,
                ctr DOUBLE,
                position DOUBLE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        self.con.execute("""
            CREATE SEQUENCE IF NOT EXISTS gsc_seq
        """)
        
    def _setup_auth(self):
        """Setup Google API authentication."""
        if GOOGLE_API_AVAILABLE and os.environ.get('GOOGLE_SERVICE_ACCOUNT_JSON'):
            try:
                # Use service account
                creds_path = os.environ.get('GOOGLE_SERVICE_ACCOUNT_JSON')
                credentials = service_account.Credentials.from_service_account_file(
                    creds_path,
                    scopes=['https://www.googleapis.com/auth/webmasters.readonly']
                )
                self.service = build('searchconsole', 'v1', credentials=credentials)
            except Exception as e:
                print(f"Service account auth failed: {e}")
                
    def fetch_data(self, site: str, date_from: str, date_to: str) -> Dict[str, int]:
        """
        Fetch GSC data for date range.
        
        Args:
            site: Site URL (e.g., 'https://example.com')
            date_from: Start date (YYYY-MM-DD)
            date_to: End date (YYYY-MM-DD)
            
        Returns:
            Statistics dict
        """
        stats = {
            'total_rows': 0,
            'inserted': 0,
            'failed': 0
        }
        
        # Validate dates
        try:
            start = datetime.strptime(date_from, '%Y-%m-%d')
            end = datetime.strptime(date_to, '%Y-%m-%d')
        except ValueError:
            raise ValueError("Dates must be in YYYY-MM-DD format")
            
        # Fetch data day by day
        current = start
        while current <= end:
            date_str = current.strftime('%Y-%m-%d')
            
            try:
                if self.service:
                    rows = self._fetch_with_api(site, date_str, date_str)
                else:
                    rows = self._fetch_with_requests(site, date_str, date_str)
                    
                if rows:
                    self._save_rows(site, rows)
                    stats['inserted'] += len(rows)
                    stats['total_rows'] += len(rows)
                    
            except Exception as e:
                print(f"Error fetching {date_str}: {e}")
                stats['failed'] += 1
                
            current += timedelta(days=1)
            
        return stats
        
    def _fetch_with_api(self, site: str, start_date: str, end_date: str) -> List[Dict]:
        """Fetch using Google API client."""
        request = {
            'startDate': start_date,
            'endDate': end_date,
            'dimensions': ['date', 'page', 'query'],
            'rowLimit': 25000
        }
        
        response = self.service.searchanalytics().query(
            siteUrl=site, 
            body=request
        ).execute()
        
        rows = []
        for row in response.get('rows', []):
            rows.append({
                'day': row['keys'][0],
                'url': row['keys'][1],
                'query': row['keys'][2],
                'clicks': row['clicks'],
                'impressions': row['impressions'],
                'ctr': row['ctr'],
                'position': row['position']
            })
            
        return rows
        
    def _fetch_with_requests(self, site: str, start_date: str, end_date: str) -> List[Dict]:
        """Fetch using direct HTTP requests (requires auth token)."""
        if not self.auth_token:
            raise ValueError("No authentication token available")
            
        headers = {
            'Authorization': f'Bearer {self.auth_token}',
            'Content-Type': 'application/json'
        }
        
        data = {
            'startDate': start_date,
            'endDate': end_date,
            'dimensions': ['date', 'page', 'query'],
            'rowLimit': 25000
        }
        
        url = f"{self.API_BASE}/sites/{requests.utils.quote(site, safe='')}/searchAnalytics/query"
        
        response = requests.post(url, headers=headers, json=data)
        response.raise_for_status()
        
        result = response.json()
        rows = []
        
        for row in result.get('rows', []):
            rows.append({
                'day': row['keys'][0],
                'url': row['keys'][1],
                'query': row['keys'][2],
                'clicks': row['clicks'],
                'impressions': row['impressions'],
                'ctr': row['ctr'],
                'position': row['position']
            })
            
        return rows
        
    def _save_rows(self, site: str, rows: List[Dict]):
        """Save rows to database."""
        if not rows:
            return
            
        # Prepare data for bulk insert
        insert_data = []
        
        for row in rows:
            # Canonicalize URL
            url = canonicalize_url(row['url'])
            
            insert_data.append({
                'day': row['day'],
                'site': site,
                'url': url,
                'query': row['query'],
                'clicks': row['clicks'],
                'impressions': row['impressions'],
                'ctr': row['ctr'],
                'position': row['position']
            })
            
        # Bulk insert
        import polars as pl
        df = pl.DataFrame(insert_data)
        
        # Register as temporary table
        self.con.register('temp_gsc', df)
        
        # Insert with duplicate handling
        self.con.execute("""
            INSERT INTO gsc_performance (day, site, url, query, clicks, impressions, ctr, position)
            SELECT day, site, url, query, clicks, impressions, ctr, position
            FROM temp_gsc
            WHERE NOT EXISTS (
                SELECT 1 FROM gsc_performance g
                WHERE g.day = temp_gsc.day
                AND g.site = temp_gsc.site
                AND g.url = temp_gsc.url
                AND g.query = temp_gsc.query
            )
        """)
        
        self.con.unregister('temp_gsc')
        

def main():
    """CLI interface."""
    parser = argparse.ArgumentParser(description='Import Google Search Console data')
    parser.add_argument('--site', required=True, help='Site URL')
    parser.add_argument('--date_from', required=True, help='Start date (YYYY-MM-DD)')
    parser.add_argument('--date_to', required=True, help='End date (YYYY-MM-DD)')
    parser.add_argument('--db', default='seo_analyst.db', help='Database path')
    parser.add_argument('--token', help='Google OAuth token')
    
    args = parser.parse_args()
    
    adapter = GSCAdapter(args.db, args.token)
    
    try:
        stats = adapter.fetch_data(args.site, args.date_from, args.date_to)
        print(f"GSC import completed:")
        print(f"  Total rows: {stats['total_rows']}")
        print(f"  Inserted: {stats['inserted']}")
        print(f"  Failed days: {stats['failed']}")
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)
        

if __name__ == "__main__":
    main()
