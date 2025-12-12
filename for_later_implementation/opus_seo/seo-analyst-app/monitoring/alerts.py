
# Auto-generated alerting system
import json
from datetime import datetime
from pathlib import Path
from typing import Dict, List

class AlertManager:
    """Manage system alerts."""
    
    def __init__(self):
        self.alerts = []
        self.alert_file = Path("logs/alerts.json")
        self.rules = self._define_rules()
        
    def _define_rules(self):
        """Define alert rules."""
        return [
            {
                "name": "high_error_rate",
                "condition": lambda m: m.get("success_rate", 1) < 0.95,
                "severity": "warning",
                "message": "Error rate above 5%"
            },
            {
                "name": "slow_response",
                "condition": lambda m: m.get("avg_response_ms", 0) > 1000,
                "severity": "warning", 
                "message": "Average response time above 1 second"
            },
            {
                "name": "database_error",
                "condition": lambda m: m.get("database", {}).get("status") == "error",
                "severity": "critical",
                "message": "Database connection failed"
            }
        ]
        
    def check_alerts(self, metrics: Dict):
        """Check if any alerts should fire."""
        for rule in self.rules:
            if rule["condition"](metrics):
                self._create_alert(rule)
                
    def _create_alert(self, rule: Dict):
        """Create a new alert."""
        alert = {
            "timestamp": datetime.now().isoformat(),
            "name": rule["name"],
            "severity": rule["severity"],
            "message": rule["message"],
            "status": "active"
        }
        self.alerts.append(alert)
        self._save_alerts()
        
        # Would send notifications here
        print(f"ALERT: {rule['severity'].upper()} - {rule['message']}")
        
    def _save_alerts(self):
        """Save alerts to file."""
        self.alert_file.parent.mkdir(exist_ok=True)
        self.alert_file.write_text(
            json.dumps(self.alerts, indent=2)
        )

alert_manager = AlertManager()
