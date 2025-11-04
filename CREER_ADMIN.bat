@echo off
echo ========================================
echo   Creation d'un utilisateur Admin
echo ========================================
echo.

REM Vérifier si MySQL est disponible
mysql --version >nul 2>&1
if errorlevel 1 (
    echo ERREUR: MySQL n'est pas trouve dans le PATH
    echo Veuillez installer MySQL ou ajouter MySQL au PATH
    pause
    exit /b 1
)

echo Entrez le mot de passe MySQL root (laissez vide si aucun):
set /p MYSQL_ROOT_PASSWORD=

if "%MYSQL_ROOT_PASSWORD%"=="" (
    echo.
    echo Creation de l'utilisateur admin avec le mot de passe MySQL root...
    mysql -u root kaydiagueteam < CREER_ADMIN.sql
) else (
    echo.
    echo Creation de l'utilisateur admin avec le mot de passe fourni...
    mysql -u root -p%MYSQL_ROOT_PASSWORD% kaydiagueteam < CREER_ADMIN.sql
)

if errorlevel 1 (
    echo.
    echo ERREUR: Impossible de creer l'utilisateur admin
    echo Verifiez que:
    echo   - La base de donnees kaydiagueteam existe
    echo   - Le mot de passe MySQL est correct
    echo   - Vous avez les droits necessaires
    pause
    exit /b 1
)

echo.
echo ========================================
echo   Admin cree avec succes!
echo ========================================
echo.
echo Identifiants de connexion:
echo   Email: admin@kaydiague.sn
echo   Mot de passe: password
echo.
echo IMPORTANT: Changez le mot de passe apres la premiere connexion!
echo.
pause

