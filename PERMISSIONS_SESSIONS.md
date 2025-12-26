# 🔐 Permissions pour la Création de Sessions

## 📋 Règles de Permissions

### ✅ **Qui peut créer des sessions ?**

**Seuls les TUTEURS peuvent créer des sessions.**

### ❌ **Qui ne peut PAS créer des sessions ?**

- **Admins** : Ils peuvent voir toutes les sessions mais ne peuvent pas les créer
- **Élèves** : Ils peuvent réserver des sessions mais ne peuvent pas les créer directement

---

## 🔍 Détails Techniques

### Backend

#### Route API (`backend/routes/api.php`)
```php
Route::post('/', [SessionController::class, 'store'])->middleware('role:tuteur');
```
- Seuls les utilisateurs avec le rôle `tuteur` peuvent accéder à cette route

#### Contrôleur (`backend/app/Http/Controllers/SessionController.php`)
```php
// Vérifier que l'utilisateur est un tuteur
if ($user->role !== 'tuteur') {
    return response()->json([
        'success' => false,
        'message' => 'Seuls les tuteurs peuvent créer des sessions'
    ], 403);
}
```
- Vérification explicite dans le contrôleur pour rejeter les admins

### Frontend

#### Composant `MesEleves.tsx`
```typescript
{/* Seuls les tuteurs peuvent créer des sessions */}
{utilisateurConnecte?.role === 'tuteur' && (
  <button onClick={() => setModalSession({ type: 'create' })}>
    Nouvelle Session
  </button>
)}
```
- Le bouton "Nouvelle Session" est affiché uniquement pour les tuteurs

#### Composant `ModulePlanification.tsx`
```typescript
{utilisateurConnecte?.role === 'tuteur' && (
  <button onClick={() => naviguerVers('mes-cours')}>
    Nouvelle Session
  </button>
)}
```
- Le bouton redirige vers "Mes Cours" pour créer une session complète

---

## 📊 Rôles et Permissions

| Action | Tuteur | Admin | Élève |
|--------|--------|-------|-------|
| **Créer une session** | ✅ | ❌ | ❌ |
| **Voir ses sessions** | ✅ | ❌ | ❌ |
| **Voir toutes les sessions** | ❌ | ✅ | ❌ |
| **Modifier une session** | ✅ (ses sessions) | ✅ (toutes) | ❌ |
| **Supprimer une session** | ✅ (ses sessions) | ✅ (toutes) | ❌ |
| **Réserver une session** | ❌ | ❌ | ✅ |

---

## 🎯 Logique Métier

### Pourquoi seuls les tuteurs peuvent créer des sessions ?

1. **Propriété** : Une session représente un cours donné par un tuteur spécifique
2. **Responsabilité** : Le tuteur est responsable du contenu et de la qualité de la session
3. **Relation** : Une session lie un tuteur à un élève via `tuteur_id` et `eleve_id`
4. **Cohérence** : Un admin n'est pas un tuteur et ne peut pas donner de cours

### Que peuvent faire les admins ?

- **Voir toutes les sessions** : Pour le monitoring et les statistiques
- **Modifier des sessions** : Pour corriger des erreurs ou gérer les conflits
- **Supprimer des sessions** : Pour la gestion administrative
- **Voir les statistiques** : Pour analyser l'utilisation de la plateforme

### Que peuvent faire les élèves ?

- **Réserver des sessions** : Via le système de réservation
- **Voir leurs sessions** : Les sessions qu'ils ont réservées
- **Rejoindre les sessions** : Une fois le paiement effectué
- **Évaluer les sessions** : Après la fin de la session

---

## 🔧 Implémentation

### Changements Effectués

1. **Route API** : Modifiée pour ne permettre que les tuteurs (`role:tuteur`)
2. **Frontend `MesEleves.tsx`** : Bouton "Nouvelle Session" caché pour les admins
3. **Contrôleur** : Vérification explicite du rôle `tuteur`

### Sécurité

- **Double vérification** : Route middleware + vérification dans le contrôleur
- **Frontend** : Bouton caché pour les rôles non autorisés
- **Backend** : Rejet explicite des requêtes non autorisées

---

## ✅ Tests Recommandés

1. **En tant que Tuteur** :
   - ✅ Vérifier que le bouton "Nouvelle Session" est visible
   - ✅ Créer une session avec succès
   - ✅ Voir uniquement ses propres sessions

2. **En tant qu'Admin** :
   - ✅ Vérifier que le bouton "Nouvelle Session" n'est PAS visible
   - ✅ Voir toutes les sessions
   - ✅ Modifier/supprimer n'importe quelle session
   - ❌ Tentative de créer une session (doit être rejetée par le backend)

3. **En tant qu'Élève** :
   - ✅ Vérifier que le bouton "Nouvelle Session" n'est PAS visible
   - ✅ Voir uniquement ses sessions réservées
   - ✅ Réserver une session via le système de réservation

---

## 📝 Notes

- Les admins peuvent toujours voir toutes les sessions pour le monitoring
- Les admins peuvent modifier/supprimer des sessions pour la gestion administrative
- La création de sessions reste réservée aux tuteurs pour maintenir la cohérence métier
- Les élèves créent des sessions indirectement via les réservations (qui sont converties en sessions par le tuteur)

