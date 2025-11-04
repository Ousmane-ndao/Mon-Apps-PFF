# 🚀 Comment Exécuter le Projet Kay diague.sn

## 📋 Guide Rapide d'Exécution

---

## ⚡ Démarrage Rapide (5 minutes)

### 1️⃣ Préparer la Base de Données MySQL

```bash
# Se connecter à MySQL
mysql -u root -p

# Créer la base de données
CREATE DATABASE kaydiagueteam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Quitter MySQL
exit;
```

### 2️⃣ Configurer et Démarrer le Backend

```bash
# Aller dans le dossier backend
cd backend

# Installer les dépendances PHP
composer install

# Créer le fichier .env (si Laravel n'a pas de .env.example, créer manuellement)
# Sur Windows PowerShell :
New-Item -Path .env -ItemType File

# Configurer .env (ouvrir .env et modifier) :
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

JWT_SECRET=(sera généré)
JWT_TTL=60

# Générer les clés
php artisan key:generate
php artisan jwt:secret

# Créer le lien de stockage
php artisan storage:link

# Créer les tables dans MySQL
php artisan migrate

# Démarrer le serveur backend
php artisan serve
```

✅ **Backend démarré sur** : http://localhost:8000

### 3️⃣ Configurer et Démarrer le Frontend

**Ouvrir un NOUVEAU terminal** :

```bash
# Retourner à la racine du projet
cd ..

# Installer les dépendances Node.js
npm install

# Créer le fichier .env
# Sur Windows PowerShell :
New-Item -Path .env -ItemType File

# Configurer .env (ouvrir .env et ajouter) :
VITE_API_URL=http://localhost:8000/api
VITE_APP_NAME="Kay diague.sn"
VITE_APP_URL=http://localhost:5173

# Démarrer le serveur frontend
npm run dev
```

✅ **Frontend démarré sur** : http://localhost:5173

---

## 🧪 Tester que Tout Fonctionne

### Test 1 : Vérifier le Backend

Ouvrir dans le navigateur : http://localhost:8000

**Résultat attendu** : Page Laravel ou erreur 404 (normal, pas de route web)

### Test 2 : Vérifier l'API

```bash
# Tester l'endpoint auth (dans un nouveau terminal)
curl http://localhost:8000/api/auth/login -X POST -H "Content-Type: application/json" -d "{\"email\":\"test@test.com\",\"password\":\"test\"}"
```

**Résultat attendu** :
```json
{"success":false,"message":"Identifiants invalides"}
```

✅ Si vous voyez cette réponse, l'API fonctionne !

### Test 3 : Vérifier le Frontend

Ouvrir dans le navigateur : http://localhost:5173

**Résultat attendu** :
- L'application React se charge
- Pas d'erreurs dans la console (F12)

### Test 4 : Tester l'Inscription

1. Sur http://localhost:5173
2. Cliquer sur "Créer un compte"
3. Choisir "Tuteur" ou "Élève"
4. Remplir :
   - Prénom : `Test`
   - Nom : `User`
   - Email : `test@kaydiague.sn`
   - Mot de passe : `password123`
   - Confirmer : `password123`
5. Cliquer sur "Créer mon compte"

**Vérification** :
```sql
-- Se connecter à MySQL
mysql -u root -p

-- Vérifier que l'utilisateur a été créé
USE kaydiagueteam;
SELECT * FROM users;
```

✅ Si vous voyez l'utilisateur créé, l'inscription fonctionne !

### Test 5 : Tester la Connexion

1. Sur http://localhost:5173
2. Utiliser :
   - Email : `test@kaydiague.sn`
   - Mot de passe : `password123`
3. Cliquer sur "Se Connecter"

**Vérification** :
- Ouvrir la console du navigateur (F12)
- Aller dans "Application" → "Local Storage"
- Vérifier que `auth_token` existe

✅ Si le token existe, la connexion fonctionne !

---

## 🔧 Problèmes Courants et Solutions

### ❌ Erreur : "Port 8000 already in use"

**Solution** :
```bash
php artisan serve --port=8001
# Puis modifier VITE_API_URL dans .env frontend : http://localhost:8001/api
```

### ❌ Erreur : "Could not find driver" (MySQL)

**Solution** :
```bash
# Installer l'extension MySQL pour PHP
# Sur Windows : Dans php.ini, décommenter extension=mysqli et extension=pdo_mysql
# Sur Linux : sudo apt-get install php-mysql
# Sur Mac : brew install php-mysql
```

