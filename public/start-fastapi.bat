@echo off
echo Installing FastAPI dependencies...
pip install -r requirements.txt

echo.
echo Starting FastAPI server...
echo.
echo Please open one of these URLs in your browser:
echo - Main app: http://localhost:8000
echo - Test page: http://localhost:8000/test
echo - Health check: http://localhost:8000/health
echo.
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0"
python server.py

pause
