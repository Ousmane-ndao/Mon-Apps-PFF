-- Script pour créer un utilisateur administrateur
-- Usage: mysql -u root -p kaydiagueteam < CREER_ADMIN.sql

-- Supprimer l'admin existant s'il y en a un avec cet email (optionnel)
DELETE FROM users WHERE email = 'admin@kaydiague.sn' AND role = 'admin';

-- Créer un admin avec email et mot de passe
-- Mot de passe par défaut: 'password'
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
    'Admin',
    'System',
    'admin@kaydiague.sn',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- Mot de passe: 'password'
    'admin',
    NULL,
    1,
    NOW(),
    NOW(),
    NOW()
);

-- Option 2: Si vous voulez utiliser un autre mot de passe, vous devez le hasher avec bcrypt
-- Exemple pour le mot de passe 'admin123':
-- INSERT INTO users (...) VALUES (..., '$2y$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', ...);

-- Vérifier que l'admin a été créé
SELECT id, nom, prenom, email, role, actif, created_at 
FROM users 
WHERE role = 'admin';

