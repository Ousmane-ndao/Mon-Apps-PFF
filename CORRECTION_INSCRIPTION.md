# ✅ Correction - Problème d'Inscription

## 🐛 Problème Identifié

L'inscription ne fonctionnait pas car le formulaire frontend envoyait des données avec des noms de champs en français (`motDePasse`, `confirmerMotDePasse`) alors que le backend Laravel attend des noms en anglais (`password`, `password_confirmation`).

## 🔧 Corrections Appliquées

### 1. Mapping des Données dans `ContexteAuthentification.tsx`

La fonction `sInscrire` a été corrigée pour mapper correctement les données :

**Champs mappés** :
- `motDePasse` → `password`
- `confirmerMotDePasse` → `password_confirmation`
- `niveau` → `niveau_etudes` (pour les élèves)
- `specialites` → Gérées séparément (les spécialités seront créées après l'inscription)

### 2. Amélioration de la Gestion des Erreurs

- Meilleure gestion des erreurs de validation (422)
- Affichage des messages d'erreur du backend
- Gestion des erreurs de structure dans l'API client

---

## 🧪 Comment Tester l'Inscription

### Pour un Tuteur

1. Aller sur http://localhost:5173
2. Cliquer sur "Créer un compte"
3. Choisir "Tuteur"
4. Remplir le formulaire :
   - **Prénom** : `Test`
   - **Nom** : `Tuteur`
   - **Email** : `tuteur@kaydiague.sn` (email unique)
   - **Téléphone** : `+221771234567`
   - **Mot de passe** : `password123` (minimum 6 caractères)
   - **Confirmer** : `password123`
   - **Spécialités** : Sélectionner au moins une matière (ex: Mathématiques)
   - **Expérience** : `5 ans d'expérience en mathématiques`
5. Cliquer sur "Créer mon compte"

### Pour un Élève

1. Même processus
2. Choisir "Élève"
3. Remplir :
   - Informations personnelles (comme ci-dessus)
   - **Niveau d'études** : Sélectionner un niveau
   - **Objectifs** : `Améliorer mes notes en mathématiques`

---

## ✅ Vérification

Après l'inscription réussie :
- ✅ Token JWT stocké dans localStorage
- ✅ Utilisateur connecté automatiquement
- ✅ Redirection vers le tableau de bord selon le rôle
- ✅ Profil tuteur/élève créé dans la base de données

---

## 🔍 Si ça ne fonctionne toujours pas

### Vérifier dans la Console du Navigateur (F12)

1. Onglet **Console** : Voir les erreurs JavaScript
2. Onglet **Network** : Voir les requêtes API
   - Vérifier la requête POST vers `/api/auth/register`
   - Vérifier la réponse (succès ou erreur)

### Vérifier dans les Logs Backend

```bash
# Dans le terminal backend
tail -f storage/logs/laravel.log
```

### Tester avec cURL

```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "nom": "Test",
    "prenom": "Tuteur",
    "email": "test@example.com",
    "password": "password123",
    "password_confirmation": "password123",
    "role": "tuteur",
    "telephone": "+221771234567"
  }'
```

---

**L'inscription devrait maintenant fonctionner ! 🚀**

