#!/usr/bin/env python3
import sqlite3

dbs = [
    'C:/Users/robin/Downloads/opus_seo/Every_Client_BacklinkDbProject/data/output/linkops.db',
    'C:/Users/robin/Downloads/opus_seo/seo-analyst-app/seo_analyst.db'
]

for db_path in dbs:
    print(f"\n{'='*60}")
    print(f"Database: {db_path}")
    print('='*60)

    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()

        # Get ALL objects in database
        cursor.execute("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        objects = cursor.fetchall()

        print(f"\nTotal objects: {len(objects)}")

        for obj_type, name, sql in objects:
            print(f"\nType: {obj_type}")
            print(f"Name: {name}")
            print(f"SQL: {sql}")

            if obj_type == 'table' and not name.startswith('sqlite_'):
                cursor.execute(f"SELECT COUNT(*) FROM {name}")
                count = cursor.fetchone()[0]
                print(f"Row count: {count}")

        conn.close()

    except Exception as e:
        print(f"Error: {e}")
