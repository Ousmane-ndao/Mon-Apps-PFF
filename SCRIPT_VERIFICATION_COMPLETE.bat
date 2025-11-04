@echo off
chcp 65001 >nul
echo ==========================================
echo   VÉRIFICATION COMPLÈTE DES TABLES
echo ==========================================
echo.

cd /d "%~dp0\backend"

echo [1/4] Vérification des migrations...
php artisan migrate:status

echo.
echo [2/4] Vérification de la connexion à la base...
php artisan tinker --execute="try { DB::connection()->getPdo(); echo '✅ Connexion OK'; } catch(Exception \$e) { echo '❌ Erreur: ' . \$e->getMessage(); }"

echo.
echo [3/4] Comptage des tables...
php artisan tinker --execute="\$tables = DB::select('SHOW TABLES'); echo 'Nombre de tables: ' . count(\$tables);"

echo.
echo [4/4] Vérification des données...
php artisan tinker --execute="echo 'Users: ' . DB::table('users')->count() . PHP_EOL; echo 'Tuteurs: ' . DB::table('tuteurs')->count() . PHP_EOL; echo 'Élèves: ' . DB::table('eleves')->count() . PHP_EOL; echo 'Niveaux: ' . DB::table('niveaux_scolaires')->count() . PHP_EOL; echo 'Matières: ' . DB::table('matieres')->count() . PHP_EOL;"

echo.
echo ==========================================
echo   VÉRIFICATION TERMINÉE
echo ==========================================
echo.
echo Si vous voyez les comptages ci-dessus,
echo les tables sont créées et fonctionnelles !
echo.
pause

