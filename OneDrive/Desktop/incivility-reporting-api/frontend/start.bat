@echo off
echo ========================================
echo Frontend Setup for Incivility System
echo ========================================
echo.

echo [1/3] Checking Node.js installation...
node --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
echo Node.js version:
node --version
echo npm version:
npm --version
echo.

echo [2/3] Installing dependencies...
echo This may take 2-3 minutes...
call npm install
if errorlevel 1 (
    echo ERROR: npm install failed!
    pause
    exit /b 1
)
echo.

echo [3/3] Starting development server...
echo.
echo ========================================
echo Frontend is starting...
echo ========================================
echo.
echo Once server starts, open: http://localhost:5173
echo.
echo Press Ctrl+C to stop the server
echo ========================================
echo.

call npm run dev
