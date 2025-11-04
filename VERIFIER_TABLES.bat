@echo off
chcp 65001 >nul
echo ==========================================
echo   VÉRIFICATION DES TABLES MYSQL
echo ==========================================
echo.

cd /d "%~dp0\backend"

echo Vérification des migrations...
php artisan migrate:status

echo.
echo ==========================================
echo   VÉRIFICATION VIA PHP ARTISAN
echo ==========================================
echo.

echo Test de connexion à la base de données...
php artisan tinker --execute="echo 'Tables dans la base: '; \$tables = DB::select('SHOW TABLES'); echo count(\$tables) . ' tables trouvées'; print_r(array_map(function(\$t) { return array_values((array)\$t)[0]; }, \$tables));"

echo.
echo ==========================================
echo   POUR VÉRIFIER EN DÉTAIL
echo ==========================================
echo.
echo Exécutez dans MySQL :
echo   mysql -u root -p
echo   USE kaydiagueteam;
echo   SHOW TABLES;
echo.
echo Ou utilisez le script : VERIFIER_TABLES_MYSQL.sql
echo.
pause

