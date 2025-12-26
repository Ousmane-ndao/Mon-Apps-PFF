# ✅ Vérification des Permissions entre Tuteurs et Élèves

## 📋 Résumé des Permissions

### ✅ **Tuteurs** - Ce qu'ils peuvent faire :

1. **Créer des sessions** ✅
   - Route backend : `POST /api/sessions` (middleware: `role:tuteur`)
   - Frontend : Bouton "Nouvelle Session" visible dans `ModulePlanification.tsx` et `MesEleves.tsx`
   - Vérification backend : `SessionController::store()` vérifie `role === 'tuteur'`

2. **Voir leurs sessions** ✅
   - Route backend : `GET /api/sessions` (filtre par `tuteur_id`)
   - Frontend : Toutes les pages affichent uniquement les sessions du tuteur connecté
   - Vérification backend : `SessionController::index()` filtre par `tuteur_id`

3. **Modifier leurs sessions** ✅
   - Route backend : `PUT /api/sessions/{id}` (middleware: `role:tuteur,admin`)
   - Frontend : Boutons "Modifier" visibles uniquement pour les tuteurs dans `VoirToutesSessions.tsx` et `MesEleves.tsx`
   - Vérification backend : `peutModifierSession()` vérifie que `session.tuteur_id === user.tuteur.id`

4. **Supprimer leurs sessions** ✅
   - Route backend : `DELETE /api/sessions/{id}` (middleware: `role:tuteur,admin`)
   - Frontend : Boutons "Supprimer" visibles uniquement pour les tuteurs dans `VoirToutesSessions.tsx` et `MesEleves.tsx`
   - Vérification backend : `peutModifierSession()` vérifie que `session.tuteur_id === user.tuteur.id`

5. **Confirmer des réservations** ✅
   - Route backend : `POST /api/reservations/{id}/confirmer`
   - Frontend : Bouton "Confirmer" visible pour les tuteurs dans `VoirToutesSessions.tsx`
   - Les réservations confirmées créent automatiquement une session

6. **Rejoindre leurs sessions** ✅
   - Route backend : `POST /api/sessions/{id}/rejoindre`
   - Frontend : Bouton "Rejoindre" visible pour les tuteurs
   - Vérification backend : `peutAccederSession()` vérifie que `session.tuteur_id === user.tuteur.id`

---

### ✅ **Élèves** - Ce qu'ils peuvent faire :

1. **Réserver des sessions** ✅
   - Route backend : `POST /api/reservations` (middleware: `role:eleve`)
   - Frontend : Bouton "Réserver une Session" visible dans `ModulePlanification.tsx` et `SystemeReservation.tsx`
   - Vérification backend : `ReservationController::store()` vérifie `role === 'eleve'`

2. **Voir leurs sessions** ✅
   - Route backend : `GET /api/sessions` (filtre par `eleve_id`)
   - Frontend : Toutes les pages affichent uniquement les sessions de l'élève connecté
   - Vérification backend : `SessionController::index()` filtre par `eleve_id`

3. **Annuler leurs réservations en attente** ✅
   - Route backend : `POST /api/reservations/{id}/annuler`
   - Frontend : Bouton "Annuler" visible pour les élèves dans `VoirToutesSessions.tsx`
   - Vérification backend : `ReservationController::cancel()` vérifie que `reservation.eleve_id === user.eleve.id`

4. **Rejoindre leurs sessions (après paiement)** ✅
   - Route backend : `POST /api/sessions/{id}/rejoindre`
   - Frontend : Bouton "Rejoindre" visible pour les élèves (si paiement réussi)
   - Vérification backend : 
     - `peutAccederSession()` vérifie que `session.eleve_id === user.eleve.id`
     - `rejoindre()` vérifie que `session.aPaiementReussi(user.id)` pour les élèves

5. **Payer leurs sessions** ✅
   - Route backend : `POST /api/paiements`
   - Frontend : Bouton "Payer" visible pour les élèves dans `VoirToutesSessions.tsx`
   - Les élèves doivent payer avant d'accéder à la vidéo

---

### ❌ **Élèves** - Ce qu'ils NE peuvent PAS faire :

1. **Créer des sessions** ❌
   - Route backend : `POST /api/sessions` (middleware: `role:tuteur`)
   - Frontend : Bouton "Nouvelle Session" caché pour les élèves
   - Vérification backend : `SessionController::store()` rejette si `role !== 'tuteur'`

2. **Modifier des sessions** ❌
   - Route backend : `PUT /api/sessions/{id}` (middleware: `role:tuteur,admin`)
   - Frontend : Boutons "Modifier" cachés pour les élèves
   - Vérification backend : `peutModifierSession()` retourne `false` pour les élèves

3. **Supprimer des sessions** ❌
   - Route backend : `DELETE /api/sessions/{id}` (middleware: `role:tuteur,admin`)
   - Frontend : Boutons "Supprimer" cachés pour les élèves
   - Vérification backend : `peutModifierSession()` retourne `false` pour les élèves

4. **Accéder à des sessions d'autres élèves** ❌
   - Route backend : `GET /api/sessions/{id}` 
   - Vérification backend : `peutAccederSession()` vérifie que `session.eleve_id === user.eleve.id`

5. **Confirmer des réservations** ❌
   - Route backend : `POST /api/reservations/{id}/confirmer`
   - Frontend : Bouton "Confirmer" caché pour les élèves
   - Seuls les tuteurs peuvent confirmer les réservations

