# Guide pour Tester l'API

## Problème : Erreur 500 "Route [login] not defined"

✅ **CORRIGÉ** : Le middleware a été corrigé pour gérer correctement les routes API.

## Comment Tester l'API Correctement

### Option 1 : Tester depuis le Frontend (Recommandé)

1. **Démarrez le backend :**
```bash
cd backend
php artisan serve
```

2. **Démarrez le frontend :**
```bash
# Dans un autre terminal
npm run dev
# ou
npm start
```

3. **Connectez-vous via l'interface :**
   - Allez sur `http://localhost:5173` (ou le port de votre frontend)
   - Connectez-vous avec vos identifiants d'élève
   - Le frontend gérera automatiquement les tokens

### Option 2 : Tester avec cURL (Ligne de commande)

#### Étape 1 : Se connecter pour obtenir un token

```bash
# Se connecter
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d "{\"email\":\"VOTRE_EMAIL\",\"password\":\"VOTRE_MOT_DE_PASSE\"}"

# Réponse exemple :
# {
#   "success": true,
#   "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
#   "user": {...}
# }
```

#### Étape 2 : Utiliser le token pour tester les endpoints

```bash
# Remplacez VOTRE_TOKEN par le token reçu
TOKEN="eyJ0eXAiOiJKV1QiLCJhbGc..."

# Tester les sessions
curl http://localhost:8000/api/sessions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json"

# Tester les cours
curl http://localhost:8000/api/cours \
  -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json"
```

### Option 3 : Tester depuis la Console du Navigateur

#### Étape 1 : Se connecter d'abord

```javascript
// Dans la console du navigateur (F12)
fetch('http://localhost:8000/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  body: JSON.stringify({
    email: 'VOTRE_EMAIL',
    password: 'VOTRE_MOT_DE_PASSE'
  })
})
.then(response => response.json())
.then(data => {
  console.log('Token:', data.token);
  // Stocker le token pour les prochaines requêtes
  window.testToken = data.token;
})
.catch(error => console.error('Erreur:', error));
```

#### Étape 2 : Utiliser le token pour tester

```javascript
// Utiliser le token stocké
const token = window.testToken;

// Tester les sessions
fetch('http://localhost:8000/api/sessions', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(response => response.json())
.then(data => console.log('Sessions:', data))
.catch(error => console.error('Erreur:', error));

// Tester les cours
fetch('http://localhost:8000/api/cours', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(response => response.json())
.then(data => console.log('Cours:', data))
.catch(error => console.error('Erreur:', error));
```

## Vérifier que le Backend Fonctionne

### Test 1 : Route racine (sans authentification)

```bash
curl http://localhost:8000/api/auth/profile
# Devrait retourner une erreur 401 (non authentifié), pas 500
```

### Test 2 : Route publique

```bash
curl http://localhost:8000/
# Devrait retourner : {"message":"Kay diague.sn API",...}
```

## Problèmes Courants

### Erreur 401 Unauthorized
**Cause :** Pas de token ou token invalide
**Solution :** Connectez-vous d'abord pour obtenir un token

### Erreur 500 Internal Server Error
**Cause :** Erreur côté serveur
**Solution :** 
1. Vérifiez les logs Laravel : `backend/storage/logs/laravel.log`
2. Vérifiez que la base de données est accessible
3. Vérifiez que toutes les migrations sont exécutées

### Erreur CORS
**Cause :** Le backend bloque les requêtes depuis le frontend
**Solution :** Vérifiez `backend/config/cors.php` et `backend/.env`

## Commandes Utiles

```bash
# Vérifier les routes API
cd backend
php artisan route:list --path=api

# Vérifier les logs d'erreur
tail -f storage/logs/laravel.log

# Nettoyer le cache
php artisan cache:clear
php artisan config:clear
php artisan route:clear
```
