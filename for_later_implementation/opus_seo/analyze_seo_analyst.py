"""
Analyze seo-analyst-app database (DuckDB)
"""
import duckdb
import json
from pathlib import Path

def analyze_seo_analyst_db():
    conn = duckdb.connect('./seo-analyst-app/seo_analyst.db', read_only=True)

    results = {}

    # Analyze backlinks table
    print("Analyzing backlinks table...")
    results['backlinks'] = analyze_backlinks(conn)

    # Analyze links_history table
    print("Analyzing links_history table...")
    results['links_history'] = analyze_links_history(conn)

    # Analyze referring_domains table
    print("Analyzing referring_domains table...")
    results['referring_domains'] = analyze_referring_domains(conn)

    # Analyze gsc_performance table
    print("Analyzing gsc_performance table...")
    results['gsc_performance'] = analyze_gsc_performance(conn)

    # Analyze pagespeed table
    print("Analyzing pagespeed table...")
    results['pagespeed'] = analyze_pagespeed(conn)

    conn.close()

    # Save results
    output_file = Path('C:/Users/robin/Downloads/opus_seo/seo_analyst_quality.json')
    with open(output_file, 'w') as f:
        json.dump(results, f, indent=2, default=str)

    print(f"\nResults saved to {output_file}")
    return results

