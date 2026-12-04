@echo off
echo Starting FastAPI server for Pallet Simulation...
echo.
echo Installing dependencies if needed...
pip install fastapi uvicorn python-multipart

echo.
echo Starting server...
echo.
echo Please open one of these URLs in your browser:
echo - Main app: http://localhost:8000
echo - Test page: http://localhost:8000/test
echo - Health check: http://localhost:8000/health
echo - API docs: http://localhost:8000/docs
echo.
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0"
python main.py

pause
