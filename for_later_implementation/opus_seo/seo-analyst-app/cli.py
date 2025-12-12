
#!/usr/bin/env python3
"""
SEO Analyst CLI - Management commands
"""
import click
import json
from pathlib import Path
from monitoring.health import health_checker
from monitoring.reports import report_generator
from monitoring.alerts import alert_manager

@click.group()
def cli():
    """SEO Analyst management CLI."""
    pass

@cli.command()
def status():
    """Check system status."""
    health = health_checker.check_all()
    
    click.echo(f"System Status: {health['overall']}")
    click.echo(f"Database: {health['database']['status']}")
    click.echo(f"Memory: {health['memory']['used_percent']:.1f}% used")
    click.echo(f"Disk: {health['disk']['used_percent']:.1f}% used")
    
@cli.command()
@click.option('--format', default='json', help='Output format (json/text)')
def report(format):
    """Generate daily report."""
    report = report_generator.generate_daily_report()
    
    if format == 'json':
        click.echo(json.dumps(report, indent=2))
    else:
        click.echo(f"Daily Report - {report['date']}")
        click.echo("=" * 50)
        for key, value in report['metrics'].items():
            click.echo(f"{key}: {value}")
            
@cli.command()
def alerts():
    """Show active alerts."""
    if alert_manager.alerts:
        for alert in alert_manager.alerts[-10:]:
            click.echo(f"[{alert['severity']}] {alert['message']} - {alert['timestamp']}")
    else:
        click.echo("No active alerts")
        
@cli.command()
@click.argument('file')
@click.argument('customer')
def import_data(file, customer):
    """Import data file."""
    from ingest.adapters.ahrefs_backlinks import AhrefsBacklinksAdapter
    
    adapter = AhrefsBacklinksAdapter()
    stats = adapter.process_file(file, customer)
    click.echo(f"Imported {stats['inserted_rows']} rows")

if __name__ == "__main__":
    cli()
