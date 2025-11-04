# 🧪 Tests à Copier-Coller dans la Console

## 📋 Instructions

1. Ouvrez http://localhost:5173
2. Appuyez sur **F12** pour ouvrir la console
3. Cliquez sur l'onglet **"Console"**
4. **Copiez et collez** le code ci-dessous
5. Appuyez sur **Entrée**

---

## 🔍 Test 1 : Vérifier le Token

```javascript
console.log('Token:', localStorage.getItem('auth_token'));
```

---

## ✅ Test 2 : Tester le Profil Utilisateur

```javascript
const token = localStorage.getItem('auth_token');
if (token) {
  fetch('http://localhost:8000/api/auth/profile', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    }
  })
  .then(r => r.json())
  .then(data => {
    console.log('✅ Profil:', data);
    console.log('✅ Nom:', data.user?.nom);
    console.log('✅ Email:', data.user?.email);
    console.log('✅ Rôle:', data.user?.role);
  })
  .catch(err => console.error('❌ Erreur:', err));
} else {
  console.log('⚠️ Pas de token - Connectez-vous d\'abord');
}
```

---

## 📋 Test 3 : Liste des Sessions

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

---

## 👥 Test 4 : Liste des Tuteurs

```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/tuteurs', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => {
  console.log('✅ Tuteurs:', data);
  console.log('✅ Nombre:', data.data?.length || 0);
})
.catch(err => console.error('❌ Erreur:', err));
```

---

## 📚 Test 5 : Liste des Cours

```javascript
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/cours', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('✅ Cours:', data))
.catch(err => console.error('❌ Erreur:', err));
```

---

## 🔑 Test Complet (Tout en un)

```javascript
// Test complet de communication
const token = localStorage.getItem('auth_token');
console.log('🔑 Token:', token ? '✅ Présent' : '❌ Manquant');

if (token) {
  // Test Profil
  fetch('http://localhost:8000/api/auth/profile', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    }
  })
  .then(r => {
    console.log('📊 Status Profil:', r.status);
    return r.json();
  })
  .then(data => {
    console.log('✅ Profil:', data.user?.prenom, data.user?.nom);
    console.log('✅ Rôle:', data.user?.role);
  })
  .catch(err => console.error('❌ Erreur Profil:', err));

  // Test Sessions
  fetch('http://localhost:8000/api/sessions', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json'
    }
  })
  .then(r => r.json())
  .then(data => console.log('✅ Sessions:', data.data?.length || 0, 'session(s)'))
  .catch(err => console.error('❌ Erreur Sessions:', err));
} else {
  console.log('⚠️ Connectez-vous d\'abord pour tester les API');
}
```

---

## 💡 Comment Copier

1. **Cliquez** sur le code ci-dessus
2. **Sélectionnez tout** (Ctrl+A ou triple-clic)
3. **Copiez** (Ctrl+C)
4. **Allez dans la console** (F12)
5. **Collez** (Ctrl+V)
6. **Appuyez sur Entrée**

---

**Copiez-collez ces tests dans la console pour vérifier que tout fonctionne ! 🚀**