### ❌ Erreur : "SQLSTATE[HY000] [1045] Access denied"

**Solution** :
- Vérifier les identifiants MySQL dans `backend/.env`
- Vérifier que MySQL est démarré
- Vérifier que l'utilisateur MySQL a les droits

### ❌ Erreur : "Class 'App\Http\Controllers\AdminController' not found"

**Solution** :
```bash
cd backend
composer dump-autoload
```

### ❌ Erreur CORS dans le navigateur

**Solution** : Vérifier `backend/config/cors.php` :
```php
'allowed_origins' => ['http://localhost:5173', 'http://localhost:3000'],
```

### ❌ Frontend ne se connecte pas au backend

**Vérifier** :
1. Backend est démarré (http://localhost:8000 accessible)
2. `VITE_API_URL` dans `.env` frontend est correct
3. Redémarrer le frontend après modification de `.env`

---

## 📊 Checklist Complète

### Avant de commencer :
- [ ] PHP >= 8.1 installé (`php -v`)
- [ ] Composer installé (`composer -v`)
- [ ] MySQL installé et démarré
- [ ] Node.js >= 16.x installé (`node -v`)
- [ ] Base de données `kaydiagueteam` créée

### Backend :
- [ ] `composer install` exécuté
- [ ] Fichier `.env` créé et configuré
- [ ] `php artisan key:generate` exécuté
- [ ] `php artisan jwt:secret` exécuté
- [ ] `php artisan migrate` exécuté avec succès
- [ ] `php artisan serve` démarre sans erreur

### Frontend :
- [ ] `npm install` exécuté
- [ ] Fichier `.env` créé et configuré
- [ ] `VITE_API_URL` pointe vers le backend
- [ ] `npm run dev` démarre sans erreur

### Tests :
- [ ] Backend accessible sur http://localhost:8000
- [ ] Frontend accessible sur http://localhost:5173
- [ ] Test API retourne une réponse JSON
- [ ] Formulaire d'inscription fonctionne
- [ ] Utilisateur créé dans MySQL
- [ ] Connexion fonctionne
- [ ] Token JWT stocké dans localStorage

---

## 🎯 Commandes Essentielles

```bash
# === BACKEND ===

# Installer dépendances
cd backend
composer install

# Configuration
cp .env.example .env  # Ou créer .env manuellement
# Éditer .env avec vos identifiants MySQL

# Générer clés
php artisan key:generate
php artisan jwt:secret

# Migrations
php artisan migrate

# Démarrer
php artisan serve

# === FRONTEND ===

# Dans un nouveau terminal, depuis la racine
npm install
cp .env.example .env  # Ou créer .env manuellement
# Vérifier VITE_API_URL=http://localhost:8000/api

# Démarrer
npm run dev
```

---

## ✅ Résultat Final Attendu

Quand tout fonctionne :
- ✅ Terminal 1 : Backend Laravel sur http://localhost:8000
- ✅ Terminal 2 : Frontend React sur http://localhost:5173
- ✅ Navigateur : Application accessible sur http://localhost:5173
- ✅ Inscription : Fonctionnelle et crée des utilisateurs en MySQL
- ✅ Connexion : Fonctionnelle et stocke le token JWT
- ✅ Console navigateur : Pas d'erreurs CORS ou autres

---

## 📚 Documentation Supplémentaire

- **Guide détaillé** : `GUIDE_EXECUTION_PROJET.md`
- **Architecture Backend** : `backend/README.md`
- **Rapport de vérification** : `RAPPORT_VERIFICATION_BACKEND_FRONTEND.md`
- **Corrections** : `CORRECTIONS_APPLIQUEES.md`

---

## 🆘 Besoin d'Aide ?

Si vous rencontrez des problèmes :

1. **Vérifier les logs** :
   - Backend : `backend/storage/logs/laravel.log`
   - Frontend : Console du navigateur (F12)

2. **Vérifier la configuration** :
   - `backend/.env` : Identifiants MySQL corrects
   - `.env` (racine) : `VITE_API_URL` correct

3. **Relancer les serveurs** :
   ```bash
   # Backend
   php artisan serve
   
   # Frontend
   npm run dev
   ```

---

**Le projet est prêt à être exécuté ! 🚀**

**Suivez ces étapes et vous devriez voir l'application fonctionner en quelques minutes.**

