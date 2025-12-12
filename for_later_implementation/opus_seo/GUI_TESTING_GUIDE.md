**Problem: Import errors**
- Solution: Högerklicka på `seo-analyst-app` > Mark Directory as > Sources Root

**Problem: Tester körs inte**
- Solution: Installera pytest plugin: File > Settings > Plugins > sök "Python"

**Problem: MCP fungerar inte**
- Restart IntelliJ efter att ha uppdaterat `mcp.json`
- Kontrollera Copilot-loggen: Help > Show Log in Explorer

## Verifiera Installation
Kör detta i Python Console (Tools > Python Console):
```python
import sys
print(f"Python: {sys.executable}")

import duckdb
print(f"DuckDB: {duckdb.__version__}")

import polars as pl
print(f"Polars: {pl.__version__}")

from pathlib import Path
db = Path("seo_analyst.db")
print(f"DB exists: {db.exists()}")
```

## Nästa Steg
1. ✅ Projektet är öppet i IntelliJ
2. ✅ Tester passerar (17/17)
3. ✅ MCP-server konfigurerad
4. 🔄 Testa live interaktion via Copilot Chat
5. 🔄 Importera riktig CSV-data
6. 🔄 Kör analyser och generera rekommendationer
# SEO Analyst - GUI Testing Guide

## Quick Start i IntelliJ/JetBrains

### 1. Öppna Projektet
1. Starta IntelliJ IDEA
2. Öppna mappen: `C:\Users\robin\Downloads\opus_seo\seo-analyst-app`
3. Vänta tills IntelliJ indexerar projektet

### 2. Konfigurera Python Interpreter
1. File > Project Structure > Project
2. Välj Python SDK: Använd `.venv` i projektroten
   - Path: `C:\Users\robin\Downloads\opus_seo\.venv\Scripts\python.exe`

### 3. Testa via Copilot Chat (MCP aktiverat)
MCP-servern är nu konfigurerad! Du kan chatta med ditt SEO-system:

**Exempel-prompter i Copilot Chat:**
```
@seo-analyst query_backlinks för https://example.com
@seo-analyst analyze_anchor_policy för min URL
@seo-analyst get_recommendations type=anchor_policy
```

### 4. Kör Tester via GUI
1. Högerklicka på `tests/` mappen
2. Välj "Run 'pytest in tests'"
3. Granska testresultat i test-panelen

### 5. Starta API-servern
1. Öppna `app/api.py`
2. Högerklicka i editorn
3. Välj "Run 'api'" eller "Debug 'api'"
4. Besök: http://localhost:8000/docs

### 6. Kör Individuella Scripts
**Migrera databas:**
- Öppna `migrate_db.py` i repo-roten
- Högerklicka > Run
- Kontrollera att backup skapades i `backups/`

**Kör orchestrator:**
- Öppna `seo-analyst-app/setup_system.py`
- Högerklicka > Run
- Lägg till args: `--yes --dry-run` i Run Configuration

**Importera data:**
- Öppna `ingest/adapters/ahrefs_backlinks.py`
- Kör med args: `--file path/to/csv --customer test`

## Terminal i IntelliJ
Öppna Terminal-panelen (Alt+F12) och kör:

```bash
# Aktivera virtualenv
..\.venv\Scripts\activate

# Kör tester
python -m pytest -v

# Starta API
python app/api.py

# Kör migration
python ..\migrate_db.py

# Kör setup
python setup_system.py --yes --dry-run
```

## Debugging i GUI
1. Sätt breakpoints genom att klicka i marginallinjen
2. Högerklicka på en testfil > "Debug 'pytest in...'"
3. Använd Debug-panelen för att stega igenom kod
4. Inspektera variabler i Variables-vyn

## Användbara IntelliJ Shortcuts
- **Ctrl+Shift+F10** - Kör aktuell fil/test
- **Shift+F10** - Kör senaste konfigurationen
- **Alt+Shift+F10** - Välj och kör
- **Ctrl+Shift+F9** - Debug aktuell fil
- **Ctrl+F8** - Toggle breakpoint
- **F7/F8** - Step into/over när du debuggar

## Database Browser
IntelliJ har inbyggd DB-support:
1. View > Tool Windows > Database
2. Klicka "+" > Data Source > DuckDB
3. Peka på: `seo-analyst-app/seo_analyst.db`
4. Kör queries direkt i editorn

## Troubleshooting GUI
**Problem: Python interpreter hittas inte**
- Solution: File > Project Structure > välj `.venv\Scripts\python.exe`


