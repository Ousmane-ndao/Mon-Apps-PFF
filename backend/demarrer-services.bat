@echo off
echo ========================================
echo Demarrage des Services Laravel
echo ========================================
echo.
echo 1. Worker de Queue (Ctrl+C pour arreter)
echo 2. Scheduler (Ctrl+C pour arreter)
echo.
echo Choisissez une option:
echo [1] Worker de Queue
echo [2] Scheduler
echo [3] Les deux (dans des fenetres separees)
echo.
set /p choix="Votre choix (1-3): "

if "%choix%"=="1" (
    echo Demarrage du Worker de Queue...
    php artisan queue:work
) else if "%choix%"=="2" (
    echo Demarrage du Scheduler...
    php artisan schedule:work
) else if "%choix%"=="3" (
    echo Demarrage du Worker de Queue dans une nouvelle fenetre...
    start "Laravel Queue Worker" cmd /k "php artisan queue:work"
    timeout /t 2 /nobreak >nul
    echo Demarrage du Scheduler dans une nouvelle fenetre...
    start "Laravel Scheduler" cmd /k "php artisan schedule:work"
    echo.
    echo Les deux services sont demarres dans des fenetres separees.
    pause
) else (
    echo Choix invalide.
    pause
)

