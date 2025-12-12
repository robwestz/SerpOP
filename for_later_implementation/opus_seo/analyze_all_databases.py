#!/usr/bin/env python3
"""
Comprehensive Database Schema Analysis Script for opus_seo project
Handles: SQLite, DuckDB, and BoltDB
"""
import sqlite3
import duckdb
import os
import json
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

def analyze_sqlite_database(db_path):
    """Analyze SQLite database"""
    result = {
        'db_type': 'SQLite',
        'path': db_path,
        'size_mb': get_db_size(db_path),
        'last_modified': get_last_modified(db_path),
        'tables': {},
        'errors': []
    }

    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()

        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
        tables = [row[0] for row in cursor.fetchall()]

        for table in tables:
            table_info = {}

            cursor.execute(f"SELECT sql FROM sqlite_master WHERE type='table' AND name='{table}'")
            schema = cursor.fetchone()
            table_info['schema'] = schema[0] if schema else 'N/A'

            try:
                cursor.execute(f"SELECT COUNT(*) FROM {table}")
                table_info['row_count'] = cursor.fetchone()[0]
            except Exception as e:
                table_info['row_count'] = f"Error: {e}"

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

def analyze_duckdb_database(db_path):
    """Analyze DuckDB database"""
    result = {
        'db_type': 'DuckDB',
        'path': db_path,
        'size_mb': get_db_size(db_path),
        'last_modified': get_last_modified(db_path),
        'tables': {},
        'errors': []
    }

    try:
        conn = duckdb.connect(db_path, read_only=True)

        # Get list of tables
        tables_result = conn.execute(
            "SELECT table_name FROM information_schema.tables WHERE table_schema='main'"
        ).fetchall()
        tables = [row[0] for row in tables_result]

        for table in tables:
            table_info = {}

            # Get schema
            schema_result = conn.execute(
                f"SELECT sql FROM duckdb_tables() WHERE table_name='{table}'"
            ).fetchall()
            table_info['schema'] = schema_result[0][0] if schema_result else 'N/A'

            # Get row count
            try:
                count_result = conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()
                table_info['row_count'] = count_result[0]
            except Exception as e:
                table_info['row_count'] = f"Error: {e}"

            # Get column info
            try:
                columns_result = conn.execute(
                    f"SELECT column_name, data_type, is_nullable FROM information_schema.columns "
                    f"WHERE table_name='{table}' ORDER BY ordinal_position"
                ).fetchall()
                table_info['columns'] = [
                    {
                        'name': col[0],
                        'type': col[1],
                        'nullable': col[2] == 'YES'
                    }
                    for col in columns_result
                ]
            except Exception as e:
                table_info['columns'] = f"Error: {e}"

            # Get sample data
            try:
                sample_result = conn.execute(f"SELECT * FROM {table} LIMIT 3").fetchall()
                col_names = [desc[0] for desc in conn.execute(f"SELECT * FROM {table} LIMIT 1").description]
                table_info['sample_data'] = {
                    'columns': col_names,
                    'rows': sample_result
                }
            except Exception as e:
                table_info['sample_data'] = f"Error: {e}"

            result['tables'][table] = table_info

        conn.close()

    except Exception as e:
        result['errors'].append(str(e))

    return result

def analyze_boltdb_database(db_path):
    """Analyze BoltDB database (limited analysis - need Go tools)"""
    result = {
        'db_type': 'BoltDB',
        'path': db_path,
        'size_mb': get_db_size(db_path),
        'last_modified': get_last_modified(db_path),
        'tables': {},
        'errors': ['BoltDB requires Go tools for full analysis. Limited information available.']
    }
    return result

def detect_db_type(db_path):
    """Detect database type"""
    try:
        with open(db_path, 'rb') as f:
            header = f.read(100)

        # SQLite magic number
        if header.startswith(b'SQLite format 3'):
            return 'sqlite'

        # DuckDB magic number
        if b'DUCK' in header[:50]:
            return 'duckdb'

        # BoltDB has no clear magic number but has specific structure
        # Check if file opens as SQLite or DuckDB first
        try:
            conn = sqlite3.connect(db_path)
            conn.close()
            return 'sqlite'
        except:
            pass

        try:
            conn = duckdb.connect(db_path, read_only=True)
            conn.close()
            return 'duckdb'
        except:
            pass

        # Default to BoltDB if nothing else works
        return 'boltdb'

    except Exception as e:
        return 'unknown'

def main():
    # Main databases to analyze
    main_dbs = [
        'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops_history.db',
        'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops.db',
        'C:/Users/robin/Downloads/opus_seo/seo-analyst-app/seo_analyst.db'
    ]

    # Sample customer databases
    customer_db_dir = Path('C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/customers')
    customer_dbs = []
    if customer_db_dir.exists():
        customer_dirs = sorted(customer_db_dir.iterdir())[:3]
        for customer_dir in customer_dirs:
            customer_db = customer_dir / 'customer.db'
            if customer_db.exists():
                customer_dbs.append(str(customer_db))

    all_dbs = main_dbs + customer_dbs

    results = {}
    total_tables = 0
    total_rows = 0

    print("="*80)
    print("DATABASE SCHEMA ANALYSIS - opus_seo Project")
    print("="*80)

    for db_path in all_dbs:
        if not os.path.exists(db_path):
            print(f"\n[SKIP] Not found: {db_path}")
            results[db_path] = {'error': 'File not found'}
            continue

        print(f"\n[ANALYZING] {os.path.basename(db_path)}")
        print(f"  Path: {db_path}")

        db_type = detect_db_type(db_path)
        print(f"  Type: {db_type.upper()}")

        if db_type == 'sqlite':
            result = analyze_sqlite_database(db_path)
        elif db_type == 'duckdb':
            result = analyze_duckdb_database(db_path)
        elif db_type == 'boltdb':
            result = analyze_boltdb_database(db_path)
        else:
            result = {
                'db_type': 'Unknown',
                'path': db_path,
                'errors': ['Unable to determine database type']
            }

        results[db_path] = result

        # Print table summary
        if 'tables' in result and result['tables']:
            print(f"  Tables: {len(result['tables'])}")
            for table_name, table_info in result['tables'].items():
                row_count = table_info.get('row_count', 'N/A')
                print(f"    - {table_name}: {row_count} rows")
                if isinstance(row_count, int):
                    total_rows += row_count
                    total_tables += 1
        else:
            print(f"  Tables: 0 (or analysis limited)")

        if result.get('errors'):
            print(f"  Errors: {'; '.join(result['errors'])}")

    # Save detailed results
    output_path = 'C:/Users/robin/Downloads/opus_seo/db_analysis_complete.json'
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, default=str)

    print("\n" + "="*80)
    print("ANALYSIS SUMMARY")
    print("="*80)
    print(f"Total databases analyzed: {len(results)}")
    print(f"Total tables: {total_tables}")
    print(f"Total approximate rows: {total_rows:,}")
    print(f"\nDetailed results saved to: {output_path}")

if __name__ == '__main__':
    main()
