
# Auto-generated reporting system
import json
from datetime import datetime, timedelta
from pathlib import Path
import duckdb

class ReportGenerator:
    """Generate automated reports."""
    
    def __init__(self):
        self.report_dir = Path("outputs/reports")
        self.report_dir.mkdir(parents=True, exist_ok=True)
        
    def generate_daily_report(self):
        """Generate daily performance report."""
        report = {
            "date": datetime.now().strftime("%Y-%m-%d"),
            "type": "daily",
            "metrics": self._get_daily_metrics(),
            "top_issues": self._get_top_issues(),
            "recommendations": self._get_recommendations()
        }
        
        filename = f"daily_report_{report['date']}.json"
        (self.report_dir / filename).write_text(
            json.dumps(report, indent=2)
        )
        
        return report
        
    def _get_daily_metrics(self):
        """Get metrics for the day."""
        con = duckdb.connect("seo_analyst.db")
        
        metrics = {}
        
        # Backlinks added today
        metrics["new_backlinks"] = con.execute("""
            SELECT COUNT(*) FROM backlinks 
            WHERE DATE(created_at) = CURRENT_DATE
        """).fetchone()[0]
        
        # Total coverage
        metrics["total_coverage"] = con.execute("""
            SELECT COUNT(DISTINCT dst_url) FROM backlinks
        """).fetchone()[0]
        
        con.close()
        return metrics
        
    def _get_top_issues(self):
        """Get top issues from recommendations."""
        issues = []
        
        rec_file = Path("outputs/recommendations.json")
        if rec_file.exists():
            recs = json.loads(rec_file.read_text())
            # Get top 5 high severity issues
            high_severity = [r for r in recs if r.get("severity") == "high"]
            issues = high_severity[:5]
            
        return issues
        
    def _get_recommendations(self):
        """Get report recommendations."""
        return [
            "Focus on high-priority pages with low coverage",
            "Review and fix anchor text distribution violations",
            "Monitor Core Web Vitals impact on rankings"
        ]

report_generator = ReportGenerator()
