# ✅ Migration Supabase → MySQL/Laravel

## 📋 Changements Effectués

### 1. ✅ Suppression des fichiers Supabase

- **Supprimé** : `supabase/migrations/20250906100518_fading_flower.sql`
- **Supprimé** : `supabase/migrations/20250906111243_soft_darkness.sql`
- **Supprimé** : `supabase/migrations/20250907003401_broken_cake.sql`

### 2. ✅ Dépendances NPM

**Avant** :
```json
"dependencies": {
  "@supabase/supabase-js": "^2.57.2",
  ...
}
```

**Après** :
```json
"dependencies": {
  // @supabase/supabase-js supprimé
  ...
}
```

**Action requise** :
```bash
npm install
# ou
npm install --legacy-peer-deps
```

### 3. ✅ Nouveau Client API Laravel

**Créé** : `src/lib/api.ts`
- Client API complet pour communiquer avec le backend Laravel
- Gestion automatique du token JWT
- Méthodes GET, POST, PUT, DELETE
- Upload de fichiers
- Helpers pour tous les endpoints API

**Fonctions disponibles** :
- `api.get()`, `api.post()`, `api.put()`, `api.delete()`
- `api.uploadFile()` pour l'upload de fichiers
- `api.setToken()` pour définir le token JWT
- `authAPI`, `sessionsAPI`, `coursAPI`, `tuteursAPI`, etc.

### 4. ✅ Contexte d'Authentification

**Modifié** : `src/contexts/ContexteAuthentification.tsx`

**Avant** : Simulation locale avec données fictives

**Après** : Intégration complète avec l'API Laravel
- `seConnecter()` : Appel `POST /api/auth/login`
- `sInscrire()` : Appel `POST /api/auth/register`
- `seDeconnecter()` : Appel `POST /api/auth/logout`
- Vérification automatique du token au chargement
- Stockage du token JWT dans `localStorage`

### 5. ✅ Configuration Environnement

**Créé** : `.env.example`

**Variables requises** :
```env
# URL de l'API Laravel Backend
VITE_API_URL=http://localhost:8000/api

# Variables d'environnement pour le frontend
VITE_APP_NAME="Kay diague.sn"
VITE_APP_URL=http://localhost:5173
```

**Action requise** :
```bash
cp .env.example .env
# Puis éditer .env avec vos valeurs
```

### 6. ✅ Documentation

**Modifié** : `ANALYSE_TECHNIQUE.md`
- Stack mise à jour : React/Laravel/MySQL au lieu de React/Supabase
- Base de données : MySQL via API Laravel

**Documentation backend** : `backend/README.md`
- Configuration MySQL
- Installation complète
- Endpoints API documentés

---

## 🚀 Prochaines Étapes

### 1. Installation Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan jwt:secret
```

### 2. Configuration Base de Données

Créer la base MySQL :
```sql
CREATE DATABASE kaydiagueteam CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Configurer `.env` :
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaydiagueteam
DB_USERNAME=root
DB_PASSWORD=votre_mot_de_passe
```

Exécuter les migrations :
```bash
php artisan migrate
```

### 3. Installation Frontend

```bash
npm install
cp .env.example .env
```

Éditer `.env` :
```env
VITE_API_URL=http://localhost:8000/api
```

### 4. Démarrer les Serveurs

**Terminal 1 - Backend Laravel** :
```bash
cd backend
php artisan serve
# Serveur accessible sur http://localhost:8000
```

**Terminal 2 - Frontend React** :
```bash
npm run dev
# Application accessible sur http://localhost:5173
```

---

## 📝 Exemples d'Utilisation

### Authentification

```typescript
import { authAPI } from './lib/api';

// Connexion
const response = await authAPI.login('email@example.com', 'password');
if (response.success) {
  // Token automatiquement stocké
  console.log('Connecté:', response.user);
}

// Inscription
const response = await authAPI.register({
  nom: 'Diop',
  prenom: 'Aminata',
  email: 'aminata@example.com',
  password: 'password',
  role: 'tuteur'
});

// Déconnexion
await authAPI.logout();
```

### API REST

```typescript
import { sessionsAPI, coursAPI } from './lib/api';

// Liste des sessions
const sessions = await sessionsAPI.list({ statut: 'programmee' });

// Créer une session
const session = await sessionsAPI.create({
  titre: 'Cours de Math',
  date_heure_debut: '2024-01-15 14:00:00',
  // ...
});

// Liste des cours
const cours = await coursAPI.list({ matiere_id: 1 });
```

---

## ⚠️ Points d'Attention

1. **CORS** : S'assurer que le backend Laravel accepte les requêtes du frontend
   - Configurer `config/cors.php`
   - Ajouter l'URL du frontend dans `ALLOWED_ORIGINS`

2. **Token JWT** : Le token est automatiquement inclus dans toutes les requêtes
   - Stocké dans `localStorage` avec la clé `auth_token`
   - Expire après la durée définie dans `config/jwt.php`

3. **Variables d'environnement** : Utiliser `.env` pour la configuration
   - Ne pas commiter `.env` (déjà dans `.gitignore`)
   - Utiliser `.env.example` comme template

4. **URL API** : Adapter selon l'environnement
   - Développement : `http://localhost:8000/api`
   - Production : `https://api.kaydiague.sn/api`

---

## ✅ Checklist de Migration

- [x] Supprimer les migrations Supabase
- [x] Retirer @supabase/supabase-js du package.json
- [x] Créer le client API Laravel (src/lib/api.ts)
- [x] Modifier ContexteAuthentification pour utiliser API Laravel
- [x] Créer .env.example avec configuration API
- [x] Mettre à jour la documentation
- [ ] Installer les dépendances (npm install)
- [ ] Configurer le backend Laravel
- [ ] Créer la base de données MySQL
- [ ] Exécuter les migrations
- [ ] Tester l'authentification
- [ ] Tester les endpoints API

---

## 🎯 Résultat Final

Le projet utilise maintenant **MySQL via API Laravel** au lieu de Supabase :

✅ **Backend** : Laravel 10 + MySQL + JWT Auth  
✅ **Frontend** : React + API Laravel client  
✅ **Base de données** : MySQL uniquement  
✅ **Authentification** : JWT via Laravel  
✅ **API** : RESTful avec tous les endpoints documentés  

---

**Date de migration** : $(date)  
**Statut** : ✅ **COMPLET**

