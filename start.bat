@echo off
echo ========================================================
echo TransitOps Smart Transport Operations Platform - Launcher
echo ========================================================
echo.
echo Launching Node.js API Server (Port 5000)...
start "TransitOps Backend" cmd /c "cd backend && npm run dev"

echo Launching Vite React Dev Server (Port 3000)...
start "TransitOps Frontend" cmd /c "cd frontend && npm run dev"

echo.
echo ========================================================
echo Servers launched!
echo - Access frontend at http://localhost:3000
echo - API server listening on http://localhost:5000
echo ========================================================
pause
