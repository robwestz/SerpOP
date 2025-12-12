"""Core Web Vitals Impact Analysis for SEO Analyst App.
Correlates PageSpeed scores with GSC performance metrics.
"""
from typing import List, Dict, Optional, Tuple
from datetime import datetime, timedelta
import numpy as np
import polars as pl
import duckdb
from scipy import stats


class CWVImpactAnalyzer:
    """Analyze correlation between Core Web Vitals and search performance."""
    
    def __init__(self, con: duckdb.DuckDBPyConnection):
        """Initialize analyzer."""
        self.con = con
        
    def analyze(self, lag_days: int = 14, min_data_points: int = 7) -> pl.DataFrame:
        """
        Analyze CWV impact on search performance.
        
        Args:
            lag_days: Days to lag CWV changes vs performance changes
            min_data_points: Minimum data points required for correlation
            
        Returns:
            DataFrame with impact analysis
        """
        # Get URLs with both PageSpeed and GSC data
        urls_with_data = self._get_urls_with_data()
        
        if not urls_with_data:
            return pl.DataFrame()
            
        results = []
        
        for url in urls_with_data:
            impact = self._analyze_url_impact(url, lag_days, min_data_points)
            if impact:
                results.append(impact)
                
        return pl.DataFrame(results)
        
    def _get_urls_with_data(self) -> List[str]:
        """Get URLs that have both PageSpeed and GSC data."""
        query = """
        SELECT DISTINCT p.url
        FROM pagespeed p
        INNER JOIN gsc_performance g ON p.url = g.url
        WHERE p.strategy = 'mobile'
        """
        
        result = self.con.execute(query).fetchall()
        return [row[0] for row in result]
        
    def _analyze_url_impact(self, url: str, lag_days: int, min_points: int) -> Optional[Dict]:
        """Analyze impact for a single URL."""
        # Get PageSpeed timeline
        ps_data = self._get_pagespeed_timeline(url)
        
        # Get GSC timeline
        gsc_data = self._get_gsc_timeline(url)
        
        if len(ps_data) < min_points or len(gsc_data) < min_points:
            return None
            
        # Calculate correlations with lag
        correlations = self._calculate_lagged_correlation(ps_data, gsc_data, lag_days)
        
        if not correlations:
            return None
            
        # Generate insights
        impact_score = self._calculate_impact_score(correlations)
        recommendation = self._generate_recommendation(ps_data, correlations)
        
        return {
            'url': url,
            'impact_score': impact_score,
            'n_points': len(ps_data),
            'recommendation_text': recommendation,
            'score_correlation': correlations.get('score_position', 0),
            'lcp_correlation': correlations.get('lcp_position', 0),
            'cls_correlation': correlations.get('cls_position', 0),
            'avg_score': np.mean([p['score'] for p in ps_data]),
            'avg_position': np.mean([g['avg_position'] for g in gsc_data]),
            'position_trend': self._calculate_trend([g['avg_position'] for g in gsc_data])
        }
        
    def _get_pagespeed_timeline(self, url: str) -> List[Dict]:
        """Get PageSpeed scores over time."""
        query = """
        SELECT 
            DATE(fetched_at) as date,
            AVG(score) as score,
            AVG(lcp_ms) as lcp_ms,
            AVG(cls) as cls
        FROM pagespeed
        WHERE url = ? AND strategy = 'mobile'
        GROUP BY DATE(fetched_at)
        ORDER BY date
        """
        
        result = self.con.execute(query, [url]).fetchall()
        
        return [
            {
                'date': row[0],
                'score': row[1],
                'lcp_ms': row[2],
                'cls': row[3]
            }
            for row in result
        ]
        
    def _get_gsc_timeline(self, url: str) -> List[Dict]:
        """Get GSC performance over time."""
        query = """
        SELECT 
            day,
            AVG(position) as avg_position,
            AVG(ctr) as avg_ctr,
            SUM(clicks) as total_clicks,
            SUM(impressions) as total_impressions
        FROM gsc_performance
        WHERE url = ?
        GROUP BY day
        ORDER BY day
        """
        
        result = self.con.execute(query, [url]).fetchall()
        
        return [
            {
                'date': row[0],
                'avg_position': row[1],
                'avg_ctr': row[2],
                'clicks': row[3],
                'impressions': row[4]
            }
            for row in result
        ]
        
    def _calculate_lagged_correlation(self, ps_data: List[Dict], gsc_data: List[Dict], 
                                    lag_days: int) -> Dict[str, float]:
        """Calculate correlation with time lag."""
        correlations = {}
        
        # Create aligned time series
        ps_dict = {p['date']: p for p in ps_data}
        gsc_dict = {g['date']: g for g in gsc_data}
        
        # Find overlapping dates with lag
        paired_data = []
        
        for ps_date, ps_values in ps_dict.items():
            # Look for GSC data lag_days later
            target_date = ps_date + timedelta(days=lag_days)
            
            if target_date in gsc_dict:
                paired_data.append({
                    'ps': ps_values,
                    'gsc': gsc_dict[target_date]
                })
                
        if len(paired_data) < 3:  # Need at least 3 points
            return {}
            
        # Calculate correlations
        # Score vs Position (negative correlation is good)
        scores = [p['ps']['score'] for p in paired_data]
        positions = [p['gsc']['avg_position'] for p in paired_data]
        
        if len(set(scores)) > 1 and len(set(positions)) > 1:
            corr, _ = stats.pearsonr(scores, positions)
            correlations['score_position'] = corr
            
        # LCP vs Position
        lcp_values = [p['ps']['lcp_ms'] for p in paired_data]
        if len(set(lcp_values)) > 1:
            corr, _ = stats.pearsonr(lcp_values, positions)
            correlations['lcp_position'] = corr
            
        # CLS vs Position  
        cls_values = [p['ps']['cls'] for p in paired_data]
        if len(set(cls_values)) > 1:
            corr, _ = stats.pearsonr(cls_values, positions)
            correlations['cls_position'] = corr
            
        # Score vs CTR (positive correlation is good)
        ctrs = [p['gsc']['avg_ctr'] for p in paired_data]
        if len(set(ctrs)) > 1:
            corr, _ = stats.pearsonr(scores, ctrs)
            correlations['score_ctr'] = corr
            
        return correlations
        
    def _calculate_impact_score(self, correlations: Dict[str, float]) -> float:
        """Calculate overall impact score (0-1)."""
        if not correlations:
            return 0.0
            
        # Score-position correlation is negative when good
        score_impact = abs(correlations.get('score_position', 0))
        
        # LCP and CLS correlations should be positive (worse metrics = worse position)
        lcp_impact = max(0, correlations.get('lcp_position', 0))
        cls_impact = max(0, correlations.get('cls_position', 0))
        
        # CTR correlation should be positive
        ctr_impact = max(0, correlations.get('score_ctr', 0))
        
        # Weighted average
        impact = (
            score_impact * 0.4 +
            lcp_impact * 0.2 +
            cls_impact * 0.2 +
            ctr_impact * 0.2
        )
        
        return min(impact, 1.0)
        
    def _calculate_trend(self, values: List[float]) -> float:
        """Calculate trend coefficient."""
        if len(values) < 2:
            return 0.0
            
        x = list(range(len(values)))
        try:
            slope, _, _, _, _ = stats.linregress(x, values)
            return slope
        except:
            return 0.0
            
    def _generate_recommendation(self, ps_data: List[Dict], correlations: Dict[str, float]) -> str:
        """Generate recommendation text based on analysis."""
        avg_score = np.mean([p['score'] for p in ps_data])
        latest_score = ps_data[-1]['score'] if ps_data else 0
        
        if avg_score < 50:
            severity = "Critical"
            action = "Urgent optimization needed"
        elif avg_score < 75:
            severity = "Important" 
            action = "Performance improvements recommended"
        else:
            severity = "Minor"
            action = "Monitor and maintain performance"
            
        # Check strongest correlation
        if correlations:
            strongest = max(correlations.items(), key=lambda x: abs(x[1]))
            metric, corr = strongest
            
            if 'lcp' in metric and abs(corr) > 0.5:
                action += ". Focus on improving Largest Contentful Paint"
            elif 'cls' in metric and abs(corr) > 0.5:
                action += ". Address Cumulative Layout Shift issues"
                
        return f"{severity}: {action}. Current score: {latest_score:.0f}/100"
        

def calculate_cwv_impact(con: duckdb.DuckDBPyConnection, lag_days: int = 14) -> pl.DataFrame:
    """
    Main entry point for CWV impact analysis.
    
    Args:
        con: Database connection
        lag_days: Days to lag for correlation analysis
        
    Returns:
        DataFrame with impact analysis
    """
    analyzer = CWVImpactAnalyzer(con)
    return analyzer.analyze(lag_days)


if __name__ == "__main__":
    # Test execution
    con = duckdb.connect('seo_analyst.db')
    impact_df = calculate_cwv_impact(con)
    
    print("CWV Impact Analysis:")
    print(impact_df)
