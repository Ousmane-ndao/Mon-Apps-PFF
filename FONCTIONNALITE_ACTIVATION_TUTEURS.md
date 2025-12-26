# ✅ Fonctionnalité : Activation/Désactivation des Tuteurs par l'Admin

## 📋 Résumé

Ajout de la fonctionnalité permettant à l'administrateur d'activer ou de désactiver les tuteurs et élèves directement depuis l'interface de gestion des utilisateurs.

---

## ✅ Modifications Backend

### 1. AdminController.php

#### Nouvelles méthodes ajoutées :

**1. `toggleStatutUtilisateur()`** (ligne 106-136)
- Permet de basculer le statut actif/inactif d'un utilisateur
- Protection : empêche un admin de modifier son propre statut
- Route : `POST /api/admin/utilisateurs/{userId}/toggle-statut`

**2. `updateUtilisateur()`** (ligne 141-178)
- Permet de mettre à jour le statut et le rôle d'un utilisateur
- Protection : empêche un admin de modifier son propre statut
- Route : `PUT /api/admin/utilisateurs/{userId}`

---

## ✅ Modifications Frontend

### 1. src/lib/api.ts

#### Nouvelles fonctions API ajoutées :

```typescript
export const adminAPI = {
  // ... fonctions existantes
  toggleUserStatus: (userId: number | string) => 
    api.post(`/admin/utilisateurs/${userId}/toggle-statut`),
  updateUser: (userId: number | string, data: { actif?: boolean; role?: string }) =>
    api.put(`/admin/utilisateurs/${userId}`, data),
};
```

---

### 2. src/components/Tuteurs/MesEleves.tsx

#### Modifications apportées :

**1. Interface `Eleve` mise à jour** (ligne 22)
- Ajout du champ `userId?: string | number;` pour stocker l'ID de l'utilisateur User

**2. Mapping des données** (lignes 155, 177)
- Ajout de `userId: e.user_id || e.id` pour les tuteurs
- Ajout de `userId: e.user_id || e.user?.id || e.id` pour les élèves

**3. Bouton d'activation/désactivation** (lignes 667-696)
- Ajout d'un bouton "Activer" ou "Désactiver" à côté du statut
- Visible uniquement pour les administrateurs
- Couleur verte pour "Activer" (utilisateurs inactifs)
- Couleur rouge pour "Désactiver" (utilisateurs actifs)
- Icônes `CheckCircle` et `XCircle` pour améliorer l'UX
- Confirmation avant modification
- Rechargement automatique des données après modification

---

## 🎯 Fonctionnalités

### Pour l'Administrateur

1. **Visualisation du statut** :
   - Badge vert "actif" pour les utilisateurs actifs
   - Badge gris "inactif" pour les utilisateurs inactifs

2. **Activation d'un utilisateur** :
   - Cliquer sur le bouton "Activer" (vert) à côté du statut "inactif"
   - Confirmation requise
   - L'utilisateur devient actif immédiatement

3. **Désactivation d'un utilisateur** :
   - Cliquer sur le bouton "Désactiver" (rouge) à côté du statut "actif"
   - Confirmation requise
   - L'utilisateur devient inactif immédiatement

4. **Protection** :
   - Un admin ne peut pas modifier son propre statut
   - Message d'erreur affiché si tentative

---

## 📝 Routes API Backend

### POST /api/admin/utilisateurs/{userId}/toggle-statut
- **Description** : Basculer le statut actif/inactif d'un utilisateur
- **Paramètres** : `userId` (dans l'URL)
- **Réponse** :
  ```json
  {
    "success": true,
    "message": "Utilisateur activé avec succès" ou "Utilisateur désactivé avec succès",
    "utilisateur": { ... }
  }
  ```

### PUT /api/admin/utilisateurs/{userId}
- **Description** : Mettre à jour un utilisateur
- **Paramètres** : 
  - `userId` (dans l'URL)
  - Body : `{ "actif": boolean, "role": string }`
- **Réponse** :
  ```json
  {
    "success": true,
    "message": "Utilisateur mis à jour avec succès",
    "utilisateur": { ... }
  }
  ```

---

## ✅ Sécurité

- ✅ Seuls les administrateurs peuvent activer/désactiver les utilisateurs
- ✅ Un admin ne peut pas modifier son propre statut
- ✅ Vérification de l'authentification via middleware `auth:api`
- ✅ Vérification du rôle via middleware `role:admin`

---

## 🎨 Interface Utilisateur

### Affichage du statut

**Avant** :
```
Statut: inactif
```

**Après** :
```
Statut: [inactif] [✓ Activer]
Statut: [actif] [✗ Désactiver]
```

### Boutons

- **Bouton "Activer"** : Fond vert, icône CheckCircle
- **Bouton "Désactiver"** : Fond rouge, icône XCircle
- **Confirmation** : Popup de confirmation avant modification

---

## 📱 Responsivité

- ✅ Boutons adaptatifs pour mobile et desktop
- ✅ Espacement optimisé
- ✅ Textes tronqués si nécessaire

---

## 🚀 Utilisation

1. **Se connecter en tant qu'admin**
2. **Aller dans "Utilisateurs"** (onglet dans MesEleves)
3. **Visualiser les utilisateurs** (tuteurs et élèves)
4. **Cliquer sur "Activer" ou "Désactiver"** à côté du statut
5. **Confirmer l'action**
6. **L'utilisateur est immédiatement activé/désactivé**

---

**Date d'implémentation** : 2024

