@echo off
echo ========================================
echo   SEO Analyst - Starting Test GUI
echo ========================================
echo.

echo Kontrollerar Python...
python --version
if %errorlevel% neq 0 (
    echo VARNING: Python hittades inte!
    echo Installera Python 3.8+ och försök igen.
    pause
    exit /b 1
)

echo.
echo Startar FastAPI server...
echo GUI kommer att vara tillgänglig på: http://localhost:8000
echo.
echo Tryck Ctrl+C för att stoppa servern
echo.

python app\api.py

pause
