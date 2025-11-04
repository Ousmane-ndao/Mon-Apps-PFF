# 🚀 Guide d'Exécution du Projet Kay diague.sn

## 📋 Prérequis

### Logiciels nécessaires :
- ✅ **PHP >= 8.1** 
- ✅ **Composer** (gestionnaire de dépendances PHP)
- ✅ **MySQL >= 8.0**
- ✅ **Node.js >= 16.x** et **NPM**
- ✅ **Git** (optionnel)

---

## 🗄️ Étape 1 : Configuration de la Base de Données MySQL

### 1.1 Créer la base de données

```sql
-- Ouvrir MySQL (via terminal ou phpMyAdmin)
mysql -u root -p

-- Créer la base de données
CREATE DATABASE kaydiagueteam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Vérifier que la base est créée
SHOW DATABASES;
```

### 1.2 Noter les informations de connexion

Notez vos identifiants MySQL :
- **Host** : `127.0.0.1` (ou `localhost`)
- **Port** : `3306` (par défaut)
- **Database** : `kaydiague`
- **Username** : `root` (ou votre utilisateur MySQL)
- **Password** : (votre mot de passe MySQL)

---

## ⚙️ Étape 2 : Configuration du Backend Laravel

### 2.1 Aller dans le dossier backend

```bash
cd backend
```

### 2.2 Installer les dépendances PHP

```bash
composer install
```

⏱️ **Temps estimé** : 2-5 minutes

### 2.3 Configurer l'environnement

```bash
# Copier le fichier .env.example vers .env
cp .env.example .env

# Sur Windows :
copy .env.example .env
```

### 2.4 Configurer le fichier .env

Ouvrir `backend/.env` et modifier les valeurs suivantes :

```env
APP_NAME="Kay diague.sn"
APP_ENV=local
APP_DEBUG=true
APP_URL=http://localhost:8000

# Base de données MySQL
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaydiagueteam
DB_USERNAME=root
DB_PASSWORD=votre_mot_de_passe_mysql

# JWT Configuration
JWT_SECRET=(sera généré automatiquement)
JWT_TTL=60

# Orange Money (optionnel pour les tests)
ORANGE_MONEY_API_KEY=
ORANGE_MONEY_SECRET=

# Wave (optionnel pour les tests)
WAVE_API_KEY=
WAVE_SECRET=
```

### 2.5 Générer la clé d'application

```bash
php artisan key:generate
```

### 2.6 Générer la clé JWT

```bash
php artisan jwt:secret
```

### 2.7 Créer le lien de stockage

```bash
php artisan storage:link
```

### 2.8 Exécuter les migrations

```bash
# Créer toutes les tables dans MySQL
php artisan migrate
```

✅ **Résultat attendu** : "Migration completed successfully"

Si vous voyez des erreurs, vérifiez :
- La base de données est créée
- Les identifiants MySQL dans `.env` sont corrects
- MySQL est démarré

### 2.9 (Optionnel) Charger des données de test

```bash
# Si vous avez un seeder
php artisan db:seed
```

---

## 🎨 Étape 3 : Configuration du Frontend React

### 3.1 Retourner à la racine du projet

```bash
# Depuis backend/, retourner à la racine
cd ..
```

### 3.2 Installer les dépendances Node.js

```bash
npm install
```

⏱️ **Temps estimé** : 2-5 minutes

### 3.3 Configurer l'environnement frontend

```bash
# Créer le fichier .env
cp .env.example .env

# Sur Windows :
copy .env.example .env
```

### 3.4 Configurer le fichier .env

Ouvrir `.env` (à la racine) et vérifier :

```env
# URL de l'API Laravel Backend
VITE_API_URL=http://localhost:8000/api

# Variables d'environnement pour le frontend
VITE_APP_NAME="Kay diague.sn"
VITE_APP_URL=http://localhost:5173
```

✅ **Important** : `VITE_API_URL` doit pointer vers votre backend Laravel.

---

## 🚀 Étape 4 : Démarrer les Serveurs

### 4.1 Démarrer le Backend Laravel

**Terminal 1** :
```bash
cd backend
php artisan serve
```

✅ **Résultat attendu** :
```
Laravel development server started: http://127.0.0.1:8000
```

🌐 **Backend accessible** : http://localhost:8000

### 4.2 Démarrer le Frontend React

**Terminal 2** (nouveau terminal) :
```bash
# Depuis la racine du projet
npm run dev
```

✅ **Résultat attendu** :
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

🌐 **Frontend accessible** : http://localhost:5173

---

## ✅ Étape 5 : Vérifier que tout fonctionne

### 5.1 Vérifier le Backend

Ouvrir dans le navigateur : http://localhost:8000

**Résultat attendu** :
- Soit une page Laravel par défaut
- Soit une erreur 404 (normal, pas de route web)

### 5.2 Vérifier l'API Backend

Tester un endpoint :
```bash
# Test de l'endpoint login (sans authentification)
curl http://localhost:8000/api/auth/login \
  -X POST \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{"email":"test@test.com","password":"test"}'
```

**Résultat attendu** : 
```json
{
  "success": false,
  "message": "Identifiants invalides"
}
```

✅ Si vous voyez cette réponse, l'API fonctionne !

### 5.3 Vérifier le Frontend

Ouvrir dans le navigateur : http://localhost:5173

**Résultat attendu** :
- L'application React se charge
- Pas d'erreurs dans la console du navigateur (F12)

---

## 🧪 Étape 6 : Tester l'Application

### 6.1 Tester l'Inscription

