"""Create minimal project files used by the orchestrator (safe minimal implementation).
This script is intentionally simple and ASCII-only to avoid encoding issues on Windows consoles.
"""
from pathlib import Path

files = {
    "ingest/url_canon.py": """# URL canonicalization placeholder\ndef canonicalize_url(url: str) -> str:\n    return url.strip() if url else url\n""",
    "ingest/adapters/ahrefs_backlinks.py": """# Ahrefs adapter placeholder\n# Real implementation lives in ingest/adapters/ahrefs_backlinks.py in repo\n""",
}

base_dir = Path(".")
for file_path, content in files.items():
    full_path = base_dir / file_path
    full_path.parent.mkdir(parents=True, exist_ok=True)
    full_path.write_text(content)

print("Project scaffolding created (minimal)")
