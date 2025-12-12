"""Anchor Policy Algorithm for SEO Analyst App.
Analyzes anchor text distribution and provides optimization recommendations.
"""
import re
from typing import Dict, List, Optional, Tuple
import polars as pl
import duckdb
from dataclasses import dataclass
from collections import defaultdict


@dataclass
class AnchorPolicyResult:
    """Result for a single target URL anchor analysis."""
    target_url: str
    anchor_distribution: Dict[str, float]  # category -> percentage
    violations: List[str]
    recommendations: List[str]
    suggested_anchors: List[str]
    total_links: int


class AnchorPolicyAnalyzer:
    """Analyzes anchor text distribution and enforces policy rules."""
    
    # Default policy intervals (configurable)
    DEFAULT_POLICY = {
        'exact': {'max': 15.0, 'warning': 12.0},
        'partial': {'min': 20.0, 'max': 40.0, 'ideal': 30.0},
        'brand': {'min': 20.0, 'max': 40.0, 'ideal': 30.0},
        'generic': {'max': 25.0, 'warning': 20.0},
        'url': {'max': 15.0, 'warning': 12.0}
    }
    
    # Common generic anchors
    GENERIC_ANCHORS = {
        'click here', 'here', 'read more', 'learn more', 'more', 
        'this', 'link', 'website', 'site', 'page', 'article',
        'more info', 'more information', 'details', 'info',
        'download', 'get', 'view', 'see', 'check', 'visit'
    }
    
    def __init__(self, con: duckdb.DuckDBPyConnection, policy: Optional[Dict] = None):
        """Initialize analyzer with database connection and optional custom policy."""
        self.con = con
        self.policy = policy or self.DEFAULT_POLICY
        
    def analyze(self, min_links: int = 10) -> List[AnchorPolicyResult]:
        """
        Analyze anchor text distribution for all target URLs.
        
        Args:
            min_links: Minimum number of backlinks required for analysis
            
        Returns:
            List of AnchorPolicyResult objects
        """
        # Get anchor data grouped by target URL
        anchor_data = self._get_anchor_data(min_links)
        
        results = []
        for target_url, anchors in anchor_data.items():
            result = self._analyze_url_anchors(target_url, anchors)
            results.append(result)
            
        return results
        
    def _get_anchor_data(self, min_links: int) -> Dict[str, List[Tuple[str, str]]]:
        """Fetch anchor text data from database."""
        query = f"""
        WITH link_counts AS (
            SELECT dst_url, COUNT(*) as link_count
            FROM backlinks
            WHERE anchor_text IS NOT NULL AND anchor_text != ''
            GROUP BY dst_url
            HAVING COUNT(*) >= {min_links}
        )
        SELECT b.dst_url, b.anchor_text, b.target_domain
        FROM backlinks b
        INNER JOIN link_counts lc ON b.dst_url = lc.dst_url
        WHERE b.anchor_text IS NOT NULL AND b.anchor_text != ''
        """
        
        result = self.con.execute(query).fetchall()
        
        # Group by target URL
        anchor_data = defaultdict(list)
        for dst_url, anchor_text, target_domain in result:
            anchor_data[dst_url].append((anchor_text, target_domain))
            
        return dict(anchor_data)
        
    def _analyze_url_anchors(self, target_url: str, anchors: List[Tuple[str, str]]) -> AnchorPolicyResult:
        """Analyze anchors for a single URL."""
        # Categorize anchors
        categories = defaultdict(int)
        total_links = len(anchors)
        
        # Extract brand from domain
        domain = anchors[0][1] if anchors else ''
        brand_terms = self._extract_brand_terms(domain)
        
        for anchor_text, _ in anchors:
            category = self._categorize_anchor(anchor_text, target_url, brand_terms)
            categories[category] += 1
            
        # Calculate percentages
        distribution = {
            cat: (count / total_links) * 100
            for cat, count in categories.items()
        }
        
        # Ensure all categories exist
        for cat in ['exact', 'partial', 'brand', 'generic', 'url']:
            if cat not in distribution:
                distribution[cat] = 0.0
                
        # Check violations
        violations = self._check_violations(distribution)
        
        # Generate recommendations
        recommendations = self._generate_recommendations(distribution)
        
        # Suggest new anchors if needed
        suggested_anchors = self._suggest_anchors(target_url, distribution, brand_terms)
        
        return AnchorPolicyResult(
            target_url=target_url,
            anchor_distribution=distribution,
            violations=violations,
            recommendations=recommendations,
            suggested_anchors=suggested_anchors,
            total_links=total_links
        )
        
    def _categorize_anchor(self, anchor_text: str, target_url: str, brand_terms: List[str]) -> str:
        """Categorize anchor text into: exact, partial, brand, generic, or url."""
        anchor_lower = anchor_text.lower().strip()
        
        # Check if URL
        if self._is_url_anchor(anchor_lower):
            return 'url'
            
        # Check if generic
        if anchor_lower in self.GENERIC_ANCHORS:
            return 'generic'
            
        # Check if brand
        if any(term in anchor_lower for term in brand_terms):
            return 'brand'
            
        # Get page title/keywords (simplified - in real implementation would fetch from DB)
        page_keywords = self._extract_keywords_from_url(target_url)
        page_phrase = ' '.join(page_keywords).lower() if page_keywords else ''

        # Check if exact match (full phrase or exact keyword)
        if page_phrase and page_phrase == anchor_lower:
            return 'exact'
        if any(keyword == anchor_lower for keyword in page_keywords):
            return 'exact'
            
        # Check if partial match
        if any(keyword in anchor_lower or anchor_lower in keyword for keyword in page_keywords):
            return 'partial'
            
        # Default to generic if no match
        return 'generic'
        
    def _is_url_anchor(self, anchor: str) -> bool:
        """Check if anchor is a URL."""
        url_patterns = [
            r'^https?://',
            r'^www\.',
            r'\.(com|org|net|io|co|gov|edu)(/|$)',
            r'^[a-z0-9-]+\.[a-z]{2,}(/|$)'
        ]
        return any(re.search(pattern, anchor) for pattern in url_patterns)
        
    def _extract_brand_terms(self, domain: str) -> List[str]:
        """Extract brand terms from domain."""
        if not domain:
            return []
            
        # Remove TLD
        parts = domain.split('.')
        if len(parts) > 1:
            brand = parts[0]
        else:
            brand = domain
            
        # Generate variations
        terms = [brand]
        
        # Add variations without common prefixes
        if brand.startswith('www'):
            terms.append(brand[3:])
            
        # Add spaced version if contains hyphens
        if '-' in brand:
            terms.append(brand.replace('-', ' '))
            
        return [term.lower() for term in terms if term]
        
    def _extract_keywords_from_url(self, url: str) -> List[str]:
        """Extract potential keywords from URL structure."""
        # Simple extraction from URL path
        from urllib.parse import urlparse
        
        try:
            parsed = urlparse(url)
            path = parsed.path.strip('/')
            
            if not path:
                return []
                
            # Split by common separators
            parts = re.split(r'[-_/]', path)
            
            # Filter out common non-keywords
            keywords = [
                part.lower() for part in parts
                if len(part) > 2 and not part.isdigit()
            ]
            
            return keywords[:5]  # Limit to top 5
        except:
            return []
            
    def _check_violations(self, distribution: Dict[str, float]) -> List[str]:
        """Check for policy violations."""
        violations = []
        
        # Check exact match
        if distribution['exact'] > self.policy['exact']['max']:
            violations.append(f"Exact match anchors too high: {distribution['exact']:.1f}% > {self.policy['exact']['max']}%")
            
        # Check brand
        if distribution['brand'] < self.policy['brand']['min']:
            violations.append(f"Brand anchors too low: {distribution['brand']:.1f}% < {self.policy['brand']['min']}%")
        elif distribution['brand'] > self.policy['brand']['max']:
            violations.append(f"Brand anchors too high: {distribution['brand']:.1f}% > {self.policy['brand']['max']}%")
            
        # Check generic
        if distribution['generic'] > self.policy['generic']['max']:
            violations.append(f"Generic anchors too high: {distribution['generic']:.1f}% > {self.policy['generic']['max']}%")
            
        # Check URL
        if distribution['url'] > self.policy['url']['max']:
            violations.append(f"URL anchors too high: {distribution['url']:.1f}% > {self.policy['url']['max']}%")
            
        return violations
        
    def _generate_recommendations(self, distribution: Dict[str, float]) -> List[str]:
        """Generate actionable recommendations."""
        recommendations = []
        
        # Exact match recommendations
        if distribution['exact'] > self.policy['exact']['max']:
            reduction = distribution['exact'] - self.policy['exact']['max']
            recommendations.append(f"Reduce exact match anchors by {reduction:.0f} percentage points")
            
        # Brand recommendations
        if distribution['brand'] < self.policy['brand']['min']:
            increase = self.policy['brand']['ideal'] - distribution['brand']
            recommendations.append(f"Increase brand anchors by {increase:.0f} percentage points")
        elif distribution['brand'] > self.policy['brand']['max']:
            reduction = distribution['brand'] - self.policy['brand']['ideal']
            recommendations.append(f"Reduce brand anchors by {reduction:.0f} percentage points")
            
        # Partial match recommendations
        if distribution['partial'] < self.policy['partial']['min']:
            increase = self.policy['partial']['ideal'] - distribution['partial']
            recommendations.append(f"Increase partial match anchors by {increase:.0f} percentage points")
            
        # Generic recommendations
        if distribution['generic'] > self.policy['generic']['max']:
            reduction = distribution['generic'] - self.policy['generic']['warning']
            recommendations.append(f"Reduce generic anchors by {reduction:.0f} percentage points")
            
        return recommendations
        
    def _suggest_anchors(self, url: str, distribution: Dict[str, float], brand_terms: List[str]) -> List[str]:
        """Suggest new anchor texts based on needed distribution adjustments."""
        suggestions = []
        
        # Need more brand anchors?
        if distribution['brand'] < self.policy['brand']['ideal']:
            if brand_terms:
                brand = brand_terms[0]
                suggestions.extend([
                    f"{brand.title()} Official Site",
                    f"Visit {brand.title()}",
                    f"{brand.title()} - Industry Leader"
                ])
                
        # Need more partial anchors?
        if distribution['partial'] < self.policy['partial']['ideal']:
            keywords = self._extract_keywords_from_url(url)
            if keywords:
                main_keyword = keywords[0]
                suggestions.extend([
                    f"best {main_keyword} guide",
                    f"comprehensive {main_keyword} resource",
                    f"learn about {main_keyword}"
                ])
                
        return suggestions[:3]  # Return top 3 suggestions
        

