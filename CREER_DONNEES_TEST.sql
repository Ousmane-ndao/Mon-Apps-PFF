-- Script SQL pour créer des données de test
-- Cela rendra les tables "réelles et fonctionnelles" avec des données

USE kaydiagueteam;

-- Vérifier que les niveaux scolaires existent (créés par migration)
SELECT * FROM niveaux_scolaires;

-- Vérifier que les matières existent (créées par migration)
SELECT * FROM matieres;

-- Vérifier les utilisateurs existants
SELECT id, nom, prenom, email, role FROM users;

-- Vérifier les tuteurs existants
SELECT t.id, u.nom, u.prenom, u.email, t.statut 
FROM tuteurs t 
JOIN users u ON t.user_id = u.id;

-- Exemple : Voir la structure complète d'une table
DESCRIBE users;
DESCRIBE tuteurs;
DESCRIBE sessions;

-- Compter les données dans chaque table
SELECT 
    'users' as table_name, COUNT(*) as count FROM users
UNION ALL SELECT 'tuteurs', COUNT(*) FROM tuteurs
UNION ALL SELECT 'eleves', COUNT(*) FROM eleves
UNION ALL SELECT 'sessions', COUNT(*) FROM sessions
UNION ALL SELECT 'cours', COUNT(*) FROM cours
UNION ALL SELECT 'reservations', COUNT(*) FROM reservations
UNION ALL SELECT 'evaluations', COUNT(*) FROM evaluations
UNION ALL SELECT 'paiements', COUNT(*) FROM paiements;

