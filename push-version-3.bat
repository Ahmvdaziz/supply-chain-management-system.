@echo off
REM Push to GitHub with version 3 tag
REM This script commits all changes and pushes to origin

echo ============================================
echo Pushing Version 3 to GitHub
echo ============================================
echo.

REM Check git status
echo Checking git status...
git status

echo.
echo Adding all changes...
git add -A

echo.
echo Committing with message 'version 3'...
git commit -m "version 3"

echo.
echo Creating version 3 tag...
git tag -a v3 -m "version 3" 2>nul || (
    echo Tag v3 already exists, skipping tag creation
)

echo.
echo Pushing commits to origin...
git push origin HEAD

echo.
echo Pushing tags to origin...
git push origin --tags

echo.
echo ============================================
echo ✓ Version 3 pushed to GitHub successfully!
echo ============================================
pause
