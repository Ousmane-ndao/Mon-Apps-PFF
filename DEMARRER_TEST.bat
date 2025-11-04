@echo off
chcp 65001 >nul
echo ==========================================
echo   DÉMARRAGE DU TEST - KAY DIAGUE.SN
echo ==========================================
echo.
echo Cette fenêtre va configurer et démarrer le BACKEND
echo.
echo [IMPORTANT] Ouvrez une NOUVELLE fenêtre de terminal
echo            pour le frontend après le démarrage du backend
echo.

cd /d "%~dp0\backend"

REM Vérifier si vendor existe
if not exist vendor (
    echo [1/5] Installation des dépendances PHP...
    call composer install
    if errorlevel 1 (
        echo.
        echo [ERREUR] Échec de l'installation des dépendances
        echo Vérifiez votre connexion Internet et réessayez.
        pause
        exit /b 1
    )
    echo [OK] Dépendances installées
) else (
    echo [OK] Dépendances déjà installées
)

echo.
echo [2/5] Génération des clés Laravel...
php artisan key:generate >nul 2>&1
php artisan jwt:secret --force >nul 2>&1
echo [OK] Clés générées

echo.
echo [3/5] Création du lien de stockage...
php artisan storage:link >nul 2>&1
echo [OK] Lien créé

echo.
echo [4/5] Exécution des migrations...
php artisan migrate --force
if errorlevel 1 (
    echo.
    echo [ATTENTION] Erreur lors des migrations
    echo Vérifiez votre fichier .env et la connexion à MySQL
    echo.
    echo Voulez-vous continuer quand même ? (O/N)
    set /p continue=
    if /i not "%continue%"=="O" exit /b 1
) else (
    echo [OK] Migrations exécutées
)

echo.
echo ==========================================
echo   BACKEND PRÊT
echo ==========================================
echo.
echo Le serveur backend va démarrer sur :
echo.
echo    http://localhost:8000
echo.
echo [IMPORTANT] Gardez cette fenêtre ouverte !
echo.
echo [IMPORTANT] Ouvrez une NOUVELLE fenêtre de terminal
echo            et exécutez : TESTER_FRONTEND.bat
echo.
echo Appuyez sur Ctrl+C pour arrêter le serveur
echo.
echo ==========================================
echo.

php artisan serve

