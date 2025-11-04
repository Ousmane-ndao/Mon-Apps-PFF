# ⚡ Vérifier Tout Rapidement

## 🎯 Méthode Rapide (2 Minutes)

### 1. Ouvrir Deux Terminaux

**Terminal 1 - Backend** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project\backend
php artisan serve
```

**Terminal 2 - Frontend** :
```bash
cd C:\Users\ousma\Downloads\reatpff\project
npm run dev
```

### 2. Ouvrir dans le Navigateur

- **Backend** : http://localhost:8000 → Doit afficher du JSON
- **Frontend** : http://localhost:5173 → Doit afficher l'interface

### 3. Test dans la Console (F12)

**Sur http://localhost:5173**, ouvrez la console (F12) et tapez :

```javascript
localStorage.getItem('auth_token')
```

**Résultats** :
- ✅ **Token présent** → Tout fonctionne !
- ❌ **null** → Connectez-vous d'abord

---

## ✅ Checklist Rapide

### Backend (30 secondes)
- [ ] http://localhost:8000 → Affiche JSON ? ✅
- [ ] `php artisan serve` fonctionne ? ✅

### Frontend (30 secondes)
- [ ] http://localhost:5173 → Interface visible ? ✅
- [ ] Console (F12) → Pas d'erreurs ? ✅

### Communication (1 minute)
- [ ] Se connecter fonctionne ? ✅
- [ ] Token dans localStorage ? ✅
- [ ] API profile répond ? ✅

---

## 🔍 Vérification Automatique

**Utilisez le script** :
```bash
TESTER_COMMUNICATION.bat
```

---

**C'est la méthode la plus rapide pour tout vérifier ! ⚡**

