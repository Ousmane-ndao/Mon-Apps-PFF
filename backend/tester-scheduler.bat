@echo off
echo ========================================
echo Test du Scheduler Laravel
echo ========================================
echo.
echo Execution du scheduler...
php artisan schedule:run
echo.
echo Liste des taches planifiees:
php artisan schedule:list
echo.
pause