def analyze_backlinks(conn):
    """Analyze backlinks table"""
    results = {}

    # Get schema
    schema = conn.execute("DESCRIBE backlinks").fetchall()
    results['schema'] = [{'column': row[0], 'type': row[1]} for row in schema]

    # Count rows
    results['total_rows'] = conn.execute("SELECT COUNT(*) FROM backlinks").fetchone()[0]

    if results['total_rows'] == 0:
        return results

    # Sample data
    sample = conn.execute("SELECT * FROM backlinks LIMIT 10").fetchall()
    columns = [col[0] for col in schema]
    results['sample_data'] = [dict(zip(columns, row)) for row in sample]

    # Completeness check
    results['completeness'] = {}
    for col, col_type in [(c[0], c[1]) for c in schema]:
        null_count = conn.execute(f"SELECT COUNT(*) FROM backlinks WHERE {col} IS NULL").fetchone()[0]
        results['completeness'][col] = {
            'null_count': null_count,
            'null_pct': (null_count / results['total_rows'] * 100) if results['total_rows'] > 0 else 0,
            'filled': results['total_rows'] - null_count
        }

    # URL validation
    url_columns = ['src_url', 'dest_url']
    results['url_validity'] = {}
    for col in url_columns:
        if col in columns:
            invalid = conn.execute(f"""
                SELECT COUNT(*) FROM backlinks
                WHERE {col} IS NOT NULL
                AND {col} NOT LIKE 'http://%'
                AND {col} NOT LIKE 'https://%'
            """).fetchone()[0]
            results['url_validity'][col] = {
                'invalid_count': invalid,
                'invalid_pct': (invalid / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
            }

    # Duplicates check
    if 'src_url' in columns and 'dest_url' in columns:
        duplicates = conn.execute("""
            SELECT src_url, dest_url, COUNT(*) as cnt
            FROM backlinks
            GROUP BY src_url, dest_url
            HAVING cnt > 1
            LIMIT 10
        """).fetchall()
        results['duplicates'] = [{'src_url': d[0], 'dest_url': d[1], 'count': d[2]} for d in duplicates]

    # Data distribution
    if 'link_type' in columns:
        distribution = conn.execute("""
            SELECT link_type, COUNT(*) as cnt
            FROM backlinks
            GROUP BY link_type
        """).fetchall()
        results['link_type_distribution'] = dict(distribution)

    if 'language' in columns:
        distribution = conn.execute("""
            SELECT language, COUNT(*) as cnt
            FROM backlinks
            GROUP BY language
        """).fetchall()
        results['language_distribution'] = dict(distribution)

    # Date range
    if 'first_seen' in columns:
        date_range = conn.execute("""
            SELECT MIN(first_seen), MAX(first_seen)
            FROM backlinks
            WHERE first_seen IS NOT NULL
        """).fetchone()
        results['date_range'] = {
            'first_seen_min': str(date_range[0]) if date_range[0] else None,
            'first_seen_max': str(date_range[1]) if date_range[1] else None
        }

    return results

def analyze_links_history(conn):
    """Analyze links_history table"""
    results = {}

    # Get schema
    schema = conn.execute("DESCRIBE links_history").fetchall()
    results['schema'] = [{'column': row[0], 'type': row[1]} for row in schema]

    # Count rows
    results['total_rows'] = conn.execute("SELECT COUNT(*) FROM links_history").fetchone()[0]

    if results['total_rows'] == 0:
        return results

    # Sample data
    sample = conn.execute("SELECT * FROM links_history LIMIT 10").fetchall()
    columns = [col[0] for col in schema]
    results['sample_data'] = [dict(zip(columns, row)) for row in sample]

    # Completeness check
    results['completeness'] = {}
    for col, col_type in [(c[0], c[1]) for c in schema]:
        null_count = conn.execute(f"SELECT COUNT(*) FROM links_history WHERE {col} IS NULL").fetchone()[0]
        results['completeness'][col] = {
            'null_count': null_count,
            'null_pct': (null_count / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
        }

    return results

def analyze_referring_domains(conn):
    """Analyze referring_domains table"""
    results = {}

    # Get schema
    schema = conn.execute("DESCRIBE referring_domains").fetchall()
    results['schema'] = [{'column': row[0], 'type': row[1]} for row in schema]

    # Count rows
    results['total_rows'] = conn.execute("SELECT COUNT(*) FROM referring_domains").fetchone()[0]

    if results['total_rows'] == 0:
        return results

    # Sample data
    sample = conn.execute("SELECT * FROM referring_domains LIMIT 10").fetchall()
    columns = [col[0] for col in schema]
    results['sample_data'] = [dict(zip(columns, row)) for row in sample]

    # Completeness check
    results['completeness'] = {}
    for col, col_type in [(c[0], c[1]) for c in schema]:
        null_count = conn.execute(f"SELECT COUNT(*) FROM referring_domains WHERE {col} IS NULL").fetchone()[0]
        results['completeness'][col] = {
            'null_count': null_count,
            'null_pct': (null_count / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
        }

    # Domain validity
    if 'domain' in columns:
        # Check for invalid domains
        invalid = conn.execute("""
            SELECT COUNT(*) FROM referring_domains
            WHERE domain IS NOT NULL
            AND domain NOT LIKE '%.%'
        """).fetchone()[0]
        results['domain_validity'] = {
            'invalid_count': invalid,
            'invalid_pct': (invalid / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
        }

    return results

def analyze_gsc_performance(conn):
    """Analyze gsc_performance table"""
    results = {}

    # Get schema
    schema = conn.execute("DESCRIBE gsc_performance").fetchall()
    results['schema'] = [{'column': row[0], 'type': row[1]} for row in schema]

    # Count rows
    results['total_rows'] = conn.execute("SELECT COUNT(*) FROM gsc_performance").fetchone()[0]

    if results['total_rows'] > 0:
        # Sample data
        sample = conn.execute("SELECT * FROM gsc_performance LIMIT 5").fetchall()
        columns = [col[0] for col in schema]
        results['sample_data'] = [dict(zip(columns, row)) for row in sample]

        # Date range
        if 'date' in columns:
            date_range = conn.execute("""
                SELECT MIN(date), MAX(date)
                FROM gsc_performance
            """).fetchone()
            results['date_range'] = {
                'min': str(date_range[0]) if date_range[0] else None,
                'max': str(date_range[1]) if date_range[1] else None
            }

    return results

def analyze_pagespeed(conn):
    """Analyze pagespeed table"""
    results = {}

    # Get schema
    schema = conn.execute("DESCRIBE pagespeed").fetchall()
    results['schema'] = [{'column': row[0], 'type': row[1]} for row in schema]

    # Count rows
    results['total_rows'] = conn.execute("SELECT COUNT(*) FROM pagespeed").fetchone()[0]

    if results['total_rows'] > 0:
        # Sample data
        sample = conn.execute("SELECT * FROM pagespeed LIMIT 5").fetchall()
        columns = [col[0] for col in schema]
        results['sample_data'] = [dict(zip(columns, row)) for row in sample]

    return results

if __name__ == '__main__':
    results = analyze_seo_analyst_db()

    # Print summary
    print("\n" + "="*60)
    print("SEO ANALYST DATABASE SUMMARY")
    print("="*60)

    for table, data in results.items():
        print(f"\n{table.upper()}:")
        print(f"  Total rows: {data.get('total_rows', 0)}")
        if data.get('completeness'):
            high_null = [(k, v['null_pct']) for k, v in data['completeness'].items() if v['null_pct'] > 20]
            if high_null:
                print(f"  High NULL columns:")
                for col, pct in high_null:
                    print(f"    - {col}: {pct:.1f}% NULL")
