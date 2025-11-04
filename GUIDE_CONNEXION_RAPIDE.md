# 🚀 Guide de Connexion Rapide

## 📍 URL : http://localhost:5173

---

## 🔐 Étapes pour Se Connecter

### 1. Ouvrir l'Application

Allez sur : **http://localhost:5173**

---

### 2. Trouver le Bouton de Connexion

- Si vous voyez un formulaire d'inscription → Cherchez "Déjà un compte ?" ou "Se connecter"
- Si vous voyez un formulaire de connexion → Parfait, continuez

---

### 3. Remplir le Formulaire

**Champs nécessaires** :
- **Email** : (celui que vous avez utilisé lors de l'inscription)
- **Mot de passe** : (celui que vous avez utilisé)

---

### 4. Cliquer sur "Se Connecter"

Après avoir cliqué :
- ✅ Connexion réussie → Redirection vers le tableau de bord
- ❌ Erreur → Vérifier email/mot de passe

---

## ✅ Vérifier la Connexion

**Après la connexion**, dans la console (F12) :

```javascript
localStorage.getItem('auth_token')
```

**Résultat attendu** :
- ✅ **Token présent** → Connexion réussie
- ❌ **null** → Problème (vérifier email/mot de passe)

---

## 🔍 Si Vous Ne Vous Souvenez Plus de vos Identifiants

### Créer un Nouveau Compte :

1. Cliquez sur **"Créer un compte"**
2. Remplissez le formulaire
3. Vous serez automatiquement connecté après l'inscription

---

## 💡 Compte de Test Suggéré

**Pour un Tuteur** :
- Email : `tuteur.test@kaydiague.sn`
- Mot de passe : `password123`

**Pour un Élève** :
- Email : `eleve.test@kaydiague.sn`
- Mot de passe : `password123`

---

**Allez sur http://localhost:5173 et connectez-vous ! 🚀**

