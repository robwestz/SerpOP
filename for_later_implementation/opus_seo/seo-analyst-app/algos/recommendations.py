"""Upgraded Recommendations Algorithm for SEO Analyst App.
Combines coverage, TMS, anchor policy, and CWV impact analyses.
"""
import json
from pathlib import Path
from typing import Dict, List, Any, Optional
from datetime import datetime
import polars as pl
import duckdb

# Import other algorithms
from algos.tms_embeddings import score_links
from algos.anchor_policy import calculate_anchor_policy


class RecommendationEngine:
    """Generate comprehensive SEO recommendations."""
    
    def __init__(self, con: duckdb.DuckDBPyConnection, output_dir: str = "outputs"):
        """Initialize recommendation engine."""
        self.con = con
        self.output_dir = Path(output_dir)
        self.output_dir.mkdir(exist_ok=True)
        
    def run(self) -> List[Dict[str, Any]]:
        """
        Run all analysis algorithms and generate recommendations.
        
        Returns:
            List of recommendation objects
        """
        recommendations = []
        
        # 1. Coverage Analysis (existing functionality)
        coverage_recs = self._analyze_coverage()
        recommendations.extend(coverage_recs)
        
        # 2. TMS Analysis
        tms_recs = self._analyze_tms()
        recommendations.extend(tms_recs)
        
        # 3. Anchor Policy Analysis
        anchor_recs = self._analyze_anchor_policy()
        recommendations.extend(anchor_recs)
        
        # 4. CWV Impact Analysis (if data available)
        cwv_recs = self._analyze_cwv_impact()
        recommendations.extend(cwv_recs)
        
        # Sort by severity and priority
        recommendations = self._prioritize_recommendations(recommendations)
        
        # Save outputs
        self._save_outputs(recommendations)
        
        return recommendations
        
    def _analyze_coverage(self) -> List[Dict[str, Any]]:
        """Analyze backlink coverage for priority pages."""
        recs = []
        
        # Check if priority_pages exists
        try:
            priority_count = self.con.execute("SELECT COUNT(*) FROM priority_pages").fetchone()[0]
            if priority_count == 0:
                return []
        except:
            return []
            
        # Find pages with low coverage
        query = """
        WITH coverage AS (
            SELECT 
                pp.url,
                pp.priority_score,
                COUNT(DISTINCT b.src_domain) as referring_domains,
                COUNT(DISTINCT b.src_url) as backlinks
            FROM priority_pages pp
            LEFT JOIN backlinks b ON b.dst_url = pp.url
            GROUP BY pp.url, pp.priority_score
        )
        SELECT *
        FROM coverage
        WHERE referring_domains < 10
        AND priority_score > 0.7
        ORDER BY priority_score DESC
        LIMIT 20
        """
        
        results = self.con.execute(query).fetchdf()
        
        for _, row in results.iterrows():
            recs.append({
                'type': 'coverage',
                'severity': 'high' if row['referring_domains'] < 5 else 'medium',
                'target_url': row['url'],
                'action': 'increase_backlinks',
                'reason': f"High-priority page has only {row['referring_domains']} referring domains",
                'metrics': {
                    'current_rd': int(row['referring_domains']),
                    'current_backlinks': int(row['backlinks']),
                    'priority_score': float(row['priority_score'])
                },
                'eta_weeks': 8 if row['referring_domains'] < 5 else 12
            })
            
        return recs
        
    def _analyze_tms(self) -> List[Dict[str, Any]]:
        """Analyze Topic Model Scoring."""
        recs = []
        
        try:
            # Get TMS scores
            tms_df = score_links(self.con, use_embeddings=True)
            
            if tms_df.is_empty():
                return []
                
            # Find pages with low average TMS scores
            avg_scores = (
                tms_df
                .group_by('target_url')
                .agg([
                    pl.col('tms_score').mean().alias('avg_tms_score'),
                    pl.col('tms_score').count().alias('total_links')
                ])
                .filter(
                    (pl.col('avg_tms_score') < 0.5) & 
                    (pl.col('total_links') > 10)
                )
                .sort('avg_tms_score')
                .limit(10)
            )
            
            for row in avg_scores.iter_rows(named=True):
                recs.append({
                    'type': 'tms',
                    'severity': 'medium' if row['avg_tms_score'] > 0.3 else 'high',
                    'target_url': row['target_url'],
                    'action': 'improve_anchor_relevance',
                    'reason': f"Low topical relevance score: {row['avg_tms_score']:.2f}",
                    'metrics': {
                        'avg_tms_score': float(row['avg_tms_score']),
                        'total_links': int(row['total_links'])
                    },
                    'eta_weeks': 6
                })
                
        except Exception as e:
            print(f"TMS analysis error: {e}")
            
        return recs
        
    def _analyze_anchor_policy(self) -> List[Dict[str, Any]]:
        """Analyze anchor text distribution policy."""
        recs = []
        
        try:
            # Get anchor policy analysis
            anchor_df = calculate_anchor_policy(self.con, min_links=10)
            
            if anchor_df.is_empty():
                return []
                
            # Process violations
            violations_df = anchor_df.filter(pl.col('violations') != '')
            
            for row in violations_df.iter_rows(named=True):
                # Parse recommendations
                rec_parts = row['recommendations'].split('|') if row['recommendations'] else []
                suggested = row['suggested_anchors'].split('|') if row['suggested_anchors'] else []
                
                recs.append({
                    'type': 'anchor_policy',
                    'severity': 'high' if row['exact_pct'] > 20 else 'medium',
                    'target_url': row['target_url'],
                    'action': 'adjust_anchor_distribution',
                    'reason': row['violations'],
                    'metrics': {
                        'exact_pct': float(row['exact_pct']),
                        'partial_pct': float(row['partial_pct']),
                        'brand_pct': float(row['brand_pct']),
                        'generic_pct': float(row['generic_pct']),
                        'url_pct': float(row['url_pct']),
                        'total_links': int(row['total_links'])
                    },
                    'suggested_anchors': suggested,
                    'recommendations': rec_parts,
                    'eta_weeks': 10
                })
                
        except Exception as e:
            print(f"Anchor policy analysis error: {e}")
            
        return recs
        
    def _analyze_cwv_impact(self) -> List[Dict[str, Any]]:
        """Analyze Core Web Vitals impact (placeholder for now)."""
        recs = []
        
        # Check if we have PageSpeed data
        try:
            ps_count = self.con.execute("SELECT COUNT(*) FROM pagespeed").fetchone()[0]
            gsc_count = self.con.execute("SELECT COUNT(*) FROM gsc_performance").fetchone()[0]
            
            if ps_count == 0 or gsc_count == 0:
                return []
                
            # Simple analysis: pages with poor CWV and declining performance
            query = """
            WITH recent_performance AS (
                SELECT 
                    url,
                    AVG(position) as avg_position,
                    AVG(ctr) as avg_ctr,
                    SUM(clicks) as total_clicks
                FROM gsc_performance
                WHERE day >= CURRENT_DATE - INTERVAL 30 DAY
                GROUP BY url
            ),
            cwv_scores AS (
                SELECT 
                    url,
                    AVG(score) as avg_score,
                    AVG(lcp_ms) as avg_lcp,
                    AVG(cls) as avg_cls
                FROM pagespeed
                WHERE strategy = 'mobile'
                GROUP BY url
            )
            SELECT 
                rp.url,
                rp.avg_position,
                rp.avg_ctr,
                cs.avg_score,
                cs.avg_lcp,
                cs.avg_cls
            FROM recent_performance rp
            INNER JOIN cwv_scores cs ON rp.url = cs.url
            WHERE cs.avg_score < 50
            ORDER BY rp.total_clicks DESC
            LIMIT 10
            """
            
            results = self.con.execute(query).fetchdf()
            
            for _, row in results.iterrows():
                recs.append({
                    'type': 'cwv_impact',
                    'severity': 'high' if row['avg_score'] < 30 else 'medium',
                    'target_url': row['url'],
                    'action': 'improve_page_speed',
                    'reason': f"Poor Core Web Vitals affecting performance (score: {row['avg_score']:.0f})",
                    'metrics': {
                        'avg_position': float(row['avg_position']),
                        'avg_ctr': float(row['avg_ctr']),
                        'pagespeed_score': float(row['avg_score']),
                        'lcp_ms': float(row['avg_lcp']),
                        'cls': float(row['avg_cls'])
                    },
                    'eta_weeks': 4
                })
                
        except Exception as e:
            print(f"CWV analysis error: {e}")
            
        return recs
        
    def _prioritize_recommendations(self, recommendations: List[Dict]) -> List[Dict]:
        """Sort and prioritize recommendations."""
        # Define severity weights
        severity_weight = {'high': 3, 'medium': 2, 'low': 1}
        
        # Define type weights (business priority)
        type_weight = {
            'cwv_impact': 4,  # Fastest to implement
            'coverage': 3,    # High impact
            'anchor_policy': 2,  # Important for safety
            'tms': 1         # Longer-term quality
        }
        
        # Calculate priority score
        for rec in recommendations:
            rec['priority_score'] = (
                severity_weight.get(rec.get('severity', 'low'), 1) * 10 +
                type_weight.get(rec.get('type', ''), 1)
            )
            
        # Sort by priority
        return sorted(recommendations, key=lambda x: x['priority_score'], reverse=True)
        
    def _save_outputs(self, recommendations: List[Dict]):
        """Save recommendations to output files."""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        
        # Save JSON
        json_path = self.output_dir / f'recommendations_{timestamp}.json'
        with open(json_path, 'w') as f:
            json.dump(recommendations, f, indent=2)
            
        # Save latest (for API)
        latest_path = self.output_dir / 'recommendations.json'
        with open(latest_path, 'w') as f:
            json.dump(recommendations, f, indent=2)
            
        # Save CSV summary
        csv_path = self.output_dir / f'recommendations_{timestamp}.csv'
        
        # Convert to flat structure for CSV
        flat_recs = []
        for rec in recommendations:
            flat_rec = {
                'type': rec.get('type'),
                'severity': rec.get('severity'),
                'target_url': rec.get('target_url'),
                'action': rec.get('action'),
                'reason': rec.get('reason'),
                'eta_weeks': rec.get('eta_weeks'),
                'priority_score': rec.get('priority_score')
            }
            # Add key metrics
            metrics = rec.get('metrics', {})
            for k, v in metrics.items():
                flat_rec[f'metric_{k}'] = v
                
            flat_recs.append(flat_rec)
            
        if flat_recs:
            df = pl.DataFrame(flat_recs)
            df.write_csv(csv_path)
            

def run_recommendations(con: duckdb.DuckDBPyConnection) -> List[Dict[str, Any]]:
    """Main entry point for recommendations."""
    engine = RecommendationEngine(con)
    return engine.run()


if __name__ == "__main__":
    # Test execution
    con = duckdb.connect('seo_analyst.db')
    recommendations = run_recommendations(con)
    
    print(f"Generated {len(recommendations)} recommendations")
    
    # Show top 5
    print("\nTop 5 recommendations:")
    for i, rec in enumerate(recommendations[:5]):
        print(f"\n{i+1}. {rec['type']} - {rec['severity']}")
        print(f"   URL: {rec['target_url']}")
        print(f"   Action: {rec['action']}")
        print(f"   Reason: {rec['reason']}")
