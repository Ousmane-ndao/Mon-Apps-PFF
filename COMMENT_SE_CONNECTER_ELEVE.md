# Comment se connecter comme Élève

## Méthode 1 : Créer un nouveau compte élève (Recommandé)

### Étapes à suivre :

1. **Ouvrez l'application** dans votre navigateur (http://localhost:5173)

2. **Cliquez sur "S'inscrire"** ou **"Créer un compte"**

3. **Étape 1 : Choisir le type de profil**
   - Sélectionnez **"Élève"** 
   - Cliquez sur **"Continuer"**

4. **Étape 2 : Informations personnelles**
   - **Prénom** : Entrez votre prénom (ex: "Moussa")
   - **Nom** : Entrez votre nom (ex: "Kane")
   - **Email** : Entrez votre email (ex: "eleve@example.com")
   - **Téléphone** : (Optionnel) Entrez votre numéro de téléphone
   - Cliquez sur **"Continuer"**

5. **Étape 3 : Sécurité et préférences**
   - **Mot de passe** : Créez un mot de passe (minimum 6 caractères)
   - **Confirmer le mot de passe** : Confirmez votre mot de passe
   - **Niveau d'études** : Sélectionnez votre niveau (Primaire, Collège, Lycée, Université, etc.)
   - **Objectifs d'apprentissage** : (Optionnel) Décrivez vos objectifs d'apprentissage
   - Cliquez sur **"Créer mon compte"**

6. **Connexion automatique**
   - Après l'inscription, vous serez automatiquement connecté comme élève
   - Vous aurez accès au tableau de bord élève avec toutes les fonctionnalités

---

## Méthode 2 : Se connecter avec un compte élève existant

### Étapes à suivre :

1. **Ouvrez l'application** dans votre navigateur

2. **Cliquez sur "Se connecter"**

3. **Entrez vos identifiants**
   - **Email** : L'email utilisé lors de l'inscription
   - **Mot de passe** : Votre mot de passe

4. **Cliquez sur "Se connecter"**

5. **Vous serez redirigé vers le tableau de bord élève**

---

## Méthode 3 : Créer un élève de test via SQL (Pour les développeurs)

Si vous voulez créer rapidement un compte élève de test directement dans la base de données :

### Script SQL :

```sql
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
```

### Utiliser le script :

1. **Ouvrez MySQL** ou un client MySQL (phpMyAdmin, MySQL Workbench, etc.)

2. **Sélectionnez la base de données** :
   ```sql
   USE kaydiagueteam;
   ```

3. **Exécutez le script SQL** ci-dessus

4. **Connectez-vous** avec :
   - **Email** : `eleve@test.com`
   - **Mot de passe** : `password`

---

## Vérification

Pour vérifier que vous êtes bien connecté comme élève :

1. **Vérifiez le tableau de bord** : Vous devriez voir le tableau de bord spécifique aux élèves
2. **Vérifiez le menu** : Vous devriez voir les options suivantes dans le menu :
   - Tableau de Bord
   - Rechercher des Tuteurs
   - Mes Cours
   - Mes Sessions
   - Réserver une Session
   - Messages
   - Mes Évaluations
   - Abonnement
   - Paramètres

3. **Vérifiez dans la console du navigateur** :
   ```javascript
   // Ouvrez la console (F12) et tapez :
   console.log('Utilisateur:', JSON.parse(localStorage.getItem('utilisateurConnecte')));
   // Vous devriez voir : role: "eleve"
   ```

---

## Fonctionnalités disponibles pour les élèves

Une fois connecté comme élève, vous pouvez :

- ✅ **Rechercher et découvrir des tuteurs qualifiés**
- ✅ **Réserver des sessions de tutorat**
- ✅ **Suivre vos cours et sessions programmées**
- ✅ **Communiquer avec vos tuteurs via la messagerie**
- ✅ **Évaluer vos tuteurs après les sessions**
- ✅ **Consulter votre progression et statistiques**
- ✅ **Gérer votre abonnement**
- ✅ **Accéder aux ressources pédagogiques**

---

## Différences entre Tuteur et Élève

