#!/usr/bin/env python3
"""MCP Server for SEO Analyst - exposes tools to Copilot Chat in IDEs."""
import sys
import json
import duckdb
from pathlib import Path

def list_tools():
    """Return available tools for MCP protocol."""
    return {
        "tools": [
            {
                "name": "query_backlinks",
                "description": "Query backlinks from the database",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "url": {"type": "string", "description": "Target URL to query"},
                        "limit": {"type": "integer", "default": 10}
                    }
                }
            },
            {
                "name": "analyze_anchor_policy",
                "description": "Analyze anchor text distribution for a URL",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "url": {"type": "string", "description": "Target URL"}
                    },
                    "required": ["url"]
                }
            },
            {
                "name": "get_recommendations",
                "description": "Get SEO recommendations",
                "inputSchema": {
                    "type": "object",
                    "properties": {
                        "type": {"type": "string", "enum": ["all", "coverage", "anchor_policy", "cwv"]}
                    }
                }
            }
        ]
    }

def query_backlinks(url, limit=10):
    """Query backlinks for a URL."""
    db_path = Path(__file__).parent / "seo_analyst.db"
    if not db_path.exists():
        return {"error": "Database not found"}
    
    con = duckdb.connect(str(db_path))
    result = con.execute(
        "SELECT src_url, anchor_text, rel FROM backlinks WHERE dst_url = ? LIMIT ?",
        [url, limit]
    ).fetchall()
    con.close()
    
    return {
        "count": len(result),
        "backlinks": [{"src": r[0], "anchor": r[1], "rel": r[2]} for r in result]
    }

def analyze_anchor_policy(url):
    """Analyze anchor text distribution."""
    from algos.anchor_policy import AnchorPolicyAnalyzer
    db_path = Path(__file__).parent / "seo_analyst.db"
    con = duckdb.connect(str(db_path))
    
    analyzer = AnchorPolicyAnalyzer(con)
    results = analyzer.analyze(min_links=5)
    con.close()
    
    for r in results:
        if r.target_url == url:
            return {
                "url": r.target_url,
                "total_links": r.total_links,
                "distribution": r.anchor_distribution,
                "violations": r.violations,
                "recommendations": r.recommendations
            }
    
    return {"error": "URL not found in database"}

def get_recommendations(type="all"):
    """Get SEO recommendations."""
    rec_file = Path(__file__).parent / "outputs" / "recommendations.json"
    if not rec_file.exists():
        return {"error": "No recommendations found. Run analysis first."}
    
    with open(rec_file) as f:
        recs = json.load(f)
    
    if type != "all":
        recs = [r for r in recs if r.get("type") == type]
    
    return {"count": len(recs), "recommendations": recs[:10]}

def handle_request(request):
    """Handle MCP tool call request."""
    tool = request.get("name")
    params = request.get("arguments", {})
    
    if tool == "query_backlinks":
        return query_backlinks(**params)
    elif tool == "analyze_anchor_policy":
        return analyze_anchor_policy(**params)
    elif tool == "get_recommendations":
        return get_recommendations(**params)
    else:
        return {"error": f"Unknown tool: {tool}"}

def main():
    """MCP stdio protocol handler."""
    # Read from stdin, write to stdout (MCP stdio protocol)
    for line in sys.stdin:
        try:
            request = json.loads(line)
            method = request.get("method")
            
            if method == "tools/list":
                response = list_tools()
            elif method == "tools/call":
                response = handle_request(request.get("params", {}))
            else:
                response = {"error": f"Unknown method: {method}"}
            
            print(json.dumps(response))
            sys.stdout.flush()
        except Exception as e:
            print(json.dumps({"error": str(e)}))
            sys.stdout.flush()

if __name__ == "__main__":
    main()

