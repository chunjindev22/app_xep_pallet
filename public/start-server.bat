@echo off
echo Starting local server...
echo.
echo Please open one of these URLs in your browser:
echo - Main app: http://localhost:8080/index.html
echo - Test page: http://localhost:8080/test.html
echo.
echo Press Ctrl+C to stop the server
echo.

cd /d "%~dp0"
python -m http.server 8080

pause
