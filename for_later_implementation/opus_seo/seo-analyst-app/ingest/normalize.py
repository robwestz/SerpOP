URL normalization script for SEO Analyst App.
Normalizes all URLs in the database to canonical form.
"""
import sys
from pathlib import Path
import duckdb
from tqdm import tqdm

sys.path.append(str(Path(__file__).parent.parent))
from ingest.url_canon import canonicalize_url


def normalize_database_urls(db_path: str = "seo_analyst.db"):
    """Normalize all URLs in database tables."""
    con = duckdb.connect(db_path)
    
    # Tables and columns to normalize
    url_columns = [
        ('backlinks', ['src_url', 'dst_url']),
        ('priority_pages', ['url']),
        ('pagespeed', ['url']),
        ('gsc_performance', ['url'])
    ]
    
    total_updated = 0
    
    for table, columns in url_columns:
        # Check if table exists
        table_exists = con.execute(f"""
            SELECT COUNT(*) FROM information_schema.tables 
            WHERE table_name = '{table}'
        """).fetchone()[0] > 0
        
        if not table_exists:
            print(f"Table {table} does not exist, skipping...")
            continue
            
        print(f"\nNormalizing {table}...")
        
        for column in columns:
            # Get unique URLs
            query = f"SELECT DISTINCT {column} FROM {table} WHERE {column} IS NOT NULL"
            urls = con.execute(query).fetchall()
            
            print(f"  Processing {len(urls)} unique URLs in {column}...")
            
            # Update each URL
            updates = []
            for (url,) in tqdm(urls):
                normalized = canonicalize_url(url)
                if normalized != url:
                    updates.append((normalized, url))
                    
            # Batch update
            if updates:
                print(f"  Updating {len(updates)} URLs...")
                for normalized, original in updates:
                    con.execute(f"""
                        UPDATE {table} 
                        SET {column} = ?
                        WHERE {column} = ?
                    """, [normalized, original])
                    
                total_updated += len(updates)
                
    # Update domain fields based on normalized URLs
    print("\nUpdating domain fields...")
    
    # Update backlinks domains
    con.execute("""
        UPDATE backlinks
        SET src_domain = LOWER(
            CASE 
                WHEN src_url LIKE '%://%' 
                THEN SPLIT_PART(SPLIT_PART(src_url, '://', 2), '/', 1)
                ELSE ''
            END
        )
        WHERE src_domain IS NULL OR src_domain = ''
    """)
    
    con.execute("""
        UPDATE backlinks
        SET target_domain = LOWER(
            CASE 
                WHEN dst_url LIKE '%://%' 
                THEN SPLIT_PART(SPLIT_PART(dst_url, '://', 2), '/', 1)
                ELSE ''
            END
        )
        WHERE target_domain IS NULL OR target_domain = ''
    """)
    
    print(f"\nNormalization complete! Updated {total_updated} URLs.")
    

if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Normalize URLs in database')
    parser.add_argument('--db', default='seo_analyst.db', help='Database path')
    
    args = parser.parse_args()
    normalize_database_urls(args.db)
