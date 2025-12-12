# FastAPI application for SEO Analyst App.
# Provides REST API endpoints for data ingestion and analysis.
"""
FastAPI application for SEO Analyst App.
Provides REST API endpoints for data ingestion and analysis.
"""
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse, FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import tempfile
import shutil
import duckdb
from typing import Optional, Dict, Any
from datetime import datetime

# Correct imports for adapters and algorithms
from ingest.adapters.ahrefs_backlinks import AhrefsBacklinksAdapter
from ingest.adapters.semrush_backlinks import SemrushBacklinksAdapter
from ingest.adapters.gsc import GSCAdapter
from ingest.adapters.pagespeed import PageSpeedAdapter
from algos.recommendations import run_recommendations
from algos.anchor_policy import AnchorPolicyAnalyzer
from algos.cwv_impact import CWVImpactAnalyzer

app = FastAPI(
    title="SEO Analyst API",
    description="API for SEO backlink analysis and recommendations",
    version="1.0.0"
)

# Mount static files
static_path = Path(__file__).parent.parent / "static"
app.mount("/static", StaticFiles(directory=str(static_path)), name="static")

# Database path (configurable)
DB_PATH = "seo_analyst.db"

@app.get("/", response_class=HTMLResponse)
async def root():
    """Serve the advanced dashboard as default."""
    dashboard_path = static_path / "dashboard.html"
    if dashboard_path.exists():
        return FileResponse(dashboard_path)
    # Fallback to simple version
    index_path = static_path / "index.html"
    if index_path.exists():
        return FileResponse(index_path)
    return HTMLResponse("<h1>SEO Analyst API</h1><p>GUI not found. Please check static files.</p>")

@app.get("/simple", response_class=HTMLResponse)
async def simple_gui():
    """Serve the simple GUI version."""
    index_path = static_path / "index.html"
    if index_path.exists():
        return FileResponse(index_path)
    raise HTTPException(404, "Simple GUI not found")

@app.post("/upload/ahrefs/backlinks")
async def upload_ahrefs_backlinks(
    file: UploadFile = File(...),
    customer_id: str = Form(default="default")
):
    """Upload Ahrefs backlinks CSV."""
    if not file.filename.endswith('.csv'):
        raise HTTPException(400, "File must be CSV format")

    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix='.csv') as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        adapter = AhrefsBacklinksAdapter(DB_PATH)
        stats = adapter.process_file(tmp_path, customer_id)
        return JSONResponse({
            "status": "success",
            "stats": stats,
            "rows_inserted": stats.get('inserted_rows', 0),
            "message": f"Imported {stats.get('inserted_rows', 0)} backlinks"
        })
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        Path(tmp_path).unlink()

@app.post("/upload/semrush/backlinks")
async def upload_semrush_backlinks(
    file: UploadFile = File(...),
    customer_id: str = Form(default="default")
):
    """Upload Semrush backlinks CSV."""
    if not file.filename.endswith('.csv'):
        raise HTTPException(400, "File must be CSV format")

    with tempfile.NamedTemporaryFile(delete=False, suffix='.csv') as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        adapter = SemrushBacklinksAdapter(DB_PATH)
        stats = adapter.process_file(tmp_path, customer_id)
        return JSONResponse({
            "status": "success",
            "stats": stats,
            "rows_inserted": stats.get('inserted_rows', 0),
            "message": f"Imported {stats.get('inserted_rows', 0)} backlinks"
        })
    except Exception as e:
        raise HTTPException(400, str(e))
    finally:
        Path(tmp_path).unlink()

@app.post("/ingest/gsc")
async def ingest_gsc(
    site: str,
    date_from: str,
    date_to: str,
    token: Optional[str] = None
):
    """Ingest Google Search Console data via API."""
    try:
        adapter = GSCAdapter(DB_PATH, token)
        stats = adapter.fetch_data(site, date_from, date_to)
        return JSONResponse({
            "status": "success",
            "stats": stats,
            "message": "GSC data fetched successfully"
        })
    except Exception as e:
        raise HTTPException(400, str(e))

@app.post("/ingest/psi")
async def ingest_psi(
    urls: list[str],
    strategy: str = "mobile"
):
    """Ingest PageSpeed Insights data via API."""
    try:
        adapter = PageSpeedAdapter(DB_PATH)
        stats = adapter.fetch_batch(urls, strategy)
        return JSONResponse({
            "status": "success",
            "stats": stats,
            "message": "PageSpeed data fetched successfully"
        })
    except Exception as e:
        raise HTTPException(400, str(e))

@app.post("/algos/recommendations/run")
async def run_recommendations_endpoint():
    """Generate SEO recommendations."""
    try:
        con = duckdb.connect(DB_PATH)
        recommendations = run_recommendations(con)
        con.close()

        return JSONResponse({
            "status": "success",
            "recommendations": recommendations,
            "count": len(recommendations),
            "generated_at": datetime.now().isoformat()
        })
    except Exception as e:
        raise HTTPException(500, f"Failed to generate recommendations: {str(e)}")

