# ⌨️ Tests à Taper dans la Console (Sans Coller)

Si vous ne voulez pas autoriser le collage, **tapez** ces codes directement :

---

## 🔍 Test 1 : Vérifier le Token

**Tapez** dans la console :
```javascript
localStorage.getItem('auth_token')
```

Appuyez sur **Entrée**.

---

## ✅ Test 2 : Tester le Profil (Version Courte)

**Tapez** ligne par ligne (appuyez sur Entrée après chaque ligne) :

```javascript
const token = localStorage.getItem('auth_token')
```

```javascript
fetch('http://localhost:8000/api/auth/profile', {headers: {'Authorization': 'Bearer ' + token, 'Accept': 'application/json'}}).then(r => r.json()).then(data => console.log('Profil:', data))
```

---

## 💡 Version Plus Simple

**Tapez** une ligne à la fois :

```javascript
const token = localStorage.getItem('auth_token');
```

```javascript
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
```

Ensuite appuyez sur **Entrée**. Puis :

```javascript
.then(r => r.json())
```

**Entrée**, puis :

```javascript
.then(data => console.log('Profil:', data))
```

---

## 🎯 Solution la Plus Simple

**Tapez juste** :

```javascript
localStorage.getItem('auth_token')
```

Cela vous montrera si le token existe.

---

**Tapez `allow pasting` pour autoriser, ou tapez le code directement ! 🚀**

