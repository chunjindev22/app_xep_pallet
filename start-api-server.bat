@echo off
echo ========================================
echo Starting Pallet Simulation API Server
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    echo Please install Python from https://www.python.org/
    pause
    exit /b 1
)

REM Check if FastAPI is installed
python -c "import fastapi" >nul 2>&1
if errorlevel 1 (
    echo Installing FastAPI and dependencies...
    pip install fastapi uvicorn
)

REM Start the server
echo.
echo Starting server...
python server-api.py

pause
