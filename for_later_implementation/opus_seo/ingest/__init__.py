# Lightweight compatibility package so `import ingest.url_canon` works during tests.
# This re-exports the implementation from seo-analyst-app/ingest/url_canon.py
from importlib import util
from pathlib import Path

_real_path = Path(__file__).parent.parent / 'seo-analyst-app' / 'ingest' / 'url_canon.py'
_spec = util.spec_from_file_location('ingest._url_canon_impl', str(_real_path))
_impl = util.module_from_spec(_spec)
_spec.loader.exec_module(_impl)

# Re-export symbols expected by tests
canonicalize_url = _impl.canonicalize_url
URLCanonicalizer = _impl.URLCanonicalizer

# Also provide a submodule-like attribute to mimic `ingest.url_canon`
import sys
sys.modules['ingest.url_canon'] = _impl

