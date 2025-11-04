# ⚡ Test Rapide API Backend-Frontend

## 🎯 Tests Rapides en Console

Ouvrez la console du navigateur (F12) sur http://localhost:5173 et exécutez ces tests :

### Test 1 : Vérifier le Token
```javascript
console.log('Token:', localStorage.getItem('auth_token'));
```

### Test 2 : Tester le Profil
```javascript
const token = localStorage.getItem('auth_token');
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

### Test 3 : Liste des Sessions
```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/sessions', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('✅ Sessions:', data))
.catch(err => console.error('❌ Erreur:', err));
```

### Test 4 : Liste des Tuteurs
```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/tuteurs', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('✅ Tuteurs:', data))
.catch(err => console.error('❌ Erreur:', err));
```

---

## ✅ Résultats Attendus

- ✅ Pas d'erreur CORS
- ✅ Réponses JSON valides
- ✅ Status 200 (ou 401 si pas de token)
- ✅ Données correctes

---

**Si tous les tests passent → Backend et Frontend communiquent correctement ! 🎉**

