@echo off
echo ========================================
echo Test de Verification des Paiements
echo ========================================
echo.
echo Verification des paiements en attente...
php artisan paiements:verifier
echo.
echo Traitement des jobs en queue...
php artisan queue:work --once
echo.
pause

