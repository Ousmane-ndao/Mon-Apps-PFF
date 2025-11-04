@echo off
chcp 65001 >nul
echo ==========================================
echo   TEST DE COMMUNICATION BACKEND-FRONTEND
echo ==========================================
echo.

echo [1/4] Vérification du Backend...
curl -s http://localhost:8000/ >nul 2>&1
if errorlevel 1 (
    echo ❌ Backend non accessible sur http://localhost:8000
    echo    Démarrez le backend avec: php artisan serve
    pause
    exit /b 1
) else (
    echo ✅ Backend accessible
)

echo.
echo [2/4] Test de l'API racine...
curl -s http://localhost:8000/ | findstr "Kay diague" >nul
if errorlevel 1 (
    echo ❌ L'API ne répond pas correctement
) else (
    echo ✅ API répond correctement
)

echo.
echo [3/4] Vérification du Frontend...
curl -s http://localhost:5173/ >nul 2>&1
if errorlevel 1 (
    echo ❌ Frontend non accessible sur http://localhost:5173
    echo    Démarrez le frontend avec: npm run dev
) else (
    echo ✅ Frontend accessible
)

echo.
echo [4/4] Vérification de la configuration...
if exist .env (
    findstr /C:"VITE_API_URL" .env >nul 2>&1
    if errorlevel 1 (
        echo ⚠️  VITE_API_URL non configuré dans .env
        echo    Ajoutez: VITE_API_URL=http://localhost:8000/api
    ) else (
        echo ✅ Configuration VITE_API_URL trouvée
    )
) else (
    echo ⚠️  Fichier .env manquant
)

echo.
echo ==========================================
echo   RÉSULTATS
echo ==========================================
echo.
echo Pour tester complètement :
echo 1. Ouvrez http://localhost:5173
echo 2. Testez l'inscription/connexion
echo 3. Vérifiez la console (F12) pour les erreurs
echo.
echo Voir VERIFICATION_COMPLETE_BACKEND_FRONTEND.md
echo    pour le guide de test détaillé
echo.
pause

