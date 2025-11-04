-- Script SQL pour vérifier que toutes les tables existent dans MySQL
-- Exécutez ce script dans MySQL

USE kaydiagueteam;

-- Vérifier que toutes les tables existent
SHOW TABLES;

-- Compter le nombre de tables
SELECT COUNT(*) as nombre_tables FROM information_schema.tables 
WHERE table_schema = 'kaydiagueteam';

-- Liste détaillée des tables avec nombre de lignes
SELECT 
    table_name as 'Table',
    table_rows as 'Nombre de lignes',
    table_comment as 'Description'
FROM information_schema.tables
WHERE table_schema = 'kaydiagueteam'
ORDER BY table_name;

-- Vérifier les données dans chaque table
SELECT 'personal_access_tokens' as table_name, COUNT(*) as count FROM personal_access_tokens
UNION ALL
SELECT 'users', COUNT(*) FROM users
UNION ALL
SELECT 'niveaux_scolaires', COUNT(*) FROM niveaux_scolaires
UNION ALL
SELECT 'matieres', COUNT(*) FROM matieres
UNION ALL
SELECT 'tuteurs', COUNT(*) FROM tuteurs
UNION ALL
SELECT 'eleves', COUNT(*) FROM eleves
UNION ALL
SELECT 'cours', COUNT(*) FROM cours
UNION ALL
SELECT 'sessions', COUNT(*) FROM sessions
UNION ALL
SELECT 'reservations', COUNT(*) FROM reservations
UNION ALL
SELECT 'evaluations', COUNT(*) FROM evaluations
UNION ALL
SELECT 'paiements', COUNT(*) FROM paiements
UNION ALL
SELECT 'ressources', COUNT(*) FROM ressources
UNION ALL
SELECT 'conversations', COUNT(*) FROM conversations
UNION ALL
SELECT 'messages', COUNT(*) FROM messages
UNION ALL
SELECT 'cours_niveaux', COUNT(*) FROM cours_niveaux
UNION ALL
SELECT 'specialites_tuteurs', COUNT(*) FROM specialites_tuteurs
UNION ALL
SELECT 'laravel_sessions', COUNT(*) FROM laravel_sessions;

