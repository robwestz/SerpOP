#!/usr/bin/env python3
"""
Auto Fixer - Automatically fixes detected issues.

Usage:
    python auto_fixer.py [--yes] [--dry-run]

If --yes is provided, missing packages will be installed automatically without prompting.
If --dry-run is provided, AutoFixer will only print planned changes and not write files or install packages.
"""
import subprocess
import json
import sys
from pathlib import Path
from typing import List

class AutoFixer:
    def __init__(self, auto_yes: bool = False, dry_run: bool = False):
        self.state = self._load_state()
        self.fixes_applied = []
        self.auto_yes = auto_yes
        self.dry_run = dry_run

    def _load_state(self):
        """Load state from verifier."""
        state_file = Path(".setup_state.json")
        if state_file.exists():
            return json.loads(state_file.read_text())
        return {"issues": []}
        
    def fix_all(self):
        """Apply all fixes or print them in dry-run."""
        for issue in self.state.get("issues", []):
            self._fix_issue(issue)
        self._update_state()
        
    def _fix_issue(self, issue):
        """Fix a specific issue or print intended action in dry-run."""
        fix_type = issue.get("type")

        if fix_type == "missing_package":
            self._install_package(issue["package"])
        elif fix_type == "missing_directory":
            path = issue["path"]
            if self.dry_run:
                print(f"[dry-run] Would create directory: {path}")
            else:
                Path(path).mkdir(parents=True, exist_ok=True)
                self.fixes_applied.append(f"Created {path}")
        elif fix_type in ["missing_database", "corrupt_database"]:
            if self.dry_run:
                print("[dry-run] Would initialize or reinitialize database: seo_analyst.db")
            else:
                self._init_database()
        elif fix_type == "missing_config":
            if self.dry_run:
                print(f"[dry-run] Would create config: {issue.get('config')}")
            else:
                self._create_config(issue.get("config"))

    def _install_package(self, package: str):
        """Install missing package with confirmation unless auto_yes is set."""
        if self.dry_run:
            print(f"[dry-run] Would install package: {package}")
            return

        if not self.auto_yes:
            # Ask user for confirmation
            try:
                resp = input(f"Install missing package '{package}'? [y/N]: ").strip().lower()
            except EOFError:
                resp = 'n'
            if resp != 'y':
                print(f"Skipping installation of {package}")
                return

        print(f"Installing {package}...")
        try:
            subprocess.run([
                sys.executable, "-m", "pip", "install", package
            ], check=True)
            self.fixes_applied.append(f"Installed {package}")
            print(f"Installed {package}")
        except subprocess.CalledProcessError as e:
            print(f"Could not install {package}: {e}")
        except Exception as e:
            print(f"Unexpected error installing {package}: {e}")

    def _init_database(self):
        """Initialize database."""
        try:
            import duckdb
            con = duckdb.connect("seo_analyst.db")
            if Path("data/schema.sql").exists():
                con.execute(Path("data/schema.sql").read_text())
            else:
                # Create minimal schema
                con.execute("""
                    CREATE TABLE IF NOT EXISTS backlinks (
                        id INTEGER PRIMARY KEY,
                        src_url VARCHAR,
                        dst_url VARCHAR,
                        anchor_text VARCHAR
                    )
                """)
            con.close()
            self.fixes_applied.append("Initialized database")
            print("Initialized database")
        except Exception as e:
            print(f"Database init failed: {e}")
            
    def _create_config(self, config_type: str):
        """Create missing configuration files."""
        configs = {
            "env": {
                "path": ".env",
                "content": """
# SEO Analyst Configuration
API_PORT=8000
DB_PATH=seo_analyst.db
LOG_LEVEL=INFO
CACHE_ENABLED=true
"""
            },
            "logging": {
                "path": "config/logging.yaml",
                "content": """
version: 1
handlers:
  file:
    class: logging.FileHandler
    filename: logs/app.log
root:
  level: INFO
  handlers: [file]
"""
            }
        }
        
        if not config_type:
            return
        if config_type in configs:
            cfg = configs[config_type]
            if self.dry_run:
                print(f"[dry-run] Would create file: {cfg['path']}")
                return
            Path(cfg["path"]).parent.mkdir(exist_ok=True)
            Path(cfg["path"]).write_text(cfg["content"])
            self.fixes_applied.append(f"Created {cfg['path']}")
            print(f"Created {cfg['path']}")

    def _update_state(self):
        """Update state file."""
        if self.dry_run:
            print(f"[dry-run] Fixes that would be applied: {self.fixes_applied}")
            return
        self.state["fixes_applied"] = self.fixes_applied
        Path(".setup_state.json").write_text(
            json.dumps(self.state, indent=2)
        )


def main(argv: List[str] = None):
    argv = argv or sys.argv[1:]
    auto_yes = "--yes" in argv or "-y" in argv
    dry_run = "--dry-run" in argv or "-n" in argv
    fixer = AutoFixer(auto_yes=auto_yes, dry_run=dry_run)
    fixer.fix_all()

if __name__ == "__main__":
    main()
