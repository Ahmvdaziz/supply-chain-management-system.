@echo off
echo ============================================
echo Supply Chain System - Cleanup Script
echo ============================================
echo.

echo Removing demo/unnecessary files...
if exist "pages\theme-preview.html" (
    del "pages\theme-preview.html"
    echo [DELETED] pages\theme-preview.html
) else (
    echo [SKIP] theme-preview.html already removed
)

echo.
echo Removing TypeScript declaration files (.d.ts)...
if exist "ts\*.d.ts" (
    del "ts\*.d.ts"
    echo [DELETED] All .d.ts files (will regenerate on build)
) else (
    echo [SKIP] No .d.ts files found
)

echo.
echo ============================================
echo Cleanup Complete!
echo ============================================
echo.
echo Next steps:
echo 1. Run: npm install
echo 2. Run: npm run build (to regenerate .d.ts files)
echo 3. Run: npm run dev (to start the system)
echo.
pause
