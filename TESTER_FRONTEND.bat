@echo off
echo ========================================
echo   DEMARRAGE DU FRONTEND
echo ========================================
echo.

REM Vérifier si Node.js est installé
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installe ou n'est pas dans le PATH
    pause
    exit /b 1
)

echo [OK] Node.js detecte
echo.

cd /d "%~dp0"

echo ========================================
echo   Installation Frontend
echo ========================================
echo.

REM Vérifier si node_modules existe
if not exist node_modules (
    echo Installation des dependances NPM...
    call npm install
    if errorlevel 1 (
        echo [ERREUR] Echec de l'installation des dependances
        pause
        exit /b 1
    )
    echo [OK] Dependances installees
) else (
    echo [OK] Dependances deja installees
)

echo.
echo ========================================
echo   Configuration Frontend
echo ========================================
echo.

REM Vérifier si .env existe
if not exist .env (
    echo Creation du fichier .env...
    copy .env.example .env >nul 2>&1
)

REM Vérifier et configurer VITE_API_URL
findstr /C:"VITE_API_URL" .env >nul 2>&1
if errorlevel 1 (
    echo Configuration de VITE_API_URL...
    echo. >> .env
    echo # API Laravel Configuration >> .env
    echo VITE_API_URL=http://localhost:8000/api >> .env
    echo [OK] VITE_API_URL configure
) else (
    echo [OK] VITE_API_URL deja configure
)

echo.
echo ========================================
echo   Demarrage du Frontend
echo ========================================
echo.
echo Le serveur frontend va demarrer sur http://localhost:5173
echo.
echo [IMPORTANT] Assurez-vous que le backend tourne sur http://localhost:8000
echo [IMPORTANT] Gardez cette fenetre ouverte!
echo.
echo Appuyez sur Ctrl+C pour arreter le serveur frontend
echo.

call npm run dev

