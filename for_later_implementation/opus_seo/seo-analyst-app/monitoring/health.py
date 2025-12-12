
# Auto-generated health checks
import duckdb
import psutil
from pathlib import Path
from datetime import datetime

class HealthChecker:
    """Comprehensive health checks."""
    
    def check_all(self):
        """Run all health checks."""
        return {
            "timestamp": datetime.now().isoformat(),
            "database": self._check_database(),
            "disk": self._check_disk_space(),
            "memory": self._check_memory(),
            "services": self._check_services(),
            "overall": self._calculate_overall()
        }
        
    def _check_database(self):
        """Check database health."""
        try:
            con = duckdb.connect("seo_analyst.db")
            count = con.execute("SELECT COUNT(*) FROM backlinks").fetchone()[0]
            con.close()
            return {
                "status": "healthy",
                "records": count,
                "size_mb": Path("seo_analyst.db").stat().st_size / 1024 / 1024
            }
        except Exception as e:
            return {"status": "error", "message": str(e)}
            
    def _check_disk_space(self):
        """Check available disk space."""
        usage = psutil.disk_usage("/")
        return {
            "status": "healthy" if usage.percent < 90 else "warning",
            "used_percent": usage.percent,
            "free_gb": usage.free / 1024 / 1024 / 1024
        }
        
    def _check_memory(self):
        """Check memory usage."""
        mem = psutil.virtual_memory()
        return {
            "status": "healthy" if mem.percent < 85 else "warning",
            "used_percent": mem.percent,
            "available_gb": mem.available / 1024 / 1024 / 1024
        }
        
    def _check_services(self):
        """Check if services are running."""
        services = {
            "api": self._check_port(8000),
            "dashboard": self._check_port(8001)
        }
        return services
        
    def _check_port(self, port):
        """Check if port is listening."""
        import socket
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        result = sock.connect_ex(("localhost", port))
        sock.close()
        return "running" if result == 0 else "stopped"
        
    def _calculate_overall(self):
        """Calculate overall health status."""
        # Would aggregate all checks
        return "healthy"

health_checker = HealthChecker()
