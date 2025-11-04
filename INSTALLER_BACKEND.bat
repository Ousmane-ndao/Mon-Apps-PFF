@echo off
chcp 65001 >nul
echo ==========================================
echo   INSTALLATION COMPLÈTE DU BACKEND
echo ==========================================
echo.
echo Cette script va installer et configurer
echo complètement le backend Laravel
echo.
echo ==========================================
echo.

cd /d "%~dp0\backend"

REM Vérifier si Composer est installé
composer --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Composer n'est pas installé
    echo Installez Composer depuis https://getcomposer.org
    pause
    exit /b 1
)

REM Vérifier si PHP est installé
php --version >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] PHP n'est pas installé
    echo Installez PHP et ajoutez-le au PATH
    pause
    exit /b 1
)

echo [OK] Composer et PHP détectés
echo.

REM Étape 1 : Installer les dépendances
echo ==========================================
echo   Étape 1/5 : Installation des dépendances
echo ==========================================
echo.

if not exist vendor (
    echo Installation en cours...
    call composer install
    if errorlevel 1 (
        echo.
        echo [ERREUR] Échec de l'installation des dépendances
        echo Vérifiez votre connexion Internet et réessayez
        pause
        exit /b 1
    )
    echo.
    echo [OK] Dépendances installées avec succès
) else (
    echo [OK] Dépendances déjà installées
)

echo.
echo ==========================================
echo   Étape 2/5 : Configuration de l'environnement
echo ==========================================
echo.

REM Vérifier si .env existe
if not exist .env (
    echo [ERREUR] Le fichier .env n'existe pas
    echo Créez le fichier .env dans le dossier backend/
    echo.
    echo Exemple de contenu :
    echo DB_DATABASE=kaydiagueteam
    echo DB_USERNAME=root
    echo DB_PASSWORD=votre_mot_de_passe
    pause
    exit /b 1
)

echo [OK] Fichier .env trouvé
echo.

echo Génération de la clé de l'application...
php artisan key:generate
if errorlevel 1 (
    echo [ATTENTION] Erreur lors de la génération de la clé
) else (
    echo [OK] Clé de l'application générée
)

echo.
echo Génération de la clé JWT...
php artisan jwt:secret --force
if errorlevel 1 (
    echo [ATTENTION] Erreur lors de la génération de la clé JWT
) else (
    echo [OK] Clé JWT générée
)

echo.
echo ==========================================
echo   Étape 3/5 : Création du lien de stockage
echo ==========================================
echo.

php artisan storage:link >nul 2>&1
if errorlevel 1 (
    echo [ATTENTION] Le lien existe peut-être déjà
) else (
    echo [OK] Lien de stockage créé
)

echo.
echo ==========================================
echo   Étape 4/5 : Exécution des migrations
echo ==========================================
echo.

echo Vérification de la connexion à la base de données...
php artisan migrate:status >nul 2>&1
if errorlevel 1 (
    echo.
    echo [ATTENTION] Erreur de connexion à la base de données
    echo Vérifiez votre fichier .env :
    echo   - DB_DATABASE=kaydiagueteam
    echo   - DB_USERNAME=root
    echo   - DB_PASSWORD=votre_mot_de_passe
    echo   - MySQL doit être démarré
    echo.
    echo Voulez-vous continuer quand même ? (O/N)
    set /p continue=
    if /i not "%continue%"=="O" exit /b 1
)

echo.
echo Exécution des migrations...
php artisan migrate --force
if errorlevel 1 (
    echo.
    echo [ERREUR] Échec des migrations
    echo Vérifiez :
    echo   1. Que MySQL est démarré
    echo   2. Que la base de données 'kaydiagueteam' existe
    echo   3. Les identifiants dans .env
    pause
    exit /b 1
)

echo [OK] Migrations exécutées avec succès

echo.
echo ==========================================
echo   Étape 5/5 : Optimisation
echo ==========================================
echo.

echo Optimisation de l'autoloader...
composer dump-autoload >nul 2>&1
echo [OK] Autoloader optimisé

echo.
echo ==========================================
echo   INSTALLATION TERMINÉE !
echo ==========================================
echo.
echo Le backend est maintenant installé et configuré.
echo.
echo Pour démarrer le serveur, exécutez :
echo   php artisan serve
echo.
echo Ou utilisez le script : DEMARRER_TEST.bat
echo.
echo ==========================================
pause

