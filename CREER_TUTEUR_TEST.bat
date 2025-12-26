@echo off
echo ========================================
echo Creation d'un compte tuteur de test
echo ========================================
echo.
echo Ce script va creer un compte tuteur de test dans la base de donnees.
echo.
echo Identifiants :
echo   Email: tuteur@test.com
echo   Mot de passe: password
echo.
pause

echo.
echo Connexion a MySQL...
echo.

mysql -u root -p kaydiagueteam < CREER_TUTEUR_TEST.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo Compte tuteur cree avec succes !
    echo ========================================
    echo.
    echo Vous pouvez maintenant vous connecter avec :
    echo   Email: tuteur@test.com
    echo   Mot de passe: password
    echo.
) else (
    echo.
    echo ========================================
    echo ERREUR lors de la creation du compte
    echo ========================================
    echo.
    echo Verifiez :
    echo   1. Que MySQL est demarre
    echo   2. Que la base de donnees 'kaydiagueteam' existe
    echo   3. Que vous avez les droits d'acces
    echo.
)

pause







