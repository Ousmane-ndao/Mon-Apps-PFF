@echo off
echo ========================================
echo   TEST DU PROJET KAY DIAGUE.SN
echo ========================================
echo.

REM Vérifier si PHP est installé
php --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] PHP n'est pas installe ou n'est pas dans le PATH
    echo Installez PHP et reessayez.
    pause
    exit /b 1
)

REM Vérifier si Composer est installé
composer --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Composer n'est pas installe ou n'est pas dans le PATH
    echo Installez Composer et reessayez.
    pause
    exit /b 1
)

REM Vérifier si Node.js est installé
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Node.js n'est pas installe ou n'est pas dans le PATH
    echo Installez Node.js et reessayez.
    pause
    exit /b 1
)

echo [OK] Tous les prerequis sont installes
echo.

cd backend

echo ========================================
echo   Etape 1: Installation Backend
echo ========================================
echo.

REM Vérifier si vendor existe
if not exist vendor (
    echo Installation des dependances PHP...
    composer install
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
echo   Etape 2: Configuration Backend
echo ========================================

REM Générer les clés si nécessaire
if not exist .env (
    echo [ERREUR] Le fichier .env n'existe pas dans backend/
    echo Veuillez creer le fichier .env avec les bonnes configurations
    pause
    exit /b 1
)

echo Verification de la configuration...
php artisan key:generate >nul 2>&1
php artisan jwt:secret --force >nul 2>&1

echo [OK] Configuration completee
echo.

echo ========================================
echo   Etape 3: Base de donnees
echo ========================================
echo.

echo Verification de la connexion a la base de donnees...
php artisan migrate:status >nul 2>&1
if errorlevel 1 (
    echo [ATTENTION] Erreur de connexion a la base de donnees
    echo Verifiez votre fichier backend/.env
    echo.
    echo Appuyez sur une touche pour continuer quand meme...
    pause >nul
)

echo.
echo ========================================
echo   Etape 4: Demarrage du Backend
echo ========================================
echo.
echo Le serveur backend va demarrer sur http://localhost:8000
echo.
echo [IMPORTANT] Gardez cette fenetre ouverte!
echo [IMPORTANT] Ouvrez une NOUVELLE fenetre de terminal pour le frontend
echo.
echo Appuyez sur Ctrl+C pour arreter le serveur backend
echo.

php artisan serve

