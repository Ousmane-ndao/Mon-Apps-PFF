# 🔐 Comment Se Connecter

## ❓ Problème : Token = null

Cela signifie que vous **n'êtes pas connecté**.

---

## ✅ Solution : Se Connecter

### Option 1 : Se Connecter avec un Compte Existant

1. **Allez sur** http://localhost:5173
2. **Cliquez sur "Se connecter"** (ou "Connexion")
3. **Entrez vos identifiants** :
   - Email : (celui que vous avez utilisé lors de l'inscription)
   - Mot de passe : (celui que vous avez utilisé)
4. **Cliquez sur "Se connecter"**

Après la connexion, **refaites le test** dans la console :
```javascript
localStorage.getItem('auth_token')
```

Vous devriez maintenant voir un token (longue chaîne de caractères).

---

### Option 2 : Créer un Nouveau Compte

Si vous n'avez pas encore de compte :

1. **Cliquez sur "Créer un compte"**
2. **Choisissez "Tuteur"** ou "Élève"
3. **Remplissez le formulaire**
4. **Créez le compte**

Après l'inscription, vous serez automatiquement connecté.

---

## ✅ Vérification Après Connexion

Une fois connecté, **retestez dans la console** :

```javascript
// 1. Vérifier le token
localStorage.getItem('auth_token')

// 2. Tester le profil
const token = localStorage.getItem('auth_token');
fetch('http://localhost:8000/api/auth/profile', {
  headers: {
    'Authorization': 'Bearer ' + token,
    'Accept': 'application/json'
  }
})
.then(r => r.json())
.then(data => console.log('Profil:', data))
```

---

**Connectez-vous d'abord, puis refaites le test ! 🚀**

