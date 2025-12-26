-- Script pour créer un utilisateur tuteur de test
-- Usage: mysql -u root -p kaydiagueteam < CREER_TUTEUR_TEST.sql

-- Supprimer le tuteur existant s'il y en a un avec cet email (optionnel)
DELETE FROM specialites_tuteurs WHERE tuteur_id IN (SELECT id FROM tuteurs WHERE user_id IN (SELECT id FROM users WHERE email = 'tuteur@test.com'));
DELETE FROM tuteurs WHERE user_id IN (SELECT id FROM users WHERE email = 'tuteur@test.com');
DELETE FROM users WHERE email = 'tuteur@test.com' AND role = 'tuteur';

-- Créer un utilisateur tuteur de test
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
    'Tuteur',
    'Test',
    'tuteur@test.com',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- Mot de passe: 'password'
    'tuteur',
    '+221 77 123 45 67',
    1,
    NOW(),
    NOW(),
    NOW()
);

-- Récupérer l'ID de l'utilisateur créé
SET @user_id = LAST_INSERT_ID();

-- Créer le profil tuteur
INSERT INTO tuteurs (
    user_id,
    presentation,
    experience,
    langues_enseignees,
    niveaux_acceptes,
    tarif_horaire_min,
    tarif_horaire_max,
    evaluation_moyenne,
    nombre_evaluations,
    nombre_sessions_total,
    revenus_total,
    statut,
    verifie,
    created_at,
    updated_at
) VALUES (
    @user_id,
    'Tuteur expérimenté et passionné de l\'enseignement. Spécialisé en mathématiques et physique.',
    '5 ans d\'expérience dans l\'enseignement supérieur et les cours particuliers.',
    JSON_ARRAY('Français', 'Anglais'),
    JSON_ARRAY('Lycée', 'Université'),
    5000.00,
    10000.00,
    4.5,
    0,
    0,
    0.00,
    'actif',
    1,
    NOW(),
    NOW()
);

-- Récupérer l'ID du tuteur créé
SET @tuteur_id = LAST_INSERT_ID();

-- Associer des spécialités (matières) au tuteur
-- D'abord, récupérer les IDs des matières (en supposant qu'elles existent)
SET @math_id = (SELECT id FROM matieres WHERE nom = 'Mathématiques' LIMIT 1);
SET @physique_id = (SELECT id FROM matieres WHERE nom = 'Physique' LIMIT 1);

-- Associer les matières au tuteur si elles existent
INSERT INTO specialites_tuteurs (tuteur_id, matiere_id, tarif_horaire, niveau_expertise, created_at, updated_at)
SELECT @tuteur_id, @math_id, 7500.00, 'expert', NOW(), NOW()
WHERE @math_id IS NOT NULL
ON DUPLICATE KEY UPDATE updated_at = NOW();

INSERT INTO specialites_tuteurs (tuteur_id, matiere_id, tarif_horaire, niveau_expertise, created_at, updated_at)
SELECT @tuteur_id, @physique_id, 8000.00, 'expert', NOW(), NOW()
WHERE @physique_id IS NOT NULL
ON DUPLICATE KEY UPDATE updated_at = NOW();

-- Afficher le résultat
SELECT 
    u.id as user_id,
    u.nom,
    u.prenom,
    u.email,
    u.role,
    t.id as tuteur_id,
    t.statut,
    t.verifie
FROM users u
INNER JOIN tuteurs t ON t.user_id = u.id
WHERE u.email = 'tuteur@test.com';







