# Guide de Test - Système de Paiement pour Réservations

## Vue d'ensemble
Ce guide explique comment tester le système de paiement pour les réservations, depuis la création d'une réservation jusqu'à l'accès au contenu du cours après paiement.

## Fonctionnalités Implémentées

### 1. Modal de Paiement (`ModalPaiementReservation.tsx`)
- ✅ Affichage du montant total
- ✅ Calcul et affichage de la commission plateforme (20%)
- ✅ Calcul et affichage du montant tuteur (80%)
- ✅ Sélection de méthode de paiement (Orange Money, Wave, Carte Bancaire)
- ✅ Saisie du numéro de téléphone pour les paiements mobiles
- ✅ Confirmation avant paiement
- ✅ Vérification du statut du paiement en temps réel
- ✅ Messages de succès/erreur

### 2. Intégration dans la Liste des Sessions (`VoirToutesSessions.tsx`)
- ✅ Badge visuel "Paiement requis" sur les réservations en attente
- ✅ Bouton "Payer" (icône carte de crédit) sur chaque réservation
- ✅ Bouton "Payer" dans le modal de détails
- ✅ Message de guidance pour l'étape 3 (paiement)
- ✅ Indicateur visuel (fond orange) pour les réservations nécessitant un paiement

### 3. Backend (`PaiementController.php`, `Reservation.php`)
- ✅ Route `/api/reservations/{reservation}/paiement` pour payer une réservation
- ✅ Calcul automatique de la commission (20% admin, 80% tuteur)
- ✅ Vérification des permissions (seuls les élèves peuvent payer leurs réservations)
- ✅ Vérification qu'il n'y a pas déjà un paiement réussi
- ✅ Relation `paiements()` dans le modèle `Reservation`
- ✅ Chargement des paiements avec les réservations dans l'API

## Étapes de Test

### Prérequis
1. Avoir un compte élève créé
2. Avoir un compte tuteur créé et validé
3. Avoir créé un cours
4. Le serveur backend doit être démarré (`php artisan serve`)
5. Le serveur frontend doit être démarré (`npm run dev`)

### Test 1 : Créer une Réservation
1. Connectez-vous en tant qu'**élève**
2. Allez dans "Trouver un Tuteur" ou "Réserver une Session"
3. Trouvez un tuteur qui donne le cours souhaité
4. Réservez une session (sélectionnez un créneau, remplissez les détails)
5. ✅ Vérifiez que la réservation est créée avec succès

### Test 2 : Voir la Réservation en Attente de Paiement
1. Allez dans "Mes Sessions" (`toutes-sessions`)
2. ✅ Vérifiez que vous voyez un message de guidance "Étape 3 : Payer pour accéder au cours"
3. ✅ Vérifiez que votre réservation apparaît avec :
   - Un badge orange "Paiement requis - X CFA"
   - Un fond orange clair
   - Un bouton avec l'icône de carte de crédit (💳)
   - Le statut "Réservation en attente"

### Test 3 : Ouvrir le Modal de Paiement
1. Cliquez sur le bouton avec l'icône de carte de crédit (💳) sur votre réservation
   - OU cliquez sur "Voir les détails" puis sur le bouton "Payer"
2. ✅ Vérifiez que le modal s'ouvre avec :
   - Le titre "Payer la Réservation"
   - Le nom du cours et du tuteur
   - Un encadré bleu montrant la répartition du paiement :
     - Montant total : X CFA
     - Commission plateforme (20%) : Y CFA
     - Montant tuteur (80%) : Z CFA

### Test 4 : Sélectionner une Méthode de Paiement
1. Dans le modal, sélectionnez une méthode de paiement :
   - Orange Money
   - Wave
   - Carte Bancaire
2. ✅ Vérifiez que :
   - Les méthodes de paiement sont sélectionnables
   - Pour Orange Money et Wave, un champ "Numéro de téléphone" apparaît
   - Pour Carte Bancaire, pas de champ téléphone
   - Le résumé du paiement est affiché en bas

### Test 5 : Confirmer le Paiement
1. Remplissez le numéro de téléphone (si nécessaire)
2. Cliquez sur "Continuer"
3. ✅ Vérifiez que la page de confirmation s'affiche avec :
   - La méthode sélectionnée
   - Le numéro de téléphone (si applicable)
   - Le montant total
4. Cliquez sur "Confirmer le Paiement"
5. ✅ Vérifiez que :
   - Un spinner de chargement s'affiche
   - Le message "Traitement en cours..." apparaît

### Test 6 : Vérifier le Statut du Paiement
1. Attendez quelques secondes
2. ✅ Vérifiez que :
   - Soit le paiement est réussi (message de succès)
   - Soit le paiement est en attente de vérification
   - Le modal se ferme automatiquement après succès
   - La liste des sessions se met à jour

### Test 7 : Vérifier l'Accès au Cours Après Paiement
1. Après un paiement réussi, allez dans "Mes Cours"
2. ✅ Vérifiez que :
   - Le cours réservé est visible
   - Vous pouvez cliquer sur "Voir le contenu"
   - Vous avez accès aux leçons du cours
   - Le badge "Paiement requis" a disparu

### Test 8 : Vérifier la Commission dans le Backend
1. Connectez-vous en tant qu'**admin**
2. Allez dans la gestion des paiements
3. ✅ Vérifiez que :
   - Le paiement est enregistré avec le bon montant
   - La commission plateforme (20%) est correctement calculée
   - Le montant net tuteur (80%) est correctement calculé
   - Les métadonnées contiennent les détails de la répartition

## Points d'Attention

### Pour les Tests avec Orange Money/Wave
- Ces méthodes nécessitent une configuration réelle avec les API Orange Money et Wave
- En développement, vous pouvez simuler les réponses dans les services `OrangeMoneyService.php` et `WaveService.php`
- Le système vérifie périodiquement le statut du paiement (toutes les 3 secondes)

### Pour les Tests avec Carte Bancaire
- Stripe nécessite une clé API configurée
- En développement, vous pouvez simuler une réponse de succès immédiate

### Erreurs Possibles
- **"Cette réservation ne vous appartient pas"** : Vérifiez que vous êtes bien connecté en tant qu'élève qui a créé la réservation
- **"Cette réservation a déjà été payée"** : Vérifiez qu'il n'y a pas déjà un paiement réussi pour cette réservation
- **"Erreur lors du traitement du paiement"** : Vérifiez les logs du backend (`storage/logs/laravel.log`)

## Améliorations Futures
- [ ] Intégration réelle avec Orange Money API
- [ ] Intégration réelle avec Wave API
- [ ] Intégration réelle avec Stripe
- [ ] Notifications email après paiement réussi
- [ ] Page de reçu de paiement téléchargeable
- [ ] Historique des paiements pour les élèves
- [ ] Tableau de bord des revenus pour les tuteurs avec répartition commission

## Support
En cas de problème, vérifiez :
1. Les logs du backend : `backend/storage/logs/laravel.log`
2. La console du navigateur (F12) pour les erreurs JavaScript
3. Les réponses de l'API dans l'onglet Network (F12)

