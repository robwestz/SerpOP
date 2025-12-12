
# Auto-generated monitoring system
import time
import psutil
import json
from datetime import datetime
from pathlib import Path

class SystemMonitor:
    """Monitor system performance and health."""
    
    def __init__(self):
        self.metrics = []
        self.log_dir = Path("logs/metrics")
        self.log_dir.mkdir(parents=True, exist_ok=True)
        
    def record_operation(self, operation: str, duration: float, success: bool, details: Dict = None):
        """Record operation metrics."""
        metric = {
            "timestamp": datetime.now().isoformat(),
            "operation": operation,
            "duration_ms": duration * 1000,
            "success": success,
            "cpu_percent": psutil.cpu_percent(),
            "memory_mb": psutil.Process().memory_info().rss / 1024 / 1024,
            "details": details or {}
        }
        self.metrics.append(metric)
        
        # Rotate log if too large
        if len(self.metrics) > 1000:
            self.save_metrics()
            self.metrics = []
            
    def save_metrics(self):
        """Save metrics to file."""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        log_file = self.log_dir / f"metrics_{timestamp}.json"
        log_file.write_text(json.dumps(self.metrics, indent=2))
        
    def get_health_status(self):
        """Get system health status."""
        recent_metrics = self.metrics[-100:] if len(self.metrics) > 100 else self.metrics
        
        if not recent_metrics:
            return {"status": "healthy", "details": "No operations recorded"}
            
        success_rate = sum(1 for m in recent_metrics if m["success"]) / len(recent_metrics)
        avg_duration = sum(m["duration_ms"] for m in recent_metrics) / len(recent_metrics)
        
        status = "healthy"
        if success_rate < 0.95:
            status = "degraded"
        elif avg_duration > 1000:
            status = "slow"
            
        return {
            "status": status,
            "success_rate": success_rate,
            "avg_duration_ms": avg_duration,
            "total_operations": len(self.metrics)
        }

monitor = SystemMonitor()
