"""Tests for URL canonicalization."""
import pytest
from ingest.url_canon import canonicalize_url


class TestURLCanonicalizer:
    """Test URL canonicalization rules."""
    
    def test_lowercase_hostname(self):
        """Test hostname lowercasing."""
        assert canonicalize_url("https://Example.COM/path") == "https://example.com/path"
        assert canonicalize_url("HTTP://TEST.ORG") == "https://test.org/"
        
    def test_https_preference(self):
        """Test HTTPS preference."""
        assert canonicalize_url("http://example.com") == "https://example.com/"
        assert canonicalize_url("https://example.com") == "https://example.com/"
        
    def test_remove_default_ports(self):
        """Test default port removal."""
        assert canonicalize_url("https://example.com:443/") == "https://example.com/"
        assert canonicalize_url("http://example.com:80/") == "https://example.com/"
        assert canonicalize_url("https://example.com:8080/") == "https://example.com:8080/"
        
    def test_normalize_slashes(self):
        """Test slash normalization."""
        assert canonicalize_url("https://example.com//path///to//page") == "https://example.com/path/to/page"
        assert canonicalize_url("https://example.com/path/") == "https://example.com/path"
        assert canonicalize_url("https://example.com/") == "https://example.com/"
        assert canonicalize_url("https://example.com") == "https://example.com/"
        
    def test_remove_tracking_params(self):
        """Test tracking parameter removal."""
        assert canonicalize_url("https://example.com/?utm_source=test&page=1") == "https://example.com/?page=1"
        assert canonicalize_url("https://example.com/?gclid=123&q=search") == "https://example.com/?q=search"
        assert canonicalize_url("https://example.com/?fbclid=abc&utm_medium=social") == "https://example.com/"
        
    def test_sort_query_params(self):
        """Test query parameter sorting."""
        assert canonicalize_url("https://example.com/?z=1&a=2&m=3") == "https://example.com/?a=2&m=3&z=1"
        assert canonicalize_url("https://example.com/?b=2&a=1") == "https://example.com/?a=1&b=2"
        
    def test_punycode(self):
        """Test international domain handling."""
        assert canonicalize_url("https://münchen.de/") == "https://xn--mnchen-3ya.de/"
        assert canonicalize_url("https://日本.jp/") == "https://xn--wgv71a.jp/"
        
    def test_edge_cases(self):
        """Test edge cases."""
        assert canonicalize_url("") == ""
        assert canonicalize_url("not-a-url") == "https://not-a-url/"
        assert canonicalize_url("//example.com/path") == "https://example.com/path"
        assert canonicalize_url("example.com/test?utm_source=test") == "https://example.com/test"
