# SEO Analyst App

🚀 **Professional SEO Backlink Analysis Platform**

## ⚡ Quick Start

### Easiest Way (Windows):
```cmd
start_advanced_gui.bat
```
Then open: http://127.0.0.1:8001/

### Manual Start:
```cmd
# 1. Activate venv
.venv\Scripts\activate

# 2. Install packages
pip install -r requirements.txt

# 3. Start server
python -m uvicorn app.api:app --reload --host 127.0.0.1 --port 8001
```

## 🎨 GUI Options

### Advanced Dashboard (NEW! ⭐)
**URL:** http://127.0.0.1:8001/  
**Features:**
- 9 dedicated pages (Overview, Backlinks, Anchors, Velocity, etc.)
- Interactive charts (Chart.js)
- Advanced filtering & search
- Real-time updates
- Export to CSV/JSON
- Professional dark theme

### Simple GUI
**URL:** http://127.0.0.1:8001/simple  
**Features:**
- Quick upload
- Basic analysis
- Simple interface

### API Documentation
**URL:** http://127.0.0.1:8001/docs  
Swagger UI with all endpoints

## 📚 Documentation

- **[QUICK_START.md](../QUICK_START.md)** - 30 seconds to awesome
- **[MORNING_REPORT.md](../MORNING_REPORT.md)** - What's new
- **[ADVANCED_GUI_FEATURES.md](../ADVANCED_GUI_FEATURES.md)** - Complete feature list
- **[GUI_COMPARISON.md](../GUI_COMPARISON.md)** - Simple vs Advanced

## 🛠️ Setup System

Run the orchestrator for full setup:

```cmd
python setup_system.py --yes
```

This will:
- Verify environment
- Auto-fix issues
- Generate components
- Enhance system
- Build monitoring

Notes:
- The orchestrator runs several scripts which may create files in the repository (`.setup_state.json`, `.generation_state.json`, monitoring files under `monitoring/`, etc.).
- Some advanced features (ML, Google APIs) are optional and require extra packages listed under `requirements.txt`.
- If you want me to automatically install missing packages during the orchestrator run, I can add a `--yes` flag to `setup_system.py` to pass through to `auto_fixer.py`.

