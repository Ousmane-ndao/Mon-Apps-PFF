# ✅ Étapes Suivantes - Configuration du Projet

## ✅ Étape 1 : Base de Données - TERMINÉE

La base de données `kaydiagueteam` est créée ! ✅

---

## 🔧 Étape 2 : Configuration du Backend Laravel

### 2.1 Aller dans le dossier backend

```bash
cd backend
```

### 2.2 Installer les dépendances PHP

```bash
composer install
```

⏱️ **Temps estimé** : 2-5 minutes

**Si vous rencontrez des erreurs** :
- Vérifiez que PHP >= 8.1 est installé : `php -v`
- Vérifiez que Composer est installé : `composer -v`

### 2.3 Créer le fichier .env

```bash
# Sur Windows PowerShell
New-Item -Path .env -ItemType File

# Sur Linux/Mac
touch .env
```

### 2.4 Configurer le fichier .env

Ouvrir `backend/.env` dans un éditeur de texte et ajouter :

```env
APP_NAME="Kay diague.sn"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaydiagueteam
DB_USERNAME=root
DB_PASSWORD=votre_mot_de_passe_mysql

JWT_SECRET=
JWT_TTL=60

# Orange Money (optionnel pour les tests)
ORANGE_MONEY_API_URL=https://api.orange.com/orange-money-webpay/dev/v1
ORANGE_MONEY_API_KEY=
ORANGE_MONEY_SECRET=

# Wave (optionnel pour les tests)
WAVE_API_URL=https://api.wave.com/v1
WAVE_API_KEY=
WAVE_SECRET=

# Stripe (optionnel pour les tests)
STRIPE_KEY=
STRIPE_SECRET=
STRIPE_WEBHOOK_SECRET=
```

**⚠️ IMPORTANT** : Remplacez `votre_mot_de_passe_mysql` par votre vrai mot de passe MySQL.

### 2.5 Générer la clé d'application Laravel

```bash
php artisan key:generate
```

✅ **Résultat attendu** : `Application key set successfully.`

### 2.6 Générer la clé JWT

```bash
php artisan jwt:secret
```

✅ **Résultat attendu** : `JWT secret created successfully.`

### 2.7 Créer le lien de stockage

```bash
php artisan storage:link
```

✅ **Résultat attendu** : `The [public/storage] link has been connected to [storage/app/public].`

### 2.8 Exécuter les migrations (Créer les tables)

```bash
php artisan migrate
```

✅ **Résultat attendu** :
```
Migration table created successfully.
Migrating: 2024_01_01_000001_create_users_table
Migrated:  2024_01_01_000001_create_users_table
Migrating: 2024_01_01_000002_create_niveaux_scolaires_table
Migrated:  2024_01_01_000002_create_niveaux_scolaires_table
... (toutes les migrations)
```

**Si vous voyez des erreurs** :
- Vérifiez que MySQL est démarré
- Vérifiez les identifiants dans `.env`
- Vérifiez que la base `kaydiagueteam` existe

### 2.9 Vérifier les tables créées

```sql
-- Se connecter à MySQL
mysql -u root -p

-- Utiliser la base
USE kaydiagueteam;

-- Voir les tables créées
SHOW TABLES;
```

✅ **Tables attendues** :
- users
- tuteurs
- eleves
- cours
- sessions
- reservations
- evaluations
- paiements
- ressources
- messages
- niveaux_scolaires
- matieres
- cours_niveaux
- specialites_tuteurs

### 2.10 Démarrer le serveur backend

```bash
php artisan serve
```

✅ **Résultat attendu** :
```
Laravel development server started: http://127.0.0.1:8000
```

🌐 **Backend accessible sur** : http://localhost:8000

**Gardez ce terminal ouvert !**

---

## 🎨 Étape 3 : Configuration du Frontend React

### 3.1 Ouvrir un NOUVEAU terminal

(Le terminal 1 doit continuer à faire tourner `php artisan serve`)

### 3.2 Aller à la racine du projet

```bash
# Depuis le terminal, aller à la racine (sortir de backend)
cd ..
```

### 3.3 Installer les dépendances Node.js

```bash
npm install
```

⏱️ **Temps estimé** : 2-5 minutes

### 3.4 Créer le fichier .env

```bash
# Sur Windows PowerShell
New-Item -Path .env -ItemType File

# Sur Linux/Mac
touch .env
```

### 3.5 Configurer le fichier .env

Ouvrir `.env` (à la racine) et ajouter :

```env
# URL de l'API Laravel Backend
VITE_API_URL=http://localhost:8000/api

# Variables d'environnement pour le frontend
VITE_APP_NAME="Kay diague.sn"
VITE_APP_URL=http://localhost:5173
```

### 3.6 Démarrer le serveur frontend

```bash
npm run dev
```

✅ **Résultat attendu** :
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

🌐 **Frontend accessible sur** : http://localhost:5173

