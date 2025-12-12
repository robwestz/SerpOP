3. Högerklicka > Debug 'pytest in test_anchor_policy'
4. Stega igenom kod med F7/F8

### 4. Via Database Tool
1. View > Tool Windows > Database
2. Klicka "+" > DuckDB
3. Peka på `seo_analyst.db`
4. Kör SQL-queries direkt

### 5. Via API (Swagger UI)
```bash
# I IntelliJ Terminal:
python app/api.py

# Öppna i browser:
http://localhost:8000/docs
```

## 📁 Filöversikt

```
opus_seo/
├── backups/                    # Alla backups här
├── seo-analyst-app/           # Huvudprojekt (öppna i IntelliJ)
│   ├── mcp_server.py          # MCP server för Copilot
│   ├── setup_system.py        # Orchestrator
│   ├── tests/                 # Kör via GUI
│   ├── algos/                 # Analysalgoritmer
│   └── seo_analyst.db         # DuckDB med testdata
├── GUI_TESTING_GUIDE.md       # Detaljerad guide
├── gui_test_setup.bat         # Snabbstart script
└── generate_sample_data.py    # Skapa mer testdata

```

## 🧪 Testscenarier att prova

### Scenario 1: Anchor Policy Analysis
```python
# I Python Console:
from algos.anchor_policy import calculate_anchor_policy
import duckdb
con = duckdb.connect("seo_analyst.db")
df = calculate_anchor_policy(con)
print(df)
```

### Scenario 2: Import CSV
```python
# Skapa en test CSV först, sen:
from ingest.adapters.ahrefs_backlinks import AhrefsBacklinksAdapter
adapter = AhrefsBacklinksAdapter("seo_analyst.db")
stats = adapter.process_file("test.csv", "demo")
print(stats)
```

### Scenario 3: Generera Rekommendationer
```python
from algos.recommendations import run_recommendations
import duckdb
con = duckdb.connect("seo_analyst.db")
recs = run_recommendations(con)
print(f"Generated {len(recs)} recommendations")
```

## 🔧 Felsökning

### MCP fungerar inte i Copilot
1. Kontrollera att `mcp.json` har korrekt sökväg
2. Starta om IntelliJ helt
3. Kolla Copilot-loggen: Help > Show Log in Explorer

### Tester hittas inte
1. Högerklicka på `seo-analyst-app` > Mark Directory as > Sources Root
2. File > Invalidate Caches > Invalidate and Restart

### Import errors
1. Kontrollera Python interpreter: File > Project Structure
2. Ska peka på: `.venv\Scripts\python.exe`

## 📚 Dokumentation

- **Full guide:** GUI_TESTING_GUIDE.md
- **Schema:** seo-analyst-app/kb/SCHEMA.md
- **API docs:** Start API och gå till /docs

## ✨ Nästa Steg

1. ✅ Öppna projektet i IntelliJ
2. ✅ Testa @seo-analyst i Copilot Chat
3. 🔄 Importera din egen CSV-data
4. 🔄 Kör fullständig analys
5. 🔄 Generera kundrapporter

**Projektet är redo för GUI-testning!**
# SEO Analyst - Snabbstart för GUI Testing

## ✅ Vad som är klart

### Backup
- **Komplett backup:** `backups/complete_backup_TIMESTAMP.zip`
- **DB backup:** `backups/seo_analyst.backup_TIMESTAMP.db`

### System
- ✅ 17/17 tester passerar
- ✅ All miljökonfiguration klar
- ✅ MCP-server konfigurerad för Copilot Chat
- ✅ Sample testdata genererad
- ✅ Alla scripts är ASCII-safe (inga Unicode-fel)

## 🚀 Starta GUI-testning NU

### Snabbaste vägen (3 steg):

1. **Öppna IntelliJ:**
   ```
   Öppna mappen: C:\Users\robin\Downloads\opus_seo\seo-analyst-app
   ```

2. **Starta om IntelliJ** (för att MCP-konfigurationen ska laddas)

3. **Testa i Copilot Chat:**
   ```
   Öppna Copilot Chat (Ctrl+Shift+A > "Copilot Chat")
   Skriv: @seo-analyst get_recommendations
   ```

### Eller kör setup-script:
```cmd
cd C:\Users\robin\Downloads\opus_seo
gui_test_setup.bat
```

## 📊 Vad du kan testa i GUI

### 1. Via Copilot Chat (MCP aktiverat)
Din `mcp.json` är redan konfigurerad! Prova:

```
@seo-analyst query_backlinks för https://example.com/seo-guide

@seo-analyst analyze_anchor_policy för https://example.com/marketing-tips

@seo-analyst get_recommendations type=anchor_policy
```

### 2. Via Python Console (IntelliJ)
Tools > Python Console:
```python
import duckdb
con = duckdb.connect("seo_analyst.db")
print(con.execute("SELECT COUNT(*) FROM backlinks").fetchone())

from algos.anchor_policy import AnchorPolicyAnalyzer
analyzer = AnchorPolicyAnalyzer(con)
results = analyzer.analyze(min_links=5)
print(results[0].anchor_distribution)
```

### 3. Via Debugger
1. Öppna `tests/test_anchor_policy.py`
2. Sätt breakpoint på rad där `analyzer.analyze()` körs

