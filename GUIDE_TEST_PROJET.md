# 🧪 Guide de Test du Projet Kay diague.sn

## 📋 Checklist Pré-Test

Avant de tester, vérifiez que :
- [x] Base de données `kaydiagueteam` créée
- [ ] Backend Laravel installé et configuré
- [ ] Frontend React installé
- [ ] Fichier `.env` backend configuré avec le mot de passe MySQL
- [ ] Fichier `.env` frontend configuré avec `VITE_API_URL`

---

## 🚀 Étape 1 : Préparer le Backend

### 1.1 Vérifier la configuration

```bash
cd backend
# Vérifier que .env existe et contient DB_DATABASE=kaydiagueteam
type .env | findstr DB_DATABASE
```

### 1.2 Installer les dépendances (si pas déjà fait)

```bash
composer install
```

### 1.3 Générer les clés

```bash
php artisan key:generate
php artisan jwt:secret
```

### 1.4 Créer le lien de stockage

```bash
php artisan storage:link
```

### 1.5 Exécuter les migrations

```bash
php artisan migrate
```

**Vérification** : Si vous voyez "Migration completed successfully", c'est bon ✅

### 1.6 Démarrer le serveur backend

```bash
php artisan serve
```

✅ **Backend accessible sur** : http://localhost:8000

**Gardez ce terminal ouvert !**

---

## 🎨 Étape 2 : Préparer le Frontend

### 2.1 Ouvrir un NOUVEAU terminal

(Le terminal 1 doit continuer à faire tourner le backend)

### 2.2 Aller à la racine du projet

```bash
cd C:\Users\ousma\Downloads\reatpff\project
```

### 2.3 Vérifier/Créer le fichier .env

```bash
# Vérifier que .env existe
type .env

# S'il n'existe pas, le créer
copy .env.example .env
```

### 2.4 Configurer .env

Ouvrir `.env` et vérifier :
```env
VITE_API_URL=http://localhost:8000/api
```

### 2.5 Installer les dépendances (si pas déjà fait)

```bash
npm install
```

### 2.6 Démarrer le serveur frontend

```bash
npm run dev
```

✅ **Frontend accessible sur** : http://localhost:5173

**Gardez ce terminal ouvert aussi !**

---

## 🧪 Étape 3 : Tests de Base

### Test 1 : Vérifier le Backend

**Ouvrir** : http://localhost:8000 dans le navigateur

**Résultat attendu** :
- Page Laravel par défaut OU erreur 404 (normal, pas de route web)
- Pas d'erreur 500

✅ **Si OK** : Backend fonctionne

### Test 2 : Tester l'API Backend

**Méthode 1 - Navigateur** :
```
http://localhost:8000/api/auth/login
```

**Méthode 2 - Terminal** :
```bash
curl http://localhost:8000/api/auth/login -X POST -H "Content-Type: application/json" -H "Accept: application/json" -d "{\"email\":\"test@test.com\",\"password\":\"test\"}"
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

**Ouvrir** : http://localhost:5173 dans le navigateur

**Résultat attendu** :
- L'application React se charge
- Pas d'erreurs dans la console (F12)

✅ **Si OK** : Frontend fonctionne

---

## 🧪 Étape 4 : Tests Fonctionnels

### Test 4 : Tester l'Inscription

1. Aller sur http://localhost:5173
2. Cliquer sur "Créer un compte"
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
5. Cliquer sur "Créer mon compte"

**Vérifications** :
- ✅ Pas d'erreur dans la console (F12)
- ✅ Message de succès ou redirection
- ✅ Vérifier dans MySQL :

```sql
mysql -u root -p
USE kaydiagueteam;
SELECT * FROM users WHERE email='test.tuteur@kaydiague.sn';
SELECT * FROM tuteurs WHERE user_id=(SELECT id FROM users WHERE email='test.tuteur@kaydiague.sn');
```

✅ **Si l'utilisateur existe** : Inscription fonctionne !

### Test 5 : Tester la Connexion

1. Sur http://localhost:5173
2. Utiliser :
   - Email : `test.tuteur@kaydiague.sn`
   - Mot de passe : `password123`
3. Cliquer sur "Se Connecter"

**Vérifications** :
- ✅ Connexion réussie
- ✅ Redirection vers le tableau de bord
- ✅ Vérifier le token (F12 → Application → Local Storage → `auth_token`)

✅ **Si le token existe** : Connexion fonctionne !

### Test 6 : Tester l'API avec Token

**Ouvrir la console du navigateur** (F12) et exécuter :

```javascript
// Récupérer le token
const token = localStorage.getItem('auth_token');

// Tester une requête authentifiée
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Profil:', data))
.catch(err => console.error('Erreur:', err));
```

**Résultat attendu** :
```json
{
  "success": true,
  "user": { ... }
}
```

✅ **Si vous voyez vos données** : L'authentification JWT fonctionne !

---

## 📊 Checklist de Test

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

## 🔍 Vérification des Erreurs

### Si erreur : "Class not found"

```bash
cd backend
composer dump-autoload
```

### Si erreur : "Route not found"

Vérifier que le backend tourne sur http://localhost:8000

### Si erreur CORS dans le navigateur

Vérifier `backend/config/cors.php` :
```php
'allowed_origins' => ['*'],
```

### Si erreur : "Cannot connect to database"

1. Vérifier que MySQL est démarré
2. Vérifier les identifiants dans `backend/.env`
3. Vérifier que la base `kaydiagueteam` existe

### Si le frontend ne se connecte pas au backend

1. Vérifier que le backend tourne
2. Vérifier `VITE_API_URL` dans `.env` frontend
3. Redémarrer le frontend après modification de `.env`

---

## ✅ Résultat Attendu

Quand tout fonctionne :
- ✅ Terminal 1 : Backend Laravel sur http://localhost:8000
- ✅ Terminal 2 : Frontend React sur http://localhost:5173
- ✅ Navigateur : Application accessible
- ✅ Inscription : Crée des utilisateurs
- ✅ Connexion : Stocke le token JWT
- ✅ API : Répond correctement

---

## 🎯 Tests Avancés (Optionnels)

### Test 7 : Tester la Création de Session

```javascript
// Dans la console du navigateur (après connexion)
const token = localStorage.getItem('auth_token');

fetch('http://localhost:8000/api/sessions', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  body: JSON.stringify({
    titre: 'Test Session',
    date_heure_debut: '2024-01-20 14:00:00',
    date_heure_fin: '2024-01-20 15:30:00',
    duree_minutes: 90,
    prix: 5000
  })
})
.then(r => r.json())
.then(data => console.log('Session créée:', data))
.catch(err => console.error('Erreur:', err));
```

### Test 8 : Tester la Liste des Sessions

```javascript
fetch('http://localhost:8000/api/sessions', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Sessions:', data));
```

---

**Suivez ces étapes pour tester complètement le projet ! 🚀**