**Gardez ce terminal ouvert aussi !**

---

## ✅ Étape 4 : Vérifier que Tout Fonctionne

### 4.1 Vérifier le Backend

Ouvrir dans le navigateur : http://localhost:8000

**Résultat attendu** : Page Laravel ou erreur 404 (normal, pas de route web)

### 4.2 Tester l'API Backend

Ouvrir dans le navigateur ou avec curl :

```
http://localhost:8000/api/auth/login
```

Ou dans un terminal (3ème terminal) :

```bash
curl http://localhost:8000/api/auth/login -X POST -H "Content-Type: application/json" -H "Accept: application/json" -d "{\"email\":\"test@test.com\",\"password\":\"test\"}"
```

**Résultat attendu** :
```json
{"success":false,"message":"Identifiants invalides"}
```

✅ Si vous voyez cette réponse, l'API fonctionne !

### 4.3 Vérifier le Frontend

Ouvrir dans le navigateur : http://localhost:5173

**Résultat attendu** :
- L'application React se charge
- Pas d'erreurs dans la console (F12)

---

## 🧪 Étape 5 : Tester l'Application

### 5.1 Tester l'Inscription

1. Aller sur http://localhost:5173
2. Cliquer sur "Créer un compte"
3. Choisir "Tuteur" ou "Élève"
4. Remplir le formulaire :
   - Prénom : `Test`
   - Nom : `User`
   - Email : `test@kaydiague.sn`
   - Mot de passe : `password123`
   - Confirmer mot de passe : `password123`
   - (Pour tuteur) Spécialités : Sélectionner quelques matières
   - (Pour élève) Niveau d'études : Sélectionner un niveau
5. Cliquer sur "Créer mon compte"

**Vérifications** :
- ✅ Pas d'erreur dans la console (F12)
- ✅ Redirection ou message de succès
- ✅ Vérifier dans MySQL :

```sql
USE kaydiagueteam;
SELECT * FROM users;
SELECT * FROM tuteurs;  -- Si vous avez créé un tuteur
SELECT * FROM eleves;   -- Si vous avez créé un élève
```

✅ Si vous voyez les données, l'inscription fonctionne !

### 5.2 Tester la Connexion

1. Sur http://localhost:5173
2. Utiliser les identifiants créés :
   - Email : `test@kaydiague.sn`
   - Mot de passe : `password123`
3. Cliquer sur "Se Connecter"

**Vérifications** :
- ✅ Connexion réussie
- ✅ Redirection vers le tableau de bord
- ✅ Vérifier le token dans localStorage (F12 → Application → Local Storage → `auth_token`)

✅ Si le token est présent, la connexion fonctionne !

---

## 📊 Checklist de Vérification

### Backend
- [ ] `composer install` exécuté sans erreur
- [ ] Fichier `.env` créé et configuré
- [ ] `DB_DATABASE=kaydiagueteam` dans `.env`
- [ ] `php artisan key:generate` exécuté
- [ ] `php artisan jwt:secret` exécuté
- [ ] `php artisan migrate` exécuté avec succès
- [ ] Toutes les tables créées dans MySQL
- [ ] `php artisan serve` démarre sans erreur
- [ ] Backend accessible sur http://localhost:8000

### Frontend
- [ ] `npm install` exécuté sans erreur
- [ ] Fichier `.env` créé et configuré
- [ ] `VITE_API_URL=http://localhost:8000/api` dans `.env`
- [ ] `npm run dev` démarre sans erreur
- [ ] Frontend accessible sur http://localhost:5173

### Tests
- [ ] API backend répond correctement
- [ ] Frontend se charge sans erreurs
- [ ] Formulaire d'inscription fonctionne
- [ ] Utilisateur créé dans MySQL
- [ ] Connexion fonctionne
- [ ] Token JWT stocké dans localStorage

---

## 🆘 En Cas de Problème

### Erreur MySQL
- Vérifier que MySQL est démarré
- Vérifier les identifiants dans `backend/.env`
- Vérifier que la base `kaydiagueteam` existe

### Erreur Port 8000
```bash
php artisan serve --port=8001
# Mettre à jour VITE_API_URL dans .env frontend
```

### Erreur Port 5173
Le serveur Vite trouvera automatiquement un port libre.

### Erreur CORS
Vérifier `backend/config/cors.php` permet `http://localhost:5173`

---

## ✅ Prochaines Étapes

Une fois tout fonctionnel :

1. ✅ Tester l'inscription et la connexion
2. ✅ Explorer les différentes fonctionnalités
3. ✅ Tester les autres endpoints API
4. ✅ Commencer le développement de nouvelles fonctionnalités

---

**Le projet est maintenant prêt à être utilisé ! 🎉**

**Serveurs à garder ouverts** :
- Terminal 1 : `php artisan serve` (Backend)
- Terminal 2 : `npm run dev` (Frontend)

