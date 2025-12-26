# Guide de Diagnostic pour les Élèves

## Problème : "Rien ne fonctionne quand je me connecte en tant qu'élève"

### Étape 1 : Vérifier la Console du Navigateur

1. Ouvrez les **Outils de développement** (F12)
2. Allez dans l'onglet **Console**
3. Rechargez la page
4. Notez toutes les erreurs en rouge

### Étape 2 : Vérifier les Erreurs Communes

#### Erreur : "Session expirée. Veuillez vous reconnecter."
**Solution :** Déconnectez-vous et reconnectez-vous

#### Erreur : "Profil élève incomplet"
**Solution :** Votre compte utilisateur n'a pas de profil élève associé. 

**Pour corriger :**
```sql
-- Vérifier si vous avez un profil élève
SELECT u.id, u.email, u.role, e.id as eleve_id 
FROM users u 
LEFT JOIN eleves e ON e.user_id = u.id 
WHERE u.email = 'VOTRE_EMAIL';

-- Si eleve_id est NULL, créer le profil :
INSERT INTO eleves (user_id, niveau_etudes, objectifs, matieres_preferees, created_at, updated_at)
SELECT id, 'Secondaire', 'Progresser', JSON_ARRAY('Mathématiques'), NOW(), NOW()
FROM users WHERE email = 'VOTRE_EMAIL' AND role = 'eleve';
```

#### Erreur : "Erreur réseau" ou "Failed to fetch"
**Solution :** Vérifiez que :
1. Le backend Laravel est démarré (`php artisan serve`)
2. L'URL de l'API est correcte dans `.env` (frontend)
3. Le backend écoute sur `http://localhost:8000`

### Étape 3 : Vérifier les Requêtes API

1. Dans les **Outils de développement**, allez dans l'onglet **Réseau** (Network)
2. Rechargez la page
3. Vérifiez les requêtes vers `/api/...`
4. Regardez le statut :
   - **200** = OK
   - **401** = Non authentifié (problème de token)
   - **422** = Erreur de validation
   - **500** = Erreur serveur

### Étape 4 : Vérifier l'Authentification

1. Dans la **Console**, tapez :
```javascript
localStorage.getItem('auth_token')
localStorage.getItem('utilisateurConnecte')
```

2. Si `auth_token` est `null`, vous n'êtes pas connecté
3. Si `utilisateurConnecte` existe, vérifiez qu'il contient votre rôle :
```javascript
JSON.parse(localStorage.getItem('utilisateurConnecte'))
```

### Étape 5 : Tester les Endpoints Manuellement

Ouvrez un terminal et testez :

```bash
# 1. Vérifier que le backend répond
curl http://localhost:8000/api/auth/profile -H "Authorization: Bearer VOTRE_TOKEN"

# 2. Vérifier les sessions
curl http://localhost:8000/api/sessions -H "Authorization: Bearer VOTRE_TOKEN"

# 3. Vérifier les réservations
curl http://localhost:8000/api/reservations -H "Authorization: Bearer VOTRE_TOKEN"
```

### Solutions Rapides

#### 1. Nettoyer le Cache
```bash
# Backend
cd backend
php artisan cache:clear
php artisan config:clear
php artisan route:clear

# Frontend (dans un nouveau terminal)
cd frontend  # ou là où se trouve votre frontend
# Supprimez node_modules/.vite si vous utilisez Vite
```

#### 2. Vérifier les Variables d'Environnement

**Frontend (`src/.env` ou `.env.local`) :**
```env
VITE_API_URL=http://localhost:8000/api
```

**Backend (`backend/.env`) :**
```env
APP_URL=http://localhost:8000
DB_DATABASE=kaydiagueteam
# ... autres variables
```

#### 3. Recréer le Profil Élève (SQL)

Si vous n'avez pas de profil élève :

```sql
-- Pour tous les utilisateurs élèves sans profil
INSERT INTO eleves (user_id, niveau_etudes, objectifs, matieres_preferees, created_at, updated_at)
SELECT id, 'Secondaire', 'Progresser dans mes études', JSON_ARRAY('Mathématiques'), NOW(), NOW()
FROM users 
WHERE role = 'eleve' 
AND id NOT IN (SELECT user_id FROM eleves WHERE user_id IS NOT NULL);
```

### Contact Support

Si rien ne fonctionne après ces vérifications :
1. Copiez toutes les erreurs de la console
2. Faites une capture d'écran de l'onglet Réseau
3. Notez votre email et votre ID utilisateur
4. Contactez l'administrateur







