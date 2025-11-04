@echo off
chcp 65001 >nul
echo ==========================================
echo   DÉMARRAGE DU FRONTEND
echo ==========================================
echo.

cd /d "%~dp0"

REM Vérifier si Node.js est installé
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installé
    pause
    exit /b 1
)

REM Vérifier si .env existe et contient VITE_API_URL
if exist .env (
    findstr /C:"VITE_API_URL" .env >nul 2>&1
    if errorlevel 1 (
        echo Configuration de VITE_API_URL...
        echo. >> .env
        echo # API Laravel Configuration >> .env
        echo VITE_API_URL=http://localhost:8000/api >> .env
        echo [OK] VITE_API_URL configuré
    )
) else (
    echo Création du fichier .env...
    echo # API Laravel Configuration > .env
    echo VITE_API_URL=http://localhost:8000/api >> .env
    echo [OK] Fichier .env créé
)

echo.
echo ==========================================
echo   DÉMARRAGE DU SERVEUR FRONTEND
echo ==========================================
echo.
echo Le serveur va démarrer sur :
echo.
echo    http://localhost:5173
echo.
echo [IMPORTANT] Assurez-vous que le backend tourne sur http://localhost:8000
echo.
echo Appuyez sur Ctrl+C pour arrêter le serveur
echo.
echo ==========================================
echo.

call npm run dev