| Fonctionnalité | Tuteur | Élève |
|----------------|--------|-------|
| **Tableau de bord** | Statistiques de revenus, sessions programmées | Sessions réservées, progression |
| **Recherche** | ❌ | ✅ Recherche de tuteurs |
| **Création de cours** | ✅ | ❌ |
| **Gestion des revenus** | ✅ | ❌ |
| **Réservation de sessions** | ❌ | ✅ |
| **Évaluation** | ❌ | ✅ Évaluer les tuteurs |
| **Gestion des élèves** | ✅ Voir mes élèves | ❌ |
| **Planning** | ✅ Programmer sessions | ✅ Voir sessions réservées |

---

## Problèmes courants

### "Email déjà utilisé"
- L'email existe déjà dans la base de données
- **Solution** : Utilisez un autre email ou connectez-vous avec cet email

### "Mot de passe incorrect"
- Vérifiez que vous avez entré le bon mot de passe
- **Solution** : Utilisez le bouton "Mot de passe oublié" (si disponible) ou réinitialisez votre mot de passe

### "Compte inactif"
- Le compte peut être désactivé
- **Solution** : Vérifiez que `actif = 1` dans la table `users` pour votre compte

### Le menu ne s'affiche pas correctement
- **Solution** : Videz le cache du navigateur et reconnectez-vous

### Impossible de réserver une session
- **Solution** : Assurez-vous d'être bien connecté comme élève et que le tuteur a des sessions disponibles

---

## Réservation d'une session (Guide rapide)

Une fois connecté comme élève :

1. **Allez dans "Rechercher des Tuteurs"** ou **"Réserver une Session"**

2. **Choisissez un tuteur** :
   - Parcourez la liste des tuteurs disponibles
   - Utilisez les filtres (matière, niveau, tarif, note)
   - Cliquez sur **"Réserver"** sur la carte d'un tuteur

3. **Sélectionnez un créneau** :
   - Choisissez une date et une heure disponible
   - Vérifiez les détails (durée, prix, matière)

4. **Confirmez la réservation** :
   - Ajoutez des notes si nécessaire
   - Confirmez la réservation

5. **Attendez la confirmation du tuteur** :
   - Le tuteur recevra une notification
   - Une fois confirmée, la session apparaîtra dans "Mes Sessions"

---

## Messagerie avec les tuteurs

Pour communiquer avec vos tuteurs :

1. **Allez dans "Messages"** dans le menu

2. **Sélectionnez un tuteur** dans la liste des conversations

3. **Envoyez un message** :
   - Tapez votre message
   - Appuyez sur "Entrée" ou cliquez sur l'icône d'envoi

4. **Vous pouvez aussi** :
   - Cliquer sur le bouton "Message" sur la carte d'un tuteur dans la recherche
   - Cela ouvrira directement la conversation avec ce tuteur

---

## Besoin d'aide ?

Si vous rencontrez des problèmes :

1. **Vérifiez que le backend est démarré** (http://localhost:8000)
2. **Vérifiez que le frontend est démarré** (http://localhost:5173)
3. **Vérifiez les erreurs dans la console du navigateur** (F12)
4. **Vérifiez les logs du backend Laravel**

### Commandes utiles pour déboguer :

```javascript
// Dans la console du navigateur (F12)
// Vérifier le token
localStorage.getItem('auth_token')

// Vérifier l'utilisateur connecté
JSON.parse(localStorage.getItem('utilisateurConnecte'))

// Tester l'API
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('auth_token'),
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Profil:', data))
```

---

## Exemples de comptes de test

### Compte élève standard
- **Email** : `eleve@test.com`
- **Mot de passe** : `password`
- **Niveau** : Lycée
- **Matières préférées** : Mathématiques, Physique, Chimie

### Compte élève universitaire
- **Email** : `etudiant@test.com`
- **Mot de passe** : `password`
- **Niveau** : Université
- **Matières préférées** : Mathématiques, Physique

---

## Transition Tuteur ↔ Élève

**Note importante** : Un compte ne peut avoir qu'un seul rôle (tuteur OU élève). 

Si vous voulez tester les deux rôles :
- Créez deux comptes différents avec des emails différents
- Ou modifiez le rôle dans la base de données :
  ```sql
  UPDATE users SET role = 'eleve' WHERE email = 'votre@email.com';
  UPDATE users SET role = 'tuteur' WHERE email = 'votre@email.com';
  ```

---

Bon apprentissage ! 📚✨

