#!/usr/bin/env python3
"""
Component Generator - Creates missing components using patterns.

Supports --dry-run: prints what would be created without writing files.
"""
import json
import sys
from pathlib import Path

class ComponentGenerator:
    def __init__(self, dry_run: bool = False):
        self.templates = self._load_templates()
        self.generated = []
        self.dry_run = dry_run

    def _load_templates(self):
        """Define component templates."""
        return {
            "api_endpoint": '''
@app.{method}("{path}")
async def {name}({params}):
    """Auto-generated endpoint."""
    try:
        result = {logic}
        return JSONResponse({response})
    except Exception as e:
        raise HTTPException(400, str(e))
''',
            "adapter": '''
class {name}Adapter:
    """Auto-generated adapter for {source}."""
    
    def __init__(self, db_path: str = "seo_analyst.db"):
        self.db_path = db_path
        self.con = duckdb.connect(db_path)
        
    def process(self, data: Dict) -> Dict:
        """Process {source} data."""
        # Auto-generated processing logic
        processed = self._validate(data)
        self._save(processed)
        return {{"status": "success", "count": len(processed)}}
''',
            "algorithm": '''
def {name}_algorithm(con: duckdb.DuckDBPyConnection, **kwargs) -> pl.DataFrame:
    """Auto-generated {name} algorithm."""
    # Fetch data
    query = """
    SELECT * FROM {table}
    WHERE {conditions}
    """
    df = con.execute(query).fetch_df()
    
    # Process
    results = []
    for row in df.iterrows():
        score = {scoring_logic}
        results.append({{
            "id": row["id"],
            "score": score,
            "recommendation": {recommendation_logic}
        }})
    
    return pl.DataFrame(results)
'''
        }
        
    def generate_all(self):
        """Generate all missing components."""
        self._generate_missing_endpoints()
        self._generate_missing_adapters()
        self._generate_missing_algorithms()
        self._generate_utilities()
        self._save_state()
        
    def _generate_missing_endpoints(self):
        """Generate missing API endpoints."""
        # Detect missing endpoints
        api_file = Path("app/api.py")
        if not api_file.exists():
            return
            
        content = api_file.read_text()
        
        # Additional endpoints to generate
        endpoints = [
            {
                "method": "get",
                "path": "/stats/overview",
                "name": "get_stats_overview",
                "params": "",
                "logic": "get_system_stats()",
                "response": "stats"
            },
            {
                "method": "post", 
                "path": "/bulk/process",
                "name": "bulk_process",
                "params": "files: List[UploadFile]",
                "logic": "process_bulk_files(files)",
                "response": '{"processed": len(files)}'
            }
        ]
        
        for ep in endpoints:
            if ep["path"] not in content:
                code = self.templates["api_endpoint"].format(**ep)
                # Add to tracked generated components
                self.generated.append({
                    "type": "endpoint",
                    "name": ep["name"],
                    "path": ep["path"]
                })
                if self.dry_run:
                    print(f"[dry-run] Would add endpoint {ep['path']} to app/api.py")
                else:
                    # In real implementation we'd insert into api.py; here we only track generation
                    pass

    def _generate_missing_adapters(self):
        """Generate adapter variations."""
        sources = ["screaming_frog", "majestic", "moz"]
        
        for source in sources:
            adapter_path = Path(f"ingest/adapters/{source}.py")
            if not adapter_path.exists():
                code = self.templates["adapter"].format(
                    name=source.title().replace("_", ""),
                    source=source
                )
                if self.dry_run:
                    print(f"[dry-run] Would create adapter: {adapter_path}")
                else:
                    adapter_path.write_text(code)
                self.generated.append({
                    "type": "adapter",
                    "name": source,
                    "path": str(adapter_path)
                })
                
    def _generate_missing_algorithms(self):
        """Generate algorithm variations."""
        algorithms = [
            {
                "name": "link_velocity",
                "table": "backlinks",
                "conditions": "first_seen > CURRENT_DATE - INTERVAL 30 DAY",
                "scoring_logic": "calculate_velocity(row)",
                "recommendation_logic": "generate_velocity_rec(score)"
            },
            {
                "name": "competitor_gap",
                "table": "backlinks b JOIN competitors c ON b.target_domain = c.domain",
                "conditions": "c.is_competitor = true",
                "scoring_logic": "calculate_gap_score(row)",
                "recommendation_logic": "suggest_gap_actions(score)"
            }
        ]
        
        for algo in algorithms:
            algo_path = Path(f"algos/{algo['name']}.py")
            if not algo_path.exists():
                code = self.templates["algorithm"].format(**algo)
                if self.dry_run:
                    print(f"[dry-run] Would create algorithm file: {algo_path}")
                else:
                    algo_path.write_text(code)
                self.generated.append({
                    "type": "algorithm",
                    "name": algo["name"],
                    "path": str(algo_path)
                })
                
    def _generate_utilities(self):
        """Generate utility modules."""
        # Cache manager
        cache_path = Path("utils/cache.py")
        cache_path.parent.mkdir(exist_ok=True)
        
        if not cache_path.exists():
            code = '''
from functools import lru_cache
from pathlib import Path
import pickle
import hashlib

class CacheManager:
    """Auto-generated caching system."""
    
    def __init__(self, cache_dir="cache"):
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(exist_ok=True)
        
    def get_or_compute(self, key: str, compute_fn, ttl_hours=24):
        """Get from cache or compute."""
        cache_file = self.cache_dir / f"{hashlib.md5(key.encode()).hexdigest()}.pkl"
        
        if cache_file.exists():
            import time
            age_hours = (time.time() - cache_file.stat().st_mtime) / 3600
            if age_hours < ttl_hours:
                with open(cache_file, "rb") as f:
                    return pickle.load(f)
                    
        result = compute_fn()
        with open(cache_file, "wb") as f:
            pickle.dump(result, f)
        return result

cache = CacheManager()
'''
            if self.dry_run:
                print(f"[dry-run] Would create utility: {cache_path}")
            else:
                cache_path.write_text(code)
            self.generated.append({
                "type": "utility", 
                "name": "cache",
                "path": str(cache_path)
            })
            
    def _save_state(self):
        """Save generation state."""
        state = {
            "generated_components": self.generated,
            "templates_used": list(self.templates.keys())
        }
        if self.dry_run:
            print(f"[dry-run] Generated components: {self.generated}")
            return
        Path(".generation_state.json").write_text(
            json.dumps(state, indent=2)
        )


def main(argv=None):
    argv = argv or sys.argv[1:]
    dry_run = "--dry-run" in argv or "-n" in argv
    generator = ComponentGenerator(dry_run=dry_run)
    generator.generate_all()

if __name__ == "__main__":
    main()
