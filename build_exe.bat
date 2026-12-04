@echo off
chcp 65001 >nul
echo ============================================================
echo   Building single-file PalletCalculator.exe with PyInstaller
echo ============================================================

if exist "dist\PalletCalculator" (
    rmdir /S /Q "dist\PalletCalculator"
)

python -m PyInstaller --clean --noconfirm PalletCalculator.spec
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] PyInstaller build failed!
    exit /b %ERRORLEVEL%
)

if not exist "dist\data" (
    mkdir "dist\data"
)

copy /Y "config.ini" "dist\config.ini" >nul
copy /Y "data\pallet.json" "dist\data\pallet.json" >nul
copy /Y "data\simulations.json" "dist\data\simulations.json" >nul

echo.
echo ============================================================
echo   Build completed successfully!
echo   EXE    : dist\PalletCalculator.exe
echo   Config : dist\config.ini
echo   Data   : dist\data\
echo ============================================================
pause
