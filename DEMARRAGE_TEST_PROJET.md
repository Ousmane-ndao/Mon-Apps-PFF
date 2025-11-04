# 🚀 Démarrage et Test du Projet - Guide Rapide

## ✅ Prérequis Vérifiés

- ✅ Node.js v22.14.0 installé
- ✅ NPM 10.9.2 installé
- ✅ Base de données `kaydiagueteam` créée
- ✅ Fichier `.env` backend créé avec `DB_DATABASE=kaydiagueteam`

---

## 🔧 Étape 1 : Configurer le Backend

### Commande à exécuter :

```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend

# 1. Installer les dépendances (si pas déjà fait)
composer install

# 2. Vérifier/Configurer .env
# Ouvrir .env et ajouter votre mot de passe MySQL :
# DB_PASSWORD=votre_mot_de_passe_mysql

# 3. Générer les clés
php artisan key:generate
php artisan jwt:secret

# 4. Créer le lien de stockage
php artisan storage:link

# 5. Exécuter les migrations
php artisan migrate

# 6. Démarrer le serveur
php artisan serve
```

✅ **Backend démarré sur** : http://localhost:8000

**Gardez ce terminal ouvert !**

---

## 🎨 Étape 2 : Configurer le Frontend

**Ouvrir un NOUVEAU terminal** :

```bash
cd C:\Users\ousma\Downloads\reatpff\project

# 1. Créer le fichier .env (si pas déjà fait)
# Ouvrir .env et vérifier :
# VITE_API_URL=http://localhost:8000/api

# 2. Installer les dépendances (si pas déjà fait)
npm install

# 3. Démarrer le serveur frontend
npm run dev
```

✅ **Frontend démarré sur** : http://localhost:5173

**Garder ce terminal ouvert aussi !**

---

## 🧪 Étape 3 : Tests

### Test 1 : Vérifier Backend
Ouvrir : http://localhost:8000
✅ Doit afficher une page Laravel (ou 404 si pas de route web)

### Test 2 : Tester API
Ouvrir : http://localhost:8000/api/auth/login
✅ Doit retourner une erreur JSON (normal, pas de données POST)

### Test 3 : Vérifier Frontend
Ouvrir : http://localhost:5173
✅ Doit afficher l'application React

### Test 4 : Tester Inscription
1. Cliquer sur "Créer un compte"
2. Remplir le formulaire
3. Vérifier que l'utilisateur est créé en MySQL

### Test 5 : Tester Connexion
1. Se connecter avec les identifiants créés
2. Vérifier le token dans localStorage (F12)

---

## 📊 Statut des Tests

Une fois les serveurs démarrés, testez dans cet ordre :

1. ✅ Backend accessible
2. ✅ API répond
3. ✅ Frontend se charge
4. ✅ Inscription fonctionne
5. ✅ Connexion fonctionne
6. ✅ Token JWT stocké
7. ✅ Requêtes authentifiées fonctionnent

---

**Prêt pour les tests ! 🚀**

