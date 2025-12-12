"""
Data Quality Analysis Script
Analyzes data quality across both database projects
"""
import sqlite3
import json
from pathlib import Path
from collections import defaultdict
from datetime import datetime
import re

class DataQualityAnalyzer:
    def __init__(self):
        self.results = {
            'tables_analyzed': 0,
            'total_rows': 0,
            'critical_issues': [],
            'warnings': [],
            'table_scores': {}
        }

    def analyze_customer_db(self, db_path):
        """Analyze a single customer database"""
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()

        # Get schema
        cursor.execute("SELECT sql FROM sqlite_master WHERE type='table'")
        schemas = cursor.fetchall()

        # Analyze each table
        table_results = {}

        # Customers table
        table_results['customers'] = self.analyze_customers_table(cursor)

        # Links history table
        table_results['links_history'] = self.analyze_links_history_table(cursor)

        # Priority pages
        table_results['priority_pages'] = self.analyze_priority_pages_table(cursor)

        conn.close()
        return table_results

    def analyze_customers_table(self, cursor):
        """Analyze customers table"""
        results = {
            'total_rows': 0,
            'completeness': {},
            'validity_issues': [],
            'duplicates': [],
            'sample_data': []
        }

        # Count total rows
        cursor.execute("SELECT COUNT(*) FROM customers")
        results['total_rows'] = cursor.fetchone()[0]

        if results['total_rows'] == 0:
            return results

        # Get schema
        cursor.execute("PRAGMA table_info(customers)")
        columns = [row[1] for row in cursor.fetchall()]

        # Sample data
        cursor.execute("SELECT * FROM customers LIMIT 10")
        results['sample_data'] = cursor.fetchall()
        results['columns'] = columns

        # Completeness check for key columns
        if 'canonical_root' in columns:
            cursor.execute("SELECT COUNT(*) FROM customers WHERE canonical_root IS NOT NULL")
            filled = cursor.fetchone()[0]
            results['completeness']['canonical_root'] = {
                'filled': filled,
                'null_count': results['total_rows'] - filled,
                'null_pct': ((results['total_rows'] - filled) / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
            }

            # Check for invalid domains
            cursor.execute("SELECT id, canonical_root FROM customers WHERE canonical_root IS NOT NULL")
            for row in cursor.fetchall():
                domain = row[1]
                if domain and not self.is_valid_domain(domain):
                    results['validity_issues'].append({
                        'row_id': row[0],
                        'column': 'canonical_root',
                        'value': domain,
                        'issue': 'Invalid domain format'
                    })

        if 'brand' in columns:
            cursor.execute("SELECT COUNT(*) FROM customers WHERE brand IS NOT NULL AND brand != ''")
            filled = cursor.fetchone()[0]
            results['completeness']['brand'] = {
                'filled': filled,
                'null_count': results['total_rows'] - filled,
                'null_pct': ((results['total_rows'] - filled) / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
            }

        # Check for duplicates
        if 'canonical_root' in columns:
            cursor.execute("""
                SELECT canonical_root, COUNT(*) as cnt
                FROM customers
                GROUP BY canonical_root
                HAVING cnt > 1
            """)
            for row in cursor.fetchall():
                results['duplicates'].append({
                    'canonical_root': row[0],
                    'count': row[1]
                })

        return results

    def analyze_links_history_table(self, cursor):
        """Analyze links_history table"""
        results = {
            'total_rows': 0,
            'completeness': {},
            'validity_issues': [],
            'consistency_issues': [],
            'sample_data': [],
            'data_distribution': {}
        }

        # Count total rows
        cursor.execute("SELECT COUNT(*) FROM links_history")
        results['total_rows'] = cursor.fetchone()[0]

        if results['total_rows'] == 0:
            return results

        # Get schema
        cursor.execute("PRAGMA table_info(links_history)")
        columns = [row[1] for row in cursor.fetchall()]
        results['columns'] = columns

        # Sample data
        cursor.execute("SELECT * FROM links_history LIMIT 20")
        results['sample_data'] = cursor.fetchall()

        # Analyze key columns
        key_columns = ['pub_page_url', 'anchor_text', 'link_type', 'language',
                      'pub_domain', 'created_at', 'published_at']

        for col in key_columns:
            if col in columns:
                cursor.execute(f"SELECT COUNT(*) FROM links_history WHERE {col} IS NOT NULL AND {col} != ''")
                filled = cursor.fetchone()[0]
                results['completeness'][col] = {
                    'filled': filled,
                    'null_count': results['total_rows'] - filled,
                    'null_pct': ((results['total_rows'] - filled) / results['total_rows'] * 100) if results['total_rows'] > 0 else 0
                }

        # Check URL validity
        if 'pub_page_url' in columns:
            cursor.execute("SELECT id, pub_page_url FROM links_history WHERE pub_page_url IS NOT NULL LIMIT 1000")
            url_issues = 0
            for row in cursor.fetchall():
                url = row[1]
                if url:
                    if not url.startswith('http://') and not url.startswith('https://'):
                        url_issues += 1
                        if len(results['validity_issues']) < 10:  # Keep sample
                            results['validity_issues'].append({
                                'row_id': row[0],
                                'column': 'pub_page_url',
                                'value': url[:100],
                                'issue': 'Missing http/https protocol'
                            })
            results['url_validity_issues'] = url_issues

        # Check domain extraction consistency
        if 'pub_page_url' in columns and 'pub_domain' in columns:
            cursor.execute("""
                SELECT id, pub_page_url, pub_domain
                FROM links_history
                WHERE pub_page_url IS NOT NULL AND pub_domain IS NOT NULL
                LIMIT 100
            """)
            for row in cursor.fetchall():
                url = row[1]
                domain = row[2]
                if url and domain:
                    extracted_domain = self.extract_domain(url)
                    if extracted_domain and extracted_domain != domain:
                        results['consistency_issues'].append({
                            'row_id': row[0],
                            'url': url[:100],
                            'stored_domain': domain,
                            'extracted_domain': extracted_domain,
                            'issue': 'Domain mismatch'
                        })

        # Data distribution
        if 'link_type' in columns:
            cursor.execute("SELECT link_type, COUNT(*) as cnt FROM links_history GROUP BY link_type")
            results['data_distribution']['link_type'] = dict(cursor.fetchall())

        if 'language' in columns:
            cursor.execute("SELECT language, COUNT(*) as cnt FROM links_history GROUP BY language")
            results['data_distribution']['language'] = dict(cursor.fetchall())

        # Date validity
        if 'created_at' in columns and 'published_at' in columns:
            cursor.execute("""
                SELECT COUNT(*)
                FROM links_history
                WHERE published_at > created_at
                AND created_at IS NOT NULL
                AND published_at IS NOT NULL
            """)
            count = cursor.fetchone()[0]
            if count > 0:
                results['date_logic_issues'] = count

        return results

    def analyze_priority_pages_table(self, cursor):
        """Analyze priority_pages table"""
        results = {
            'total_rows': 0,
            'sample_data': []
        }

        cursor.execute("SELECT COUNT(*) FROM priority_pages")
        results['total_rows'] = cursor.fetchone()[0]

        if results['total_rows'] > 0:
            cursor.execute("SELECT * FROM priority_pages LIMIT 10")
            results['sample_data'] = cursor.fetchall()

        return results

    def is_valid_domain(self, domain):
        """Check if domain is valid"""
        if not domain:
            return False
        # Basic check
        pattern = r'^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$'
        return re.match(pattern, domain) is not None

    def extract_domain(self, url):
        """Extract domain from URL"""
        try:
            # Remove protocol
            url = re.sub(r'^https?://', '', url)
            # Remove www
            url = re.sub(r'^www\.', '', url)
            # Get domain part
            domain = url.split('/')[0]
            return domain.lower()
        except:
            return None

    def calculate_score(self, table_results):
        """Calculate quality score for a table"""
        if table_results['total_rows'] == 0:
            return 0

        scores = []

        # Completeness score
        if table_results.get('completeness'):
            completeness_scores = [100 - v['null_pct'] for v in table_results['completeness'].values()]
            if completeness_scores:
                scores.append(sum(completeness_scores) / len(completeness_scores))

        # Validity score
        validity_score = 100
        if table_results.get('validity_issues'):
            validity_score -= min(len(table_results['validity_issues']) * 5, 50)
        if table_results.get('url_validity_issues'):
            validity_score -= min(table_results['url_validity_issues'] / 10, 30)
        scores.append(max(validity_score, 0))

        # Consistency score
        consistency_score = 100
        if table_results.get('consistency_issues'):
            consistency_score -= min(len(table_results['consistency_issues']) * 10, 50)
        if table_results.get('date_logic_issues'):
            consistency_score -= min(table_results['date_logic_issues'] / 5, 30)
        scores.append(max(consistency_score, 0))

        # Duplicates score
        duplicate_score = 100
        if table_results.get('duplicates'):
            duplicate_score -= min(len(table_results['duplicates']) * 5, 50)
        scores.append(max(duplicate_score, 0))

        return sum(scores) / len(scores) if scores else 0

def main():
    analyzer = DataQualityAnalyzer()

    # Find all customer databases
    base_path = Path('C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/customers')
    customer_dbs = list(base_path.glob('*/customer.db'))

    print(f"Found {len(customer_dbs)} customer databases")

    # Analyze sample of customer databases
    sample_size = min(10, len(customer_dbs))
    all_results = {}

    for i, db_path in enumerate(customer_dbs[:sample_size]):
        print(f"Analyzing {db_path.parent.name}... ({i+1}/{sample_size})")
        try:
            results = analyzer.analyze_customer_db(str(db_path))
            all_results[db_path.parent.name] = results
            analyzer.results['tables_analyzed'] += 3
        except Exception as e:
            print(f"Error analyzing {db_path}: {e}")

    # Save results
    output_file = Path('C:/Users/robin/Downloads/opus_seo/data_quality_analysis.json')
    with open(output_file, 'w') as f:
        json.dump(all_results, f, indent=2, default=str)

    print(f"\nResults saved to {output_file}")

    # Calculate overall statistics
    total_customers_rows = 0
    total_links_rows = 0
    total_validity_issues = 0
    total_consistency_issues = 0

    for db_name, results in all_results.items():
        if 'customers' in results:
            total_customers_rows += results['customers']['total_rows']
            total_validity_issues += len(results['customers'].get('validity_issues', []))
        if 'links_history' in results:
            total_links_rows += results['links_history']['total_rows']
            total_validity_issues += len(results['links_history'].get('validity_issues', []))
            total_consistency_issues += len(results['links_history'].get('consistency_issues', []))

    print(f"\nOverall Statistics:")
    print(f"  Customers rows: {total_customers_rows}")
    print(f"  Links history rows: {total_links_rows}")
    print(f"  Total validity issues: {total_validity_issues}")
    print(f"  Total consistency issues: {total_consistency_issues}")

if __name__ == '__main__':
    main()
