# 🔍 Comment Utiliser la Console du Navigateur

## 📋 Étapes pour Tester l'API

### Étape 1 : Ouvrir la Console

1. **Ouvrez votre navigateur** sur http://localhost:5173
2. **Appuyez sur F12** (ou `Ctrl+Shift+I` sur Windows/Linux, `Cmd+Option+I` sur Mac)
3. **Cliquez sur l'onglet "Console"** en haut de la fenêtre qui s'ouvre

---

### Étape 2 : Copier-Coller le Code

**Option A : Une ligne à la fois**

1. Copiez cette ligne et appuyez sur **Entrée** :
```javascript
console.log('Token:', localStorage.getItem('auth_token'));
```

2. Vous verrez le token (ou `null` si pas connecté)

---

**Option B : Tout le bloc**

1. **Sélectionnez tout le code** ci-dessous
2. **Copiez-le** (Ctrl+C)
3. **Collez-le dans la console** (Ctrl+V)
4. **Appuyez sur Entrée**

```javascript
// Vérifier le token
const token = localStorage.getItem('auth_token');
console.log('Token:', token);

// Tester le profil
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('✅ Profil:', data))
.catch(err => console.error('❌ Erreur:', err));
```

---

## 📊 Résultats Attendus

### Si vous êtes connecté :
```
Token: eyJ0eXAiOiJKV1QiLCJhbGc... (longue chaîne)
✅ Profil: {success: true, user: {...}}
```

### Si vous n'êtes pas connecté :
```
Token: null
❌ Erreur: Session expirée...
```

---

## 🎯 Tests Utiles

### Test 1 : Vérifier le Token
```javascript
localStorage.getItem('auth_token');
```

### Test 2 : Voir toutes les données localStorage
```javascript
console.log(localStorage);
```

### Test 3 : Tester le Profil
```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Profil:', data));
```

### Test 4 : Lister les Sessions
```javascript
const token = localStorage.getItem('auth_token');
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

## 💡 Astuce

**Pour copier facilement** :
1. Cliquez trois fois sur une ligne de code pour la sélectionner complètement
2. Appuyez sur Ctrl+C pour copier
3. Allez dans la console et appuyez sur Ctrl+V

---

**C'est tout ! La console vous permettra de déboguer et tester l'API facilement. 🚀**

