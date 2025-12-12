import duckdb
import shutil
from pathlib import Path
import datetime
import sys

# Robust base detection: assume script lives in repo root (or run from repo root)
BASE = Path(__file__).parent
app_dir = BASE / 'seo-analyst-app'
if not app_dir.exists():
    app_dir = BASE

DB_NAME = 'seo_analyst.db'
db_path = app_dir / DB_NAME

# CLI flags
dry_run = '--dry-run' in sys.argv or '-n' in sys.argv

if not db_path.exists():
    print('No database found at', db_path)
    sys.exit(0)

# Prepare backup path
backups_dir = BASE / 'backups'
backups_dir.mkdir(parents=True, exist_ok=True)
stamp = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
backup_path = backups_dir / f"{db_path.stem}.backup_{stamp}.db"

if dry_run:
    print('[dry-run] Would create DB backup:', backup_path)
else:
    shutil.copy2(db_path, backup_path)
    print('Backed up DB to', backup_path)

# Connect and inspect
con = duckdb.connect(str(db_path))
try:
    tables = [t[0] for t in con.execute('SHOW TABLES').fetchall()]
    print('Found tables:', tables)

    if 'backlinks' not in tables:
        print('Table "backlinks" not present in DB; nothing to migrate.')
        con.close()
        sys.exit(0)

    # Get column info
    info = con.execute("PRAGMA table_info('backlinks')").fetchall()
    cols = [r[1] for r in info]  # pragma returns (cid, name, type, ...)
    print('backlinks columns:', cols)

    if 'id' in cols:
        print('id column already present; no action needed.')
    else:
        if dry_run:
            print('[dry-run] Would run: ALTER TABLE backlinks ADD COLUMN id INTEGER')
        else:
            print('Adding id column to backlinks')
            con.execute("ALTER TABLE backlinks ADD COLUMN id INTEGER")
            print('Added id column')

finally:
    con.close()

print('Migration script finished')