1. Aller sur http://localhost:5173
2. Cliquer sur "Créer un compte"
3. Choisir "Tuteur" ou "Élève"
4. Remplir le formulaire :
   - Prénom : `Test`
   - Nom : `User`
   - Email : `test@kaydiague.sn`
   - Mot de passe : `password123`
   - Confirmer mot de passe : `password123`
5. Cliquer sur "Créer mon compte"

**Vérifications** :
- ✅ Le formulaire s'envoie
- ✅ Pas d'erreur dans la console (F12)
- ✅ Redirection ou message de succès

### 6.2 Vérifier dans la Base de Données

```sql
-- Se connecter à MySQL
mysql -u root -p

-- Utiliser la base de données
USE kaydiagueteam;

-- Vérifier que l'utilisateur a été créé
SELECT * FROM users;

-- Vérifier le profil tuteur/élève
SELECT * FROM tuteurs;
SELECT * FROM eleves;
```

✅ Si les données sont présentes, l'inscription fonctionne !

### 6.3 Tester la Connexion

1. Aller sur http://localhost:5173
2. Utiliser les identifiants créés :
   - Email : `test@kaydiague.sn`
   - Mot de passe : `password123`
3. Cliquer sur "Se Connecter"

**Vérifications** :
- ✅ Connexion réussie
- ✅ Redirection vers le tableau de bord
- ✅ Token stocké dans localStorage (F12 → Application → Local Storage)

### 6.4 Vérifier le Token JWT

Dans la console du navigateur (F12) :
```javascript
// Vérifier que le token est stocké
localStorage.getItem('auth_token')

// Devrait retourner quelque chose comme :
// "eyJ0eXAiOiJKV1QiLCJhbGc..."
```

✅ Si un token est présent, l'authentification fonctionne !

---

## 🔍 Vérification des Erreurs

### Problème : Port 8000 déjà utilisé

**Solution** :
```bash
# Utiliser un autre port
php artisan serve --port=8001

# Mettre à jour VITE_API_URL dans .env frontend :
# VITE_API_URL=http://localhost:8001/api
```

### Problème : Port 5173 déjà utilisé

**Solution** :
```bash
# Vite trouvera automatiquement un port libre
# Ou spécifier un port :
npm run dev -- --port 3000
```

### Problème : Erreur de connexion MySQL

**Solutions** :
1. Vérifier que MySQL est démarré :
   ```bash
   # Sur Windows
   # Vérifier dans Services ou démarrer MySQL
   
   # Sur Linux/Mac
   sudo systemctl start mysql
   # ou
   sudo service mysql start
   ```

2. Vérifier les identifiants dans `backend/.env`

3. Tester la connexion :
   ```bash
   mysql -u root -p
   ```

### Problème : Erreur "Class not found"

**Solution** :
```bash
cd backend
composer dump-autoload
```

### Problème : Erreur CORS

**Solution** : Vérifier que `backend/config/cors.php` permet l'origine frontend :
```php
'allowed_origins' => ['http://localhost:5173', 'http://localhost:3000'],
```

---

## 📊 Checklist de Vérification

Avant de commencer :
- [ ] PHP >= 8.1 installé
- [ ] Composer installé
- [ ] MySQL installé et démarré
- [ ] Node.js >= 16.x installé
- [ ] Base de données `kaydiagueteam` créée

Backend :
- [ ] `composer install` exécuté
- [ ] Fichier `.env` configuré
- [ ] `php artisan key:generate` exécuté
- [ ] `php artisan jwt:secret` exécuté
- [ ] `php artisan migrate` exécuté
- [ ] `php artisan serve` démarre sans erreur

Frontend :
- [ ] `npm install` exécuté
- [ ] Fichier `.env` configuré
- [ ] `npm run dev` démarre sans erreur

Test :
- [ ] Backend accessible sur http://localhost:8000
- [ ] Frontend accessible sur http://localhost:5173
- [ ] Formulaire d'inscription fonctionne
- [ ] Connexion fonctionne
- [ ] Token JWT stocké dans localStorage

---

## 🎯 Commandes Rapides (Résumé)

```bash
# 1. Backend
cd backend
composer install
cp .env.example .env
# Éditer .env avec vos identifiants MySQL
php artisan key:generate
php artisan jwt:secret
php artisan migrate
php artisan serve

# 2. Frontend (nouveau terminal)
cd ..  # Retour à la racine
npm install
cp .env.example .env
# Vérifier VITE_API_URL=http://localhost:8000/api
npm run dev

# 3. Tester
# Ouvrir http://localhost:5173 dans le navigateur
```

---

## 🆘 Support

Si vous rencontrez des problèmes :

1. **Vérifier les logs** :
   - Backend : `backend/storage/logs/laravel.log`
   - Frontend : Console du navigateur (F12)

2. **Vérifier la documentation** :
   - Backend : `backend/README.md`
   - Architecture : `ARCHITECTURE_LARAVEL.md`

3. **Vérifier les rapports** :
   - `RAPPORT_VERIFICATION_BACKEND_FRONTEND.md`
   - `CORRECTIONS_APPLIQUEES.md`

---

## ✅ Résultat Final Attendu

Quand tout fonctionne :
- ✅ Backend Laravel sur http://localhost:8000
- ✅ Frontend React sur http://localhost:5173
- ✅ Inscription fonctionnelle
- ✅ Connexion fonctionnelle
- ✅ API répond correctement
- ✅ Pas d'erreurs dans les consoles

**Le projet est prêt pour le développement ! 🎉**