def calculate_anchor_policy(con: duckdb.DuckDBPyConnection, min_links: int = 10) -> pl.DataFrame:
    """
    Main entry point for anchor policy calculation.
    
    Args:
        con: DuckDB connection
        min_links: Minimum backlinks required for analysis
        
    Returns:
        Polars DataFrame with analysis results
    """
    analyzer = AnchorPolicyAnalyzer(con)
    results = analyzer.analyze(min_links)
    
    # Convert to DataFrame format
    rows = []
    for result in results:
        row = {
            'target_url': result.target_url,
            'total_links': result.total_links,
            'exact_pct': result.anchor_distribution.get('exact', 0),
            'partial_pct': result.anchor_distribution.get('partial', 0),
            'brand_pct': result.anchor_distribution.get('brand', 0),
            'generic_pct': result.anchor_distribution.get('generic', 0),
            'url_pct': result.anchor_distribution.get('url', 0),
            'violations': '|'.join(result.violations) if result.violations else '',
            'recommendations': '|'.join(result.recommendations) if result.recommendations else '',
            'suggested_anchors': '|'.join(result.suggested_anchors) if result.suggested_anchors else ''
        }
        rows.append(row)
        
    return pl.DataFrame(rows)


if __name__ == "__main__":
    # Test execution
    con = duckdb.connect('seo_analyst.db')
    df = calculate_anchor_policy(con)
    print(df)
