# 🧪 Instructions pour Tester le Projet

## 📋 Prérequis Vérifiés ✅

- ✅ PHP 8.4.7 installé
- ✅ Composer 2.8.9 installé
- ✅ Node.js v22.14.0 installé
- ✅ NPM 10.9.2 installé
- ✅ Base de données `kaydiagueteam` créée
- ✅ Fichier `.env` backend configuré
- ✅ Fichier `.env` frontend configuré avec `VITE_API_URL=http://localhost:8000/api`
- ✅ Frontend : `node_modules` installé

---

## 🚀 Méthode 1 : Scripts Automatiques (Recommandé)

### Terminal 1 - Backend

Double-cliquez sur **`TESTER_PROJET.bat`** ou exécutez :

```bash
TESTER_PROJET.bat
```

**Ce script va** :
- ✅ Vérifier les prérequis
- ✅ Installer les dépendances backend (si nécessaire)
- ✅ Générer les clés Laravel
- ✅ Vérifier la base de données
- ✅ Démarrer le serveur sur http://localhost:8000

**Gardez cette fenêtre ouverte !**

### Terminal 2 - Frontend

Double-cliquez sur **`TESTER_FRONTEND.bat`** ou exécutez :

```bash
TESTER_FRONTEND.bat
```

**Ce script va** :
- ✅ Installer les dépendances frontend (si nécessaire)
- ✅ Vérifier la configuration
- ✅ Démarrer le serveur sur http://localhost:5173

**Gardez cette fenêtre ouverte aussi !**

---

## 🚀 Méthode 2 : Commandes Manuelles

### Terminal 1 - Backend

```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend

# 1. Installer les dépendances (si pas déjà fait)
composer install

# 2. Générer les clés
php artisan key:generate
php artisan jwt:secret

# 3. Créer le lien de stockage
php artisan storage:link

# 4. Exécuter les migrations
php artisan migrate

# 5. Démarrer le serveur
php artisan serve
```

✅ **Backend accessible sur** : http://localhost:8000

### Terminal 2 - Frontend

```bash
cd C:\Users\ousma\Downloads\reatpff\project

# 1. Vérifier le fichier .env
# Il doit contenir : VITE_API_URL=http://localhost:8000/api

# 2. Installer les dépendances (si pas déjà fait)
npm install

# 3. Démarrer le serveur
npm run dev
```

✅ **Frontend accessible sur** : http://localhost:5173

---

## 🧪 Tests à Effectuer

### Test 1 : Vérifier le Backend

**Ouvrir** : http://localhost:8000

**Résultat attendu** :
- Page Laravel par défaut OU erreur 404 (normal, pas de route web)
- ✅ Pas d'erreur 500

### Test 2 : Tester l'API Backend

**Dans le navigateur** :
```
http://localhost:8000/api/auth/login
```

**Résultat attendu** :
```json
{
  "success": false,
  "message": "Identifiants invalides"
}
```

✅ **Si vous voyez cette réponse** : L'API fonctionne !

### Test 3 : Vérifier le Frontend

**Ouvrir** : http://localhost:5173

**Résultat attendu** :
- ✅ L'application React se charge
- ✅ Pas d'erreurs dans la console (F12 → Console)

### Test 4 : Tester l'Inscription

1. Aller sur http://localhost:5173
2. Cliquer sur **"Créer un compte"**
3. Choisir **"Tuteur"**
4. Remplir le formulaire :
   - Prénom : `Test`
   - Nom : `User`
   - Email : `test.tuteur@kaydiague.sn`
   - Téléphone : `+221771234567`
   - Mot de passe : `password123`
   - Confirmer : `password123`
   - Spécialités : Sélectionner "Mathématiques" et "Physique"
   - Expérience : `5 ans d'expérience`
5. Cliquer sur **"Créer mon compte"**

**Vérifications** :
- ✅ Pas d'erreur dans la console (F12)
- ✅ Message de succès ou redirection

### Test 5 : Tester la Connexion

1. Sur http://localhost:5173
2. Utiliser :
   - Email : `test.tuteur@kaydiague.sn`
   - Mot de passe : `password123`
3. Cliquer sur **"Se Connecter"**

**Vérifications** :
- ✅ Connexion réussie
- ✅ Redirection vers le tableau de bord
- ✅ Vérifier le token (F12 → Application → Local Storage → `auth_token`)

---

## 🔍 Vérification des Erreurs

### Erreur : "Class not found"

```bash
cd backend
composer dump-autoload
```

### Erreur : "Route not found"

Vérifier que le backend tourne sur http://localhost:8000

### Erreur CORS dans le navigateur

Vérifier `backend/config/cors.php` :
```php
'allowed_origins' => ['*'],
```

### Erreur : "Cannot connect to database"

1. Vérifier que MySQL est démarré
2. Vérifier les identifiants dans `backend/.env`
3. Vérifier que la base `kaydiagueteam` existe :

```sql
mysql -u root -p
SHOW DATABASES;
USE kaydiagueteam;
SHOW TABLES;
```

### Le frontend ne se connecte pas au backend

1. Vérifier que le backend tourne
2. Vérifier `VITE_API_URL` dans `.env` frontend
3. **Redémarrer le frontend** après modification de `.env`

---

## ✅ Checklist de Test

### Backend
- [ ] `composer install` exécuté
- [ ] `.env` configuré avec `DB_DATABASE=kaydiagueteam`
- [ ] `php artisan key:generate` exécuté
- [ ] `php artisan jwt:secret` exécuté
- [ ] `php artisan migrate` exécuté
- [ ] `php artisan serve` démarre sans erreur
- [ ] http://localhost:8000 accessible
- [ ] API répond sur `/api/auth/login`

### Frontend
- [ ] `npm install` exécuté
- [ ] `.env` configuré avec `VITE_API_URL=http://localhost:8000/api`
- [ ] `npm run dev` démarre sans erreur
- [ ] http://localhost:5173 accessible
- [ ] Pas d'erreurs dans la console

### Tests Fonctionnels
- [ ] Inscription fonctionne
- [ ] Utilisateur créé dans MySQL
- [ ] Connexion fonctionne
- [ ] Token JWT stocké
- [ ] Requête authentifiée fonctionne

---

## 📊 Résultat Attendu

Quand tout fonctionne :
- ✅ Terminal 1 : Backend Laravel sur http://localhost:8000
- ✅ Terminal 2 : Frontend React sur http://localhost:5173
- ✅ Navigateur : Application accessible
- ✅ Inscription : Crée des utilisateurs
- ✅ Connexion : Stocke le token JWT
- ✅ API : Répond correctement

---

**Prêt pour les tests ! 🚀**

