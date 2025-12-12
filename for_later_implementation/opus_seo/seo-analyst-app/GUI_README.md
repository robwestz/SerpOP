# SEO Analyst - Test GUI

En grafisk testmiljö för att testa alla funktioner i SEO Analyst-applikationen.

## Snabbstart

### Starta GUI:t

**Windows:**
```bash
start_gui.bat
```

**Mac/Linux:**
```bash
python app/api.py
```

GUI:t öppnas automatiskt på: **http://localhost:8000**

## Funktioner

### 1. Data Upload Tab
Ladda upp data från olika SEO-källor:

- **Ahrefs Backlinks**: Ladda upp CSV-filer med backlink-data från Ahrefs
- **Semrush Backlinks**: Ladda upp CSV-filer med backlink-data från Semrush
- **Google Search Console**: Ladda upp GSC performance-data
- **PageSpeed Insights**: Ladda upp Core Web Vitals-data

**Så här använder du:**
1. Välj rätt sektion baserat på din datakälla
2. Klicka på "Välj fil" och välj din CSV-fil
3. Klicka på upload-knappen
4. Vänta på bekräftelse med antal rader som laddades upp

### 2. Analys & Rapporter Tab
Kör olika analysalgoritmer och visa resultat:

- **Recommendations Engine**: Genererar omfattande SEO-rekommendationer baserat på all data
- **Priority Coverage Report**: Visar backlink-täckning för prioriterade sidor
- **Anchor Policy Analysis**: Analyserar anchor text-distribution och ger optimeringsförslag
- **Core Web Vitals Impact**: Analyserar hur CWV påverkar sökprestanda

**Så här använder du:**
1. Ladda först upp relevant data i "Data Upload"-fliken
2. Klicka på knappen för den analys du vill köra
3. Vänta medan analysen körs
4. Resultaten visas i JSON-format under knappen

### 3. System Status Tab
Visa systemhälsa och metrics:

- **Systemhälsa**: Kontrollera att alla komponenter fungerar
- **API Metrics**: Se statistik över API-användning
- **Databas Status**: Kontrollera databasanslutning och status

**Så här använder du:**
1. Klicka på "Uppdatera Status" för att hämta senaste information
2. Grön = OK, Röd = Problem
3. Använd denna flik för felsökning

## API Endpoints

GUI:t använder följande API-endpoints:

### Upload Endpoints
- `POST /upload/ahrefs/backlinks` - Ladda upp Ahrefs data
- `POST /upload/semrush/backlinks` - Ladda upp Semrush data
- `POST /ingest/gsc` - Ladda upp GSC data
- `POST /ingest/psi` - Ladda upp PageSpeed data

### Analysis Endpoints
- `POST /algos/recommendations/run` - Kör recommendations
- `POST /algos/anchor-policy/run` - Kör anchor policy analys
- `POST /algos/cwv-impact/run` - Kör CWV impact analys
- `GET /report/priority-coverage` - Hämta coverage rapport

### System Endpoints
- `GET /health` - Hälsokontroll
- `GET /docs` - Swagger API-dokumentation (öppna http://localhost:8000/docs)

## Felsökning

### GUI:t laddas inte
- Kontrollera att servern körs (du bör se "Uvicorn running on..." i terminalen)
- Öppna http://localhost:8000 i din webbläsare
- Kontrollera att inga andra applikationer använder port 8000

### Upload misslyckades
- Kontrollera att filen är i CSV-format
- Kontrollera att CSV-filen har rätt kolumner för datakällan
- Se felmeddelanden för mer information

### Analysen returnerar inga resultat
- Kontrollera att du har laddat upp relevant data först
- Vissa analyser kräver data från flera källor
- Se JSON-svaret för mer detaljerad information

### Databas-fel
- Kontrollera att `seo_analyst.db` finns i projektmappen
- Om den saknas, kör `python setup_system.py` först

## Exempel-workflow

1. **Starta GUI:t**
   ```bash
   start_gui.bat
   ```

2. **Ladda upp data**
   - Gå till "Data Upload"-fliken
   - Ladda upp Ahrefs backlinks CSV
   - Ladda upp GSC data CSV (om tillgängligt)
   - Ladda upp PageSpeed data CSV (om tillgängligt)

3. **Kör analyser**
   - Gå till "Analys & Rapporter"-fliken
   - Klicka på "Kör Recommendations"
   - Granska JSON-resultaten
   - Testa andra analyser som Anchor Policy och CWV Impact

4. **Kontrollera system**
   - Gå till "System Status"-fliken
   - Klicka "Uppdatera Status"
   - Kontrollera att allt är grönt (healthy)

## Teknisk information

**Backend:** FastAPI + Python 3.8+
**Frontend:** Vanilla JavaScript + HTML/CSS
**Databas:** DuckDB (seo_analyst.db)
**Port:** 8000

## Ytterligare resurser

- Full API-dokumentation: http://localhost:8000/docs
- Swagger UI: http://localhost:8000/redoc
- Projektkod: Se `app/api.py` för API-logik
- Algoritmer: Se `algos/` för analyslogik

## Support

Om du stöter på problem:
1. Kontrollera "System Status"-fliken för hälsostatus
2. Se terminalen för felmeddelanden
3. Kontrollera att alla dependencies är installerade: `pip install -r requirements.txt`
4. Kör setup-scriptet: `python setup_system.py`
