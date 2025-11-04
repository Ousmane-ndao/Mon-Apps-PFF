@echo off
chcp 65001 >nul
echo ==========================================
echo   CORRECTION INSTALLATION BACKEND
echo ==========================================
echo.

cd /d "%~dp0\backend"

echo Vérification de l'extension GD...
php -m | findstr /i "gd" >nul 2>&1
if errorlevel 1 (
    echo.
    echo [ATTENTION] L'extension GD n'est pas activée
    echo.
    echo SOLUTION 1 : Activer GD dans php.ini (Recommandé)
    echo ==========================================
    echo 1. Ouvrez : C:\php\php.ini
    echo 2. Trouvez : ;extension=gd
    echo 3. Enlevez le ; pour avoir : extension=gd
    echo 4. Sauvegardez et réessayez cette installation
    echo.
    echo SOLUTION 2 : Installer sans vérification (Temporaire)
    echo ==========================================
    echo Voulez-vous installer sans GD ? (O/N)
    set /p choix=
    if /i "%choix%"=="O" (
        echo.
        echo Installation avec --ignore-platform-req=ext-gd...
        call composer install --ignore-platform-req=ext-gd
        if errorlevel 1 (
            echo [ERREUR] Échec de l'installation
            pause
            exit /b 1
        )
        echo [OK] Installation terminée (GD désactivé)
        goto :fin
    ) else (
        echo.
        echo Installation annulée. Activez GD et réessayez.
        pause
        exit /b 1
    )
) else (
    echo [OK] Extension GD activée
    echo.
    echo Installation normale...
    call composer install
    if errorlevel 1 (
        echo.
        echo [ERREUR] Échec de l'installation
        pause
        exit /b 1
    )
    echo [OK] Installation terminée
)

:fin
echo.
echo ==========================================
pause

