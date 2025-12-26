-- Script pour créer un utilisateur élève de test
-- Usage: mysql -u root -p kaydiagueteam < CREER_ELEVE_TEST.sql

-- Supprimer l'élève existant s'il y en a un avec cet email (optionnel)
DELETE FROM eleves WHERE user_id IN (SELECT id FROM users WHERE email = 'eleve@test.com');
DELETE FROM users WHERE email = 'eleve@test.com' AND role = 'eleve';

-- Créer un utilisateur élève de test
INSERT INTO users (
    nom, 
    prenom, 
    email, 
    password, 
    role, 
    telephone,
    actif,
    email_verified_at,
    created_at, 
    updated_at
) VALUES (
    'Kane',
    'Moussa',
    'eleve@test.com',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- Mot de passe: 'password'
    'eleve',
    '+221 78 123 45 67',
    1,
    NOW(),
    NOW(),
    NOW()
);

-- Récupérer l'ID de l'utilisateur créé
SET @user_id = LAST_INSERT_ID();

-- Créer le profil élève
INSERT INTO eleves (
    user_id,
    niveau_etudes,
    objectifs,
    matieres_preferees,
    created_at,
    updated_at
) VALUES (
    @user_id,
    'Lycée',
    'Améliorer mes notes en mathématiques et physique pour préparer mon baccalauréat.',
    JSON_ARRAY('Mathématiques', 'Physique', 'Chimie'),
    NOW(),
    NOW()
);

-- Afficher le résultat
SELECT 
    u.id as user_id,
    u.nom,
    u.prenom,
    u.email,
    u.role,
    e.id as eleve_id,
    e.niveau_etudes,
    e.objectifs
FROM users u
INNER JOIN eleves e ON e.user_id = u.id
WHERE u.email = 'eleve@test.com';







