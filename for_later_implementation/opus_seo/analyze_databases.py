#!/usr/bin/env python3
"""
Database Schema Analysis Script for opus_seo project
"""
import sqlite3
import os
from pathlib import Path
from datetime import datetime

def get_db_size(db_path):
    """Get database file size in MB"""
    size_bytes = os.path.getsize(db_path)
    return round(size_bytes / (1024 * 1024), 2)

def get_last_modified(db_path):
    """Get last modified timestamp"""
    timestamp = os.path.getmtime(db_path)
    return datetime.fromtimestamp(timestamp).strftime('%Y-%m-%d %H:%M:%S')

def analyze_database(db_path):
    """Analyze a single database and return comprehensive info"""
    result = {
        'path': db_path,
        'size_mb': get_db_size(db_path),
        'last_modified': get_last_modified(db_path),
        'tables': {},
        'errors': []
    }

    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()

        # Get list of tables
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
        tables = [row[0] for row in cursor.fetchall()]

        for table in tables:
            table_info = {}

            # Get schema
            cursor.execute(f"SELECT sql FROM sqlite_master WHERE type='table' AND name='{table}'")
            schema = cursor.fetchone()
            table_info['schema'] = schema[0] if schema else 'N/A'

            # Get row count
            try:
                cursor.execute(f"SELECT COUNT(*) FROM {table}")
                table_info['row_count'] = cursor.fetchone()[0]
            except Exception as e:
                table_info['row_count'] = f"Error: {e}"

            # Get column info
            cursor.execute(f"PRAGMA table_info({table})")
            columns = cursor.fetchall()
            table_info['columns'] = [
                {
                    'name': col[1],
                    'type': col[2],
                    'not_null': bool(col[3]),
                    'default': col[4],
                    'pk': bool(col[5])
                }
                for col in columns
            ]

            # Get sample data (first 3 rows)
            try:
                cursor.execute(f"SELECT * FROM {table} LIMIT 3")
                rows = cursor.fetchall()
                col_names = [description[0] for description in cursor.description]
                table_info['sample_data'] = {
                    'columns': col_names,
                    'rows': rows
                }
            except Exception as e:
                table_info['sample_data'] = f"Error: {e}"

            result['tables'][table] = table_info

        conn.close()

    except Exception as e:
        result['errors'].append(str(e))

    return result

def main():
    # Analyze main databases
    main_dbs = [
        'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops_history.db',
        'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops.db',
        'C:/Users/robin/Downloads/opus_seo/seo-analyst-app/seo_analyst.db'
    ]

    # Find sample customer databases
    customer_db_dir = Path('C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/customers')
    customer_dbs = []
    if customer_db_dir.exists():
        for customer_dir in list(customer_db_dir.iterdir())[:3]:  # First 3 customers
            customer_db = customer_dir / 'customer.db'
            if customer_db.exists():
                customer_dbs.append(str(customer_db))

    all_dbs = main_dbs + customer_dbs

    results = {}
    for db_path in all_dbs:
        if os.path.exists(db_path):
            print(f"Analyzing: {db_path}")
            results[db_path] = analyze_database(db_path)
        else:
            print(f"Not found: {db_path}")
            results[db_path] = {'error': 'File not found'}

    # Save results as JSON for easier processing
    import json
    output_path = 'C:/Users/robin/Downloads/opus_seo/db_analysis_results.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, default=str)

    print(f"\nResults saved to: {output_path}")

    # Print summary
    print("\n=== SUMMARY ===")
    total_tables = 0
    total_rows = 0
    for db_path, info in results.items():
        if 'tables' in info:
            num_tables = len(info['tables'])
            total_tables += num_tables
            print(f"\n{os.path.basename(db_path)}: {num_tables} tables")
            for table_name, table_info in info['tables'].items():
                row_count = table_info.get('row_count', 0)
                if isinstance(row_count, int):
                    total_rows += row_count
                print(f"  - {table_name}: {row_count} rows")

    print(f"\nTotal tables analyzed: {total_tables}")
    print(f"Total approximate rows: {total_rows}")

if __name__ == '__main__':
    main()