---

### ❌ **Tuteurs** - Ce qu'ils NE peuvent PAS faire :

1. **Modifier les sessions d'autres tuteurs** ❌
   - Route backend : `PUT /api/sessions/{id}`
   - Vérification backend : `peutModifierSession()` vérifie que `session.tuteur_id === user.tuteur.id`

2. **Supprimer les sessions d'autres tuteurs** ❌
   - Route backend : `DELETE /api/sessions/{id}`
   - Vérification backend : `peutModifierSession()` vérifie que `session.tuteur_id === user.tuteur.id`

3. **Accéder à des sessions d'autres tuteurs** ❌
   - Route backend : `GET /api/sessions/{id}`
   - Vérification backend : `peutAccederSession()` vérifie que `session.tuteur_id === user.tuteur.id`

4. **Annuler des réservations d'élèves** ❌
   - Route backend : `POST /api/reservations/{id}/annuler`
   - Seuls les élèves peuvent annuler leurs propres réservations

---

## 🔒 Sécurité Backend

### Vérifications dans `SessionController.php` :

1. **`store()` - Création de session** :
   ```php
   if ($user->role !== 'tuteur') {
       return response()->json(['message' => 'Seuls les tuteurs peuvent créer des sessions'], 403);
   }
   ```

2. **`update()` - Modification de session** :
   ```php
   if (!$this->peutModifierSession($user, $session)) {
       return response()->json(['message' => 'Modification non autorisée'], 403);
   }
   ```

3. **`destroy()` - Suppression de session** :
   ```php
   if (!$this->peutModifierSession($user, $session)) {
       return response()->json(['message' => 'Suppression non autorisée'], 403);
   }
   ```

4. **`peutModifierSession()` - Vérification des permissions** :
   ```php
   private function peutModifierSession($user, $session): bool
   {
       if ($user->role === 'admin') return true;
       if ($user->role === 'tuteur' && $user->tuteur) {
           return $session->tuteur_id === $user->tuteur->id;
       }
       // Les élèves ne peuvent jamais modifier de sessions
       return false;
   }
   ```

5. **`peutAccederSession()` - Vérification d'accès** :
   ```php
   private function peutAccederSession($user, $session): bool
   {
       if ($user->role === 'admin') return true;
       if ($user->role === 'tuteur' && $user->tuteur) {
           return $session->tuteur_id === $user->tuteur->id;
       }
       if ($user->role === 'eleve' && $user->eleve) {
           return $session->eleve_id === $user->eleve->id;
       }
       return false;
   }
   ```

---

## 🎨 Sécurité Frontend

### Vérifications dans les composants React :

1. **`ModulePlanification.tsx`** :
   ```typescript
   {utilisateurConnecte?.role === 'tuteur' && (
     <button onClick={() => naviguerVers('mes-cours')}>
       Nouvelle Session
     </button>
   )}
   {utilisateurConnecte?.role === 'eleve' && (
     <button onClick={() => naviguerVers('reservations')}>
       Réserver une Session
     </button>
   )}
   ```

2. **`MesEleves.tsx`** :
   ```typescript
   {utilisateurConnecte?.role === 'tuteur' && (
     <button onClick={() => setModalSession({ type: 'create' })}>
       Nouvelle Session
     </button>
   )}
   ```

3. **`VoirToutesSessions.tsx`** :
   ```typescript
   {utilisateurConnecte?.role === 'tuteur' && session.statut === 'programmee' && (
     <>
       <button onClick={...}>Modifier</button>
       <button onClick={...}>Supprimer</button>
     </>
   )}
   {utilisateurConnecte?.role === 'eleve' && session.type === 'reservation' && (
     <button onClick={...}>Annuler</button>
   )}
   ```

---

## ✅ Tests de Vérification

### Tests à effectuer :

1. **En tant que Tuteur** :
   - ✅ Créer une session
   - ✅ Voir ses sessions
   - ✅ Modifier ses sessions
   - ✅ Supprimer ses sessions
   - ✅ Confirmer des réservations
   - ❌ Modifier une session d'un autre tuteur (doit être rejeté)
   - ❌ Supprimer une session d'un autre tuteur (doit être rejeté)

2. **En tant qu'Élève** :
   - ✅ Réserver une session
   - ✅ Voir ses sessions
   - ✅ Annuler une réservation en attente
   - ✅ Rejoindre une session après paiement
   - ❌ Créer une session (doit être rejeté)
   - ❌ Modifier une session (doit être rejeté)
   - ❌ Supprimer une session (doit être rejeté)
   - ❌ Confirmer une réservation (doit être rejeté)

---

## 🎯 Conclusion

Toutes les permissions sont correctement implémentées avec :
- ✅ **Double vérification** : Frontend (UI) + Backend (API)
- ✅ **Isolation des données** : Chaque utilisateur ne voit que ses propres données
- ✅ **Protection contre les accès non autorisés** : Vérifications dans le contrôleur
- ✅ **Interface utilisateur adaptée** : Boutons cachés selon le rôle
- ✅ **Sécurité renforcée** : Les vérifications backend empêchent les accès même si le frontend est modifié

Les tuteurs peuvent gérer leurs sessions, et les élèves peuvent réserver et participer à leurs sessions. Les permissions sont correctement séparées et sécurisées.

