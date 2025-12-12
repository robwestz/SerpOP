@echo off
REM SEO Analyst - Quick GUI Test Setup
echo ========================================
echo SEO Analyst - GUI Test Setup
echo ========================================
echo.

cd /d "%~dp0"

echo [1/5] Checking Python...
python --version
if errorlevel 1 (
    echo ERROR: Python not found!
    pause
    exit /b 1
)
echo OK: Python found
echo.

echo [2/5] Activating virtualenv...
call .venv\Scripts\activate.bat
if errorlevel 1 (
    echo ERROR: Virtualenv not found! Run: python -m venv .venv
    pause
    exit /b 1
)
echo OK: Virtualenv activated
echo.

echo [3/5] Installing/updating requirements...
python -m pip install -r seo-analyst-app\requirements.txt --quiet --disable-pip-version-check
echo OK: Requirements installed
echo.

echo [4/5] Running tests...
cd seo-analyst-app
python -m pytest -q
if errorlevel 1 (
    echo WARNING: Some tests failed
) else (
    echo OK: All tests passed
)
cd ..
echo.

echo [5/5] System ready!
echo.
echo ========================================
echo GUI Testing Options:
echo ========================================
echo 1. Open IntelliJ to: %CD%\seo-analyst-app
echo 2. Run API server: python seo-analyst-app\app\api.py
echo 3. Copilot Chat is configured (restart IntelliJ)
echo 4. Read guide: GUI_TESTING_GUIDE.md
echo.
echo Backups saved in: %CD%\backups\
echo.

pause

