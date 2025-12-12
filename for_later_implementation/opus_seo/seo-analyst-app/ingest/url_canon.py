"""URL canonicalization module for SEO Analyst App.
Implements strict canonicalization rules for consistent URL handling.
"""
import re
from urllib.parse import urlparse, urlunparse, parse_qs, urlencode, quote
import idna


class URLCanonicalizer:
    """Strict URL canonicalization following SEO best practices."""
    
    # Tracking parameters to remove
    TRACKING_PARAMS = {
        'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
        'gclid', 'fbclid', 'msclkid', 'yclid', 'vero_id', 'twclid',
        'dclid', 'gbraid', 'wbraid', 'li_fat_id', 'mc_cid', 'mc_eid',
        '_ga', '_gac', '_gl', 'fb_action_ids', 'fb_action_types'
    }
    
    # Default ports by scheme
    DEFAULT_PORTS = {
        'http': 80,
        'https': 443
    }
    
    @classmethod
    def canonicalize(cls, url: str) -> str:
        """
        Canonicalize URL according to strict rules:
        1. Lowercase hostname
        2. Prefer HTTPS (upgrade http -> https)
        3. Remove default ports
        4. Normalize slashes
        5. Remove tracking parameters
        6. Punycode for international domains
        7. Sort remaining query parameters
        
        Args:
            url: Raw URL string
            
        Returns:
            Canonicalized URL string
        """
        if not url:
            return ''
            
        # Handle protocol-relative URLs ("//example.com") by assuming https
        if url.startswith('//'):
            url = 'https:' + url

        # Parse first to detect existing scheme (urlparse handles case-insensitive schemes)
        try:
            parsed = urlparse(url)
        except Exception:
            return url  # Return original if parsing fails

        # If there was no scheme (e.g. 'example.com'), prepend https and reparse
        if not parsed.scheme:
            url = 'https://' + url
            try:
                parsed = urlparse(url)
            except Exception:
                return url

        # 1. Lowercase hostname
        hostname = (parsed.hostname or '').lower()
        
        # Determine original scheme and port
        original_scheme = parsed.scheme or 'https'
        original_port = parsed.port

        # 2. Prefer HTTPS: upgrade http -> https
        scheme = original_scheme
        if scheme == 'http':
            scheme = 'https'
        if scheme not in ('http', 'https'):
            scheme = 'https'

        # 3. Remove default ports (based on original scheme)
        port = original_port
        if original_port is not None and original_port == cls.DEFAULT_PORTS.get(original_scheme):
            port = None

        # 6. Punycode for international domains
        try:
            if hostname:
                hostname = idna.encode(hostname).decode('ascii')
        except (idna.IDNAError, UnicodeError):
            pass  # Keep original if encoding fails
            
        # 4. Normalize path slashes
        path = parsed.path or '/'
        # Remove duplicate slashes
        path = re.sub(r'/+', '/', path)
        # Ensure leading slash
        if not path.startswith('/'):
            path = '/' + path
        # Remove trailing slash unless it's root
        if len(path) > 1 and path.endswith('/'):
            path = path.rstrip('/')
            
        # 5. Process query parameters
        params = parse_qs(parsed.query, keep_blank_values=True)
        
        # Remove tracking parameters
        clean_params = {
            k: v for k, v in params.items() 
            if k.lower() not in cls.TRACKING_PARAMS
        }
        
        # 7. Sort remaining parameters
        # Keep as sequence of tuples so urlencode with doseq works predictably
        sorted_params = sorted(clean_params.items())
        
        # Reconstruct query string
        if sorted_params:
            query = urlencode(sorted_params, doseq=True)
        else:
            query = ''
            
        # Build netloc
        if port:
            netloc = f"{hostname}:{port}"
        else:
            netloc = hostname
            
        # Reconstruct URL
        canonical = urlunparse((
            scheme,
            netloc,
            path,
            '',  # params (semicolon-separated)
            query,
            ''   # fragment removed
        ))
        
        return canonical


def canonicalize_url(url: str) -> str:
    """Convenience function for URL canonicalization."""
    return URLCanonicalizer.canonicalize(url)


if __name__ == "__main__":
    # Module can be run directly for testing
    import sys
    if len(sys.argv) > 1:
        for url in sys.argv[1:]:
            print(f"{url} -> {canonicalize_url(url)}")
    else:
        # Test cases
        test_urls = [
            "HTTP://Example.COM:80/path//to///page?utm_source=test&b=2&a=1",
            "https://example.com:443/test?gclid=123&real=param",
            "example.com/test/",
            "http://münchen.de/über",
            "//example.com/path?fbclid=test&z=1&a=2"
        ]
        for url in test_urls:
            print(f"{url} -> {canonicalize_url(url)}")
