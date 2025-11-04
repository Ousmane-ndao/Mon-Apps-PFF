# Comment se connecter comme Tuteur

## Méthode 1 : Créer un nouveau compte tuteur (Recommandé)

### Étapes à suivre :

1. **Ouvrez l'application** dans votre navigateur (http://localhost:5173)

2. **Cliquez sur "S'inscrire"** ou **"Créer un compte"**

3. **Étape 1 : Choisir le type de profil**
   - Sélectionnez **"Tuteur"** 
   - Cliquez sur **"Continuer"**

4. **Étape 2 : Informations personnelles**
   - **Prénom** : Entrez votre prénom (ex: "Aminata")
   - **Nom** : Entrez votre nom (ex: "Diop")
   - **Email** : Entrez votre email (ex: "tuteur@example.com")
   - **Téléphone** : (Optionnel) Entrez votre numéro de téléphone
   - Cliquez sur **"Continuer"**

5. **Étape 3 : Sécurité et préférences**
   - **Mot de passe** : Créez un mot de passe (minimum 6 caractères)
   - **Confirmer le mot de passe** : Confirmez votre mot de passe
   - **Spécialités** : Sélectionnez au moins une matière (ex: Mathématiques, Physique)
   - **Expérience** : (Optionnel) Décrivez votre expérience d'enseignement
   - Cliquez sur **"Créer mon compte"**

6. **Connexion automatique**
   - Après l'inscription, vous serez automatiquement connecté comme tuteur
   - Vous aurez accès au tableau de bord tuteur avec toutes les fonctionnalités

---

## Méthode 2 : Se connecter avec un compte tuteur existant

### Étapes à suivre :

1. **Ouvrez l'application** dans votre navigateur

2. **Cliquez sur "Se connecter"**

3. **Entrez vos identifiants**
   - **Email** : L'email utilisé lors de l'inscription
   - **Mot de passe** : Votre mot de passe

4. **Cliquez sur "Se connecter"**

5. **Vous serez redirigé vers le tableau de bord tuteur**

---

## Méthode 3 : Créer un tuteur de test via SQL (Pour les développeurs)

Si vous voulez créer rapidement un compte tuteur de test directement dans la base de données :

### Script SQL :

```sql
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

-- Associer des spécialités (matières) au tuteur
-- D'abord, récupérer les IDs des matières
SET @math_id = (SELECT id FROM matieres WHERE nom = 'Mathématiques' LIMIT 1);
SET @physique_id = (SELECT id FROM matieres WHERE nom = 'Physique' LIMIT 1);
SET @tuteur_id = LAST_INSERT_ID();

-- Associer les matières au tuteur
INSERT INTO specialites_tuteurs (tuteur_id, matiere_id, tarif_horaire, niveau_expertise, created_at, updated_at)
VALUES 
    (@tuteur_id, @math_id, 7500.00, 'expert', NOW(), NOW()),
    (@tuteur_id, @physique_id, 8000.00, 'expert', NOW(), NOW())
ON DUPLICATE KEY UPDATE updated_at = NOW();
```

### Utiliser le script :

1. **Ouvrez MySQL** ou un client MySQL (phpMyAdmin, MySQL Workbench, etc.)

2. **Sélectionnez la base de données** :
   ```sql
   USE kaydiagueteam;
   ```

3. **Exécutez le script SQL** ci-dessus

4. **Connectez-vous** avec :
   - **Email** : `tuteur@test.com`
   - **Mot de passe** : `password`

---

## Vérification

Pour vérifier que vous êtes bien connecté comme tuteur :

1. **Vérifiez le tableau de bord** : Vous devriez voir le tableau de bord spécifique aux tuteurs
2. **Vérifiez le menu** : Vous devriez voir les options suivantes dans le menu :
   - Tableau de Bord
   - Planning
   - Mes Cours
   - Mes Élèves
   - Messages
   - Mes Revenus
   - Statistiques et Analytics
   - Toutes les Sessions
   - Niveaux Scolaires
   - Paramètres

3. **Vérifiez dans la console du navigateur** :
   ```javascript
   // Ouvrez la console (F12) et tapez :
   console.log('Utilisateur:', JSON.parse(localStorage.getItem('utilisateurConnecte')));
   // Vous devriez voir : role: "tuteur"
   ```

---

## Fonctionnalités disponibles pour les tuteurs

Une fois connecté comme tuteur, vous pouvez :

- ✅ **Créer et gérer vos cours**
- ✅ **Programmer des sessions de tutorat**
- ✅ **Voir vos élèves et leurs progressions**
- ✅ **Gérer vos revenus et finances**
- ✅ **Recevoir des messages des élèves**
- ✅ **Consulter vos statistiques**
- ✅ **Gérer votre planning**
- ✅ **Créer et gérer des ressources pédagogiques**

---

## Problèmes courants

### "Email déjà utilisé"
- L'email existe déjà dans la base de données
- **Solution** : Utilisez un autre email ou connectez-vous avec cet email

### "Mot de passe incorrect"
- Vérifiez que vous avez entré le bon mot de passe
- **Solution** : Utilisez le bouton "Mot de passe oublié" (si disponible) ou réinitialisez votre mot de passe

### "Compte non vérifié"
- Pour les comptes créés via SQL, vous pouvez être non vérifié
- **Solution** : Mettez `verifie = 1` dans la table `tuteurs` pour votre compte

### Le menu ne s'affiche pas correctement
- **Solution** : Videz le cache du navigateur et reconnectez-vous

---

## Besoin d'aide ?

Si vous rencontrez des problèmes :
1. Vérifiez que le backend est démarré (http://localhost:8000)
2. Vérifiez que le frontend est démarré (http://localhost:5173)
3. Vérifiez les erreurs dans la console du navigateur (F12)
4. Vérifiez les logs du backend Laravel

