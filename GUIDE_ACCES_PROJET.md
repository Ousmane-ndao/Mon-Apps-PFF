# 🚀 Guide d'Accès au Projet

## 📍 URLs Importantes

### Backend Laravel API
**URL** : http://localhost:8000

**Routes disponibles** :
- `GET /` → Retourne le message JSON (API status)
- `POST /api/auth/login` → Connexion
- `POST /api/auth/register` → Inscription
- `GET /api/auth/profile` → Profil (nécessite token)

**⚠️ Note** : Ne testez pas les routes POST dans la barre d'adresse du navigateur (GET uniquement).

---

### Frontend React
**URL** : http://localhost:5173

C'est l'interface utilisateur complète de l'application.

---

## 🚨 Erreur 404 - Solutions

### Si vous voyez 404 sur http://localhost:8000

**Cause** : Vous accédez à une route qui n'existe pas.

**Solutions** :
1. Accédez à la route racine : http://localhost:8000/
2. Ou démarrez le frontend : http://localhost:5173

---

### Si vous voyez 404 sur http://localhost:5173

**Cause** : Le serveur frontend n'est pas démarré.

**Solution** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project
npm run dev
```

Puis attendez le message :
```
VITE v5.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

---

## ✅ Workflow Correct

### 1. Démarrer le Backend
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
php artisan serve
```
✅ Backend sur http://localhost:8000

### 2. Démarrer le Frontend (Nouveau Terminal)
```bash
cd C:\Users\ousma\Downloads\reatpff\project
npm run dev
```
✅ Frontend sur http://localhost:5173

### 3. Utiliser l'Application
- Ouvrir http://localhost:5173 dans le navigateur
- Tester l'inscription/connexion depuis l'interface
- L'application communiquera automatiquement avec le backend

---

## 🧪 Test Rapide

### Test Backend
```bash
# Route racine (doit fonctionner)
curl http://localhost:8000/

# Résultat attendu :
{
  "message": "Kay diague.sn API",
  "version": "1.0.0",
  "status": "running"
}
```

### Test Frontend
1. Ouvrir http://localhost:5173
2. Vous devriez voir le formulaire de connexion
3. Pas de 404 !

---

**Si vous voyez toujours 404, dites-moi quelle URL vous utilisez ! 🔍**

