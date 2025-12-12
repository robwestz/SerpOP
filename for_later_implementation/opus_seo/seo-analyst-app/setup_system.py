# python
#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verify environment for SEO Analyst."""

import sys
from pathlib import Path
import subprocess


def verify_environment() -> int:
    """Return 0 on success, non-zero on failure (no sys.exit here)."""
    min_version = (3, 8)
    if sys.version_info[:2] < min_version:
        print(f"ERROR: Python {min_version[0]}.{min_version[1]}+ required, found {sys.version_info.major}.{sys.version_info.minor}")
        return 1
    print(f"OK: Python {sys.version_info.major}.{sys.version_info.minor} OK")

    base = Path(__file__).parent
    cfg = base / 'system_config.json'
    if not cfg.exists():
        print(f"ERROR: Missing configuration file: {cfg.name}")
        return 1
    print(f"OK: Found {cfg.name}")

    print("OK: Environment verification passed")
    return 0


class SetupOrchestrator:
    def __init__(self, auto_yes: bool = False, dry_run: bool = False):
        self.config = {
            "verified": {},
            "generated": {},
            "enhanced": {}
        }
        self.base_path = Path(__file__).parent
        self.auto_yes = auto_yes
        self.dry_run = dry_run

    def run(self):
        """Master orchestration - runs all setup components."""
        print("SEO Analyst Master Setup Starting...")

        # 1. Verify environment
        self._run_component("verify_environment.py", "Environment Check")

        # 2. Fix any issues
        self._run_component("auto_fixer.py", "Auto-Fix Issues")

        # 3. Generate missing components
        self._run_component("component_generator.py", "Generate Components")

        # 4. Enhance with patterns
        self._run_component("pattern_enhancer.py", "Enhance System")

        # 5. Create monitoring
        self._run_component("monitor_builder.py", "Build Monitoring")

        print("\nSetup Complete! Run: python app/api.py")

    def _run_component(self, script, name):
        """Run a component script and capture results."""
        print(f"\n[Component] Running {name}...")
        try:
            # Call local verifier directly to avoid exiting the process early
            if script == "verify_environment.py":
                rc = verify_environment()
                if rc != 0:
                    print(f"ERROR: {name} failed")
                    sys.exit(1)
                print(f"OK: {name} completed")
                return

            cmd = [sys.executable, str(self.base_path / script)]
            # forward auto_yes flag to auto_fixer
            if script == "auto_fixer.py" and self.auto_yes:
                cmd.append("--yes")
            # forward dry-run to all components if set
            if self.dry_run:
                cmd.append("--dry-run")

            result = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                cwd=self.base_path
            )
            if result.returncode != 0:
                print(f"ERROR: {name} failed: {result.stderr.strip()}")
                sys.exit(1)
            # stream stdout for visibility if present
            if result.stdout:
                print(result.stdout.strip())
            print(f"OK: {name} completed")
        except Exception as e:
            print(f"ERROR: Error running {script}: {e}")
            sys.exit(1)


if __name__ == "__main__":
    auto_yes = "--yes" in sys.argv or "-y" in sys.argv
    dry_run = "--dry-run" in sys.argv or "-n" in sys.argv
    SetupOrchestrator(auto_yes=auto_yes, dry_run=dry_run).run()
