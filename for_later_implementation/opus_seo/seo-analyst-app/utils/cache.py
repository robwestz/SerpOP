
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
