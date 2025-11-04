# 🔍 Comment Vérifier Chaque Point de la Checklist

## 📋 Vérifications Pratiques

### ✅ Backend - `composer install`

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
dir vendor
```

**Résultat attendu** : Le dossier `vendor` existe avec de nombreux sous-dossiers

---

### ✅ Backend - `.env` configuré avec `DB_DATABASE=kaydiagueteam`

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
type .env | findstr DB_DATABASE
```

**Résultat attendu** : `DB_DATABASE=kaydiagueteam`

---

### ✅ Backend - `php artisan key:generate` exécuté

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
type .env | findstr APP_KEY
```

**Résultat attendu** : `APP_KEY=base64:...` (une longue chaîne)

---

### ✅ Backend - `php artisan jwt:secret` exécuté

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
type .env | findstr JWT_SECRET
```

**Résultat attendu** : `JWT_SECRET=...` (une chaîne)

---

### ✅ Backend - `php artisan migrate` exécuté

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
php artisan migrate:status
```

**Résultat attendu** : Liste des migrations avec statut "Ran"

---

### ✅ Backend - `php artisan serve` démarre sans erreur

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
php artisan serve
```

**Résultat attendu** : Message "Server running on [http://127.0.0.1:8000]"

---

### ✅ Backend - http://localhost:8000 accessible

**Comment vérifier** :
1. Ouvrez votre navigateur
2. Allez sur http://localhost:8000
3. Vous devriez voir du JSON :
```json
{
  "message": "Kay diague.sn API",
  "version": "1.0.0",
  "status": "running"
}
```

---

### ✅ Backend - API répond sur `/api/auth/login`

**Comment vérifier** :
1. Ouvrez http://localhost:8000/api/auth/login dans le navigateur
2. **Résultat attendu** : Erreur JSON (normal, c'est une route POST) :
```json
{
  "message": "The GET method is not supported..."
}
```

C'est normal ! Ça signifie que l'API fonctionne.

---

### ✅ Frontend - `npm install` exécuté

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project
dir node_modules
```

**Résultat attendu** : Le dossier `node_modules` existe avec de nombreux sous-dossiers

---

### ✅ Frontend - `.env` avec `VITE_API_URL=http://localhost:8000/api`

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project
type .env | findstr VITE_API_URL
```

**Résultat attendu** : `VITE_API_URL=http://localhost:8000/api`

---

### ✅ Frontend - `npm run dev` démarre sans erreur

**Comment vérifier** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project
npm run dev
```

**Résultat attendu** :
```
VITE v5.x.x  ready in xxx ms
➜  Local:   http://localhost:5173/
```

---

### ✅ Frontend - http://localhost:5173 accessible

**Comment vérifier** :
1. Ouvrez votre navigateur
2. Allez sur http://localhost:5173
3. Vous devriez voir l'interface de connexion

---

### ✅ Frontend - Pas d'erreurs dans la console

**Comment vérifier** :
1. Ouvrez http://localhost:5173
2. Appuyez sur **F12**
3. Cliquez sur l'onglet **Console**
4. **Résultat attendu** : Aucune erreur rouge

---

### ✅ Tests Fonctionnels - Inscription fonctionne

**Comment vérifier** :
1. Allez sur http://localhost:5173
2. Cliquez sur "Créer un compte"
3. Remplissez le formulaire
4. **Résultat attendu** : Inscription réussie, redirection vers le tableau de bord

---

### ✅ Tests Fonctionnels - Utilisateur créé dans MySQL

**Comment vérifier** :
```sql
mysql -u root -p
USE kaydiagueteam;
SELECT * FROM users;
SELECT * FROM tuteurs;
```

**Résultat attendu** : Vous voyez les utilisateurs créés

---

### ✅ Tests Fonctionnels - Connexion fonctionne

**Comment vérifier** :
1. Sur http://localhost:5173
2. Connectez-vous avec vos identifiants
3. **Résultat attendu** : Connexion réussie, redirection

---

### ✅ Tests Fonctionnels - Token JWT stocké

**Comment vérifier** :
Dans la console (F12) :
```javascript
localStorage.getItem('auth_token')
```

**Résultat attendu** : Longue chaîne de caractères (pas `null`)

---

### ✅ Tests Fonctionnels - Requête authentifiée fonctionne

**Comment vérifier** :
Dans la console (F12) :
```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Profil:', data));
```

**Résultat attendu** : `{success: true, user: {...}}`

---

## 🎯 Vérification Rapide en Une Commande

**Script automatique** :
```bash
TESTER_COMMUNICATION.bat
```

Ce script vérifie automatiquement plusieurs points.

---

**Utilisez ces méthodes pour vérifier chaque point de la checklist ! 🚀**

