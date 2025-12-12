@echo off
echo ========================================
echo SEO Analyst - Advanced GUI
echo ========================================
echo.

cd /d "%~dp0seo-analyst-app"

echo [1/2] Activating virtualenv...
call ..\.venv\Scripts\activate.bat
if errorlevel 1 (
    echo ERROR: Virtualenv not found!
    echo Please run: python -m venv .venv
    pause
    exit /b 1
)
echo OK: Virtualenv activated
echo.

echo [2/2] Starting API server with advanced dashboard...
echo.
echo Dashboard will be available at:
echo   http://127.0.0.1:8001/
echo.
echo Alternative URLs:
echo   http://127.0.0.1:8001/simple   - Simple GUI
echo   http://127.0.0.1:8001/docs     - API Documentation
echo   http://127.0.0.1:8001/dashboard - Advanced Dashboard (same as /)
echo.
echo Press Ctrl+C to stop the server
echo.

python -m uvicorn app.api:app --reload --host 127.0.0.1 --port 8001

pause

