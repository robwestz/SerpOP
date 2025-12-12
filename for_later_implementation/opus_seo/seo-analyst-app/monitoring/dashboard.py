
# Auto-generated monitoring dashboard
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pathlib import Path
import json

dashboard_app = FastAPI()

@dashboard_app.get("/", response_class=HTMLResponse)
async def dashboard():
    """Serve monitoring dashboard."""
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>SEO Analyst Monitor</title>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .metric { 
                display: inline-block; 
                margin: 10px; 
                padding: 20px; 
                background: #f0f0f0; 
                border-radius: 5px; 
            }
            .metric h3 { margin: 0 0 10px 0; }
            .metric .value { font-size: 2em; font-weight: bold; }
            #charts { margin-top: 20px; }
            canvas { max-width: 500px; margin: 20px; }
        </style>
    </head>
    <body>
        <h1>SEO Analyst System Monitor</h1>
        
        <div id="metrics">
            <div class="metric">
                <h3>System Status</h3>
                <div class="value" id="status">Loading...</div>
            </div>
            <div class="metric">
                <h3>Active Requests</h3>
                <div class="value" id="requests">0</div>
            </div>
            <div class="metric">
                <h3>Success Rate</h3>
                <div class="value" id="success">100%</div>
            </div>
            <div class="metric">
                <h3>Avg Response Time</h3>
                <div class="value" id="response">0ms</div>
            </div>
        </div>
        
        <div id="charts">
            <canvas id="performanceChart"></canvas>
            <canvas id="errorChart"></canvas>
        </div>
        
        <script>
            // Auto-refresh metrics
            async function updateMetrics() {
                const response = await fetch('/api/metrics');
                const data = await response.json();
                
                document.getElementById('status').textContent = data.status;
                document.getElementById('requests').textContent = data.active_requests;
                document.getElementById('success').textContent = data.success_rate + '%';
                document.getElementById('response').textContent = data.avg_response_ms + 'ms';
                
                updateCharts(data);
            }
            
            // Update charts
            function updateCharts(data) {
                // Performance chart
                const perfCtx = document.getElementById('performanceChart').getContext('2d');
                new Chart(perfCtx, {
                    type: 'line',
                    data: {
                        labels: data.timestamps,
                        datasets: [{
                            label: 'Response Time (ms)',
                            data: data.response_times,
                            borderColor: 'rgb(75, 192, 192)',
                            tension: 0.1
                        }]
                    }
                });
                
                // Error chart
                const errorCtx = document.getElementById('errorChart').getContext('2d');
                new Chart(errorCtx, {
                    type: 'bar',
                    data: {
                        labels: data.error_types,
                        datasets: [{
                            label: 'Errors by Type',
                            data: data.error_counts,
                            backgroundColor: 'rgba(255, 99, 132, 0.5)'
                        }]
                    }
                });
            }
            
            // Refresh every 5 seconds
            setInterval(updateMetrics, 5000);
            updateMetrics();
        </script>
    </body>
    </html>
    """

@dashboard_app.get("/api/metrics")
async def get_metrics():
    """Get current metrics."""
    # Read from monitoring system
    from utils.monitoring import monitor
    
    health = monitor.get_health_status()
    
    return {
        "status": health["status"],
        "active_requests": 0,  # Would track active requests
        "success_rate": round(health.get("success_rate", 1) * 100, 1),
        "avg_response_ms": round(health.get("avg_duration_ms", 0), 1),
        "timestamps": [],  # Would include time series data
        "response_times": [],
        "error_types": ["404", "500", "Timeout"],
        "error_counts": [5, 2, 1]  # Example data
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(dashboard_app, host="0.0.0.0", port=8001)
