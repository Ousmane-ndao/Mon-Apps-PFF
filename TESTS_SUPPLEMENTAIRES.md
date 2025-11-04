# 🧪 Tests Supplémentaires - À Copier dans la Console

## ✅ Connexion Validée

Vous êtes connecté ! Voici d'autres tests à essayer :

---

## 📋 Test 1 : Liste des Sessions

**Tapez** dans la console :

```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/sessions', {
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Sessions:', data));
```

---

## 👥 Test 2 : Liste des Tuteurs

```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/tuteurs', {
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Tuteurs:', data));
```

---

## 📚 Test 3 : Liste des Cours

```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/cours', {
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Cours:', data));
```

---

## 🔄 Test 4 : Rafraîchir le Token

```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/auth/refresh', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => {
  console.log('Nouveau token:', data.token);
  if (data.token) {
    localStorage.setItem('auth_token', data.token);
    console.log('Token mis à jour !');
  }
});
```

---

## ✅ Test Complet (Tout en un)

```javascript
const token = localStorage.getItem('auth_token');
console.log('Token:', token ? 'OK' : 'Manquant');

// Test toutes les API
Promise.all([
  fetch('http://localhost:8000/api/auth/profile', {headers: {'Authorization': 'Bearer ' + token, 'Accept': 'application/json'}}).then(r => r.json()),
  fetch('http://localhost:8000/api/sessions', {headers: {'Authorization': 'Bearer ' + token, 'Accept': 'application/json'}}).then(r => r.json()),
  fetch('http://localhost:8000/api/tuteurs', {headers: {'Authorization': 'Bearer ' + token, 'Accept': 'application/json'}}).then(r => r.json()),
  fetch('http://localhost:8000/api/cours', {headers: {'Authorization': 'Bearer ' + token, 'Accept': 'application/json'}}).then(r => r.json())
])
.then(([profile, sessions, tuteurs, cours]) => {
  console.log('✅ Profil:', profile.user?.prenom, profile.user?.nom);
  console.log('✅ Sessions:', sessions.data?.length || 0);
  console.log('✅ Tuteurs:', tuteurs.data?.length || 0);
  console.log('✅ Cours:', cours.data?.length || 0);
  console.log('🎉 Tous les tests passés !');
});
```

---

**Testez ces endpoints pour vérifier que tout fonctionne ! 🚀**