@app.get("/report/priority-coverage")
async def get_priority_coverage_report():
    """Get priority pages coverage report."""
    try:
        con = duckdb.connect(DB_PATH)

        # Check if tables exist
        tables = con.execute("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_name IN ('priority_pages', 'backlinks')
        """).fetchall()

        if len(tables) < 2:
            return JSONResponse({
                "status": "error",
                "message": "Required tables not found. Please ensure data is imported."
            })

        # Generate report
        report = con.execute("""
            SELECT
                COUNT(DISTINCT pp.url) as total_priority_pages,
                COUNT(DISTINCT CASE WHEN b.dst_url IS NOT NULL THEN pp.url END) as pages_with_backlinks,
                ROUND(100.0 * COUNT(DISTINCT CASE WHEN b.dst_url IS NOT NULL THEN pp.url END) /
                      COUNT(DISTINCT pp.url), 2) as coverage_percentage,
                AVG(CASE WHEN b.dst_url IS NOT NULL THEN rd_count ELSE 0 END) as avg_referring_domains
            FROM priority_pages pp
            LEFT JOIN (
                SELECT dst_url, COUNT(DISTINCT src_domain) as rd_count
                FROM backlinks
                GROUP BY dst_url
            ) b ON pp.url = b.dst_url
        """).fetchone()

        con.close()

        return JSONResponse({
            "total_priority_pages": report[0] or 0,
            "pages_with_backlinks": report[1] or 0,
            "coverage_percentage": float(report[2] or 0),
            "avg_referring_domains": float(report[3] or 0),
            "generated_at": datetime.now().isoformat()
        })

    except Exception as e:
        raise HTTPException(500, f"Failed to generate report: {str(e)}")

@app.post("/algos/anchor-policy/run")
async def run_anchor_policy_endpoint():
    """Analyze anchor text distribution."""
    try:
        con = duckdb.connect(DB_PATH)
        analyzer = AnchorPolicyAnalyzer(con)
        results = analyzer.analyze()
        con.close()

        # Convert results to dict format
        results_dict = []
        for r in results:
            results_dict.append({
                "target_url": r.target_url,
                "anchor_distribution": r.anchor_distribution,
                "violations": r.violations,
                "recommendations": r.recommendations,
                "suggested_anchors": r.suggested_anchors,
                "total_links": r.total_links
            })

        return JSONResponse({
            "status": "success",
            "results": results_dict,
            "count": len(results_dict),
            "generated_at": datetime.now().isoformat()
        })
    except Exception as e:
        raise HTTPException(500, f"Failed to run anchor policy analysis: {str(e)}")

@app.post("/algos/cwv-impact/run")
async def run_cwv_impact_endpoint():
    """Analyze Core Web Vitals impact on search performance."""
    try:
        con = duckdb.connect(DB_PATH)
        analyzer = CWVImpactAnalyzer(con)
        results = analyzer.analyze()
        con.close()

        # Convert Polars DataFrame to dict
        results_dict = results.to_dicts() if hasattr(results, 'to_dicts') else []

        return JSONResponse({
            "status": "success",
            "results": results_dict,
            "count": len(results_dict),
            "generated_at": datetime.now().isoformat()
        })
    except Exception as e:
        raise HTTPException(500, f"Failed to run CWV impact analysis: {str(e)}")

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    try:
        # Check database connectivity
        con = duckdb.connect(DB_PATH)
        tables = con.execute("SELECT table_name FROM information_schema.tables").fetchall()
        con.close()

        return {
            "status": "healthy",
            "service": "seo-analyst-api",
            "database": "ok",
            "timestamp": datetime.now().isoformat(),
            "checks": {
                "database": "ok",
                "tables_count": len(tables)
            }
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "service": "seo-analyst-api",
            "database": "error",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }

@app.get("/stats/overview")
async def get_overview_stats():
    """Get comprehensive overview statistics."""
    try:
        con = duckdb.connect(DB_PATH)

        stats = con.execute("""
            SELECT 
                COUNT(*) as total_backlinks,
                COUNT(DISTINCT src_domain) as referring_domains,
                SUM(CASE WHEN rel = 'dofollow' THEN 1 ELSE 0 END) as dofollow_links,
                COUNT(DISTINCT dst_url) as target_urls
            FROM backlinks
        """).fetchone()

        con.close()

        return {
            "total_backlinks": int(stats[0] or 0),
            "referring_domains": int(stats[1] or 0),
            "dofollow_links": int(stats[2] or 0),
            "target_urls": int(stats[3] or 0),
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to get stats: {str(e)}")

@app.get("/backlinks/list")
async def list_backlinks(
    limit: int = 100,
    offset: int = 0,
    rel: Optional[str] = None,
    domain: Optional[str] = None,
    search: Optional[str] = None
):
    """List backlinks with filtering and pagination."""
    try:
        con = duckdb.connect(DB_PATH)

        query = "SELECT src_url, dst_url, anchor_text, rel, src_domain, first_seen FROM backlinks WHERE 1=1"
        params = []

        if rel:
            query += " AND rel = ?"
            params.append(rel)

        if domain:
            query += " AND src_domain = ?"
            params.append(domain)

        if search:
            query += " AND (src_url LIKE ? OR dst_url LIKE ? OR anchor_text LIKE ?)"
            search_term = f"%{search}%"
            params.extend([search_term, search_term, search_term])

        query += f" ORDER BY first_seen DESC LIMIT {limit} OFFSET {offset}"

        results = con.execute(query, params).fetchall()
        con.close()

        backlinks = []
        for row in results:
            backlinks.append({
                "src_url": row[0],
                "dst_url": row[1],
                "anchor_text": row[2],
                "rel": row[3],
                "src_domain": row[4],
                "first_seen": str(row[5]) if row[5] else None
            })

        return {
            "backlinks": backlinks,
            "count": len(backlinks),
            "limit": limit,
            "offset": offset
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to list backlinks: {str(e)}")

@app.get("/backlinks/domains")
async def list_domains():
    """Get list of all referring domains."""
    try:
        con = duckdb.connect(DB_PATH)
        domains = con.execute("SELECT DISTINCT src_domain FROM backlinks ORDER BY src_domain").fetchall()
        con.close()

        return {
            "domains": [d[0] for d in domains if d[0]],
            "count": len(domains)
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to list domains: {str(e)}")

@app.get("/velocity/data")
async def get_velocity_data(period: str = "weekly", days: int = 90):
    """Get link velocity data over time."""
    try:
        con = duckdb.connect(DB_PATH)

        if period == "daily":
            group_by = "DATE(first_seen)"
        elif period == "weekly":
            group_by = "DATE_TRUNC('week', first_seen)"
        else:  # monthly
            group_by = "DATE_TRUNC('month', first_seen)"

        query = f"""
            SELECT 
                {group_by} as period,
                COUNT(*) as link_count
            FROM backlinks
            WHERE first_seen >= CURRENT_DATE - INTERVAL '{days} days'
            GROUP BY period
            ORDER BY period
        """

        results = con.execute(query).fetchall()
        con.close()

        data = []
        for row in results:
            data.append({
                "period": str(row[0]) if row[0] else None,
                "count": int(row[1] or 0)
            })

        return {
            "period": period,
            "data": data,
            "total_points": len(data)
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to get velocity data: {str(e)}")

@app.get("/export/backlinks")
async def export_backlinks_csv(
    rel: Optional[str] = None,
    domain: Optional[str] = None
):
    """Export backlinks to CSV."""
    try:
        con = duckdb.connect(DB_PATH)

        query = "SELECT * FROM backlinks WHERE 1=1"
        params = []

        if rel:
            query += " AND rel = ?"
            params.append(rel)

        if domain:
            query += " AND src_domain = ?"
            params.append(domain)

        # Export to CSV
        import csv
        from io import StringIO

        results = con.execute(query, params).fetchall()
        columns = [desc[0] for desc in con.execute(query, params).description]
        con.close()

        output = StringIO()
        writer = csv.writer(output)
        writer.writerow(columns)
        writer.writerows(results)

        from fastapi.responses import StreamingResponse
        output.seek(0)

        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=backlinks_export_{datetime.now().strftime('%Y%m%d')}.csv"}
        )
    except Exception as e:
        raise HTTPException(500, f"Failed to export: {str(e)}")

@app.get("/export/recommendations")
async def export_recommendations_json():
    """Export recommendations as JSON file."""
    try:
        con = duckdb.connect(DB_PATH)
        recommendations = run_recommendations(con)
        con.close()

        return JSONResponse(
            content=recommendations,
            headers={"Content-Disposition": f"attachment; filename=recommendations_{datetime.now().strftime('%Y%m%d')}.json"}
        )
    except Exception as e:
        raise HTTPException(500, f"Failed to export recommendations: {str(e)}")

@app.post("/bulk/delete")
async def bulk_delete_backlinks(url_list: list[str]):
    """Bulk delete backlinks by source URLs."""
    try:
        con = duckdb.connect(DB_PATH)

        placeholders = ','.join(['?' for _ in url_list])
        query = f"DELETE FROM backlinks WHERE src_url IN ({placeholders})"
        con.execute(query, url_list)

        deleted = con.execute("SELECT changes()").fetchone()[0]
        con.close()

        return {
            "status": "success",
            "deleted_count": deleted,
            "message": f"Deleted {deleted} backlinks"
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to bulk delete: {str(e)}")

@app.get("/dashboard")
async def serve_dashboard():
    """Serve the advanced dashboard."""
    dashboard_path = Path(__file__).parent.parent / "static" / "dashboard.html"
    if dashboard_path.exists():
        return FileResponse(dashboard_path)
    raise HTTPException(404, "Dashboard not found")

@app.get("/pro")
async def serve_pro_dashboard():
    """Serve the PRO dashboard with enhanced features."""
    dashboard_path = Path(__file__).parent.parent / "static" / "dashboard_pro.html"
    if dashboard_path.exists():
        return FileResponse(dashboard_path)
    # Fallback to regular dashboard
    dashboard_path = Path(__file__).parent.parent / "static" / "dashboard.html"
    if dashboard_path.exists():
        return FileResponse(dashboard_path)
    raise HTTPException(404, "Pro Dashboard not found")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
