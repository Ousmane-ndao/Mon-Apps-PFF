# 🏗️ Architecture Laravel Complète - Kay diague.sn

## 📋 **Vue d'Ensemble**

### **Stack Technique**
```
Backend: Laravel 10 + JWT Auth + MySQL
API: RESTful avec authentification JWT
Sécurité: Middleware de rôles + Rate limiting
Paiements: Orange Money + Wave + Stripe
Tests: PHPUnit (Feature + Unit)
```

## 🗄️ **Architecture Base de Données MySQL**

### **Tables Principales**
```sql
users (id, nom, prenom, email, role, telephone, avatar_url)
├── tuteurs (user_id, presentation, experience, tarifs, statut)
├── eleves (user_id, niveau_etudes, objectifs, progression)
├── sessions (tuteur_id, eleve_id, date_debut, prix, statut)
├── cours (tuteur_id, matiere_id, titre, description, prix)
├── ressources (session_id/cours_id, fichier_url, type)
├── evaluations (session_id, note_globale, criteres, commentaire)
├── paiements (user_id, montant, methode, statut, reference)
├── reservations (eleve_id, tuteur_id, date_souhaitee, statut)
└── niveaux_scolaires (nom, cycle, ordre) // 6ème → Terminale
```

### **Relations Clés**
- **User** → hasOne(Tuteur/Eleve)
- **Tuteur** → hasMany(Sessions, Cours)
- **Session** → belongsTo(Tuteur, Eleve, Cours)
- **Session** → hasMany(Ressources, Evaluations)

## 🔐 **Authentification & Sécurité**

### **JWT Authentication**
```php
// Login
POST /api/auth/login
{
  "email": "tuteur@kaydiague.sn",
  "password": "password"
}

// Response
{
  "success": true,
  "token": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": { "id": 1, "role": "tuteur", ... },
  "expires_in": 3600
}
```

### **Middleware de Rôles**
```php
Route::middleware('role:tuteur,admin')->group(function () {
    Route::post('sessions', [SessionController::class, 'store']);
    Route::put('sessions/{session}', [SessionController::class, 'update']);
});
```

### **Rate Limiting**
- **60 requêtes/minute** par utilisateur authentifié
- **10 requêtes/minute** pour les endpoints sensibles (paiements)
- **Protection CSRF** pour les formulaires web

## 🎯 **API RESTful Complète**

### **Sessions (CRUD Complet)**
```php
GET    /api/sessions              // Liste des sessions
POST   /api/sessions              // Créer session (tuteur only)
GET    /api/sessions/{id}         // Détails session
PUT    /api/sessions/{id}         // Modifier session (tuteur only)
DELETE /api/sessions/{id}         // Annuler session (tuteur only)
POST   /api/sessions/{id}/rejoindre // Rejoindre session
```

### **Ressources (CRUD Complet)**
```php
GET    /api/ressources            // Liste ressources
POST   /api/ressources            // Ajouter ressource + upload
GET    /api/ressources/{id}       // Détails ressource
PUT    /api/ressources/{id}       // Modifier ressource
DELETE /api/ressources/{id}       // Supprimer ressource
GET    /api/ressources/{id}/telecharger // Télécharger fichier
```

### **Paiements Locaux**
```php
POST   /api/paiements             // Initier paiement (OM/Wave/Stripe)
GET    /api/paiements/{id}/statut // Vérifier statut
GET    /api/paiements/export/revenus // Export CSV/PDF (tuteur)
POST   /api/webhooks/orange-money // Webhook Orange Money
POST   /api/webhooks/wave         // Webhook Wave
```

### **Recherche Tuteurs**
```php
GET /api/tuteurs?recherche=math&niveau=Lycée&tarif_min=5000&note_min=4.5
```

## 💳 **Intégration Paiements Locaux**

### **Orange Money Service**
```php
class OrangeMoneyService {
    public function initierPaiement(array $donnees): array
    {
        // 1. Appel API Orange Money
        // 2. Génération code USSD
        // 3. Retour référence transaction
        return [
            'success' => true,
            'reference' => 'OM240116001',
            'ussd_code' => '#144*1*7500*123456#'
        ];
    }
}
```

### **Wave Service**
```php
class WaveService {
    public function initierPaiement(array $donnees): array
    {
        // 1. Appel API Wave
        // 2. Génération lien de paiement
        // 3. Retour référence transaction
    }
}
```

## 📊 **Export des Revenus**

### **CSV Export**
```php
public function exporterRevenus(Request $request): JsonResponse
{
    $tuteur = auth()->user()->tuteur;
    $sessions = $tuteur->sessions()->terminee()->get();
    
    $donnees = $sessions->map(function ($session) {
        return [
            'Date' => $session->date_heure_debut->format('d/m/Y'),
            'Élève' => $session->eleve->user->nom_complet,
            'Matière' => $session->cours->matiere->nom,
            'Prix Brut' => $session->prix,
            'Commission (15%)' => $session->prix * 0.15,
            'Prix Net' => $session->prix * 0.85,
        ];
    });

    return response()->json([
        'filename' => 'revenus_' . now()->format('Y-m-d') . '.csv',
        'content' => base64_encode($this->genererCSV($donnees))
    ]);
}
```

## 🧪 **Tests Automatisés**

### **Tests Feature**
- ✅ **SessionTest** : CRUD sessions + autorisations
- ✅ **RessourceTest** : Upload + CRUD ressources
- ✅ **PaiementTest** : Paiements Orange Money/Wave
- ✅ **AuthTest** : Inscription/connexion/JWT

### **Tests Unit**
- ✅ **UserTest** : Modèle utilisateur + relations
- ✅ **TuteurTest** : Calculs revenus + statistiques
- ✅ **SessionTest** : Logique métier sessions

### **Commandes de Test**
```bash
# Tous les tests
php artisan test

# Tests spécifiques
php artisan test --filter SessionTest
php artisan test tests/Feature/RessourceTest.php

# Coverage
php artisan test --coverage
```

## 🚀 **Déploiement & Performance**

### **Optimisations**
- **Index MySQL** sur colonnes fréquemment requêtées
- **Cache Redis** pour sessions et tuteurs
- **Queue Jobs** pour emails et notifications
- **Storage S3** pour fichiers en production

### **Monitoring**
- **Logs structurés** avec contexte utilisateur
- **Métriques** : temps de réponse, erreurs, paiements
- **Alertes** : échecs de paiement, erreurs critiques

## 📱 **Préparation Mobile**

### **API Mobile-Ready**
- **Endpoints optimisés** pour mobile
- **Pagination** légère
- **Compression** des réponses JSON
- **Offline support** via cache

### **Notifications Push**
```php
// Laravel Echo + Pusher
broadcast(new SessionProgrammee($session))->toOthers();
```

## 🎯 **Roadmap Technique**

### **Phase 1 (MVP) - 4 semaines**
- ✅ API Authentication JWT
- ✅ CRUD Sessions + Ressources
- ✅ Paiements Orange Money/Wave
- ✅ Export revenus CSV/PDF

### **Phase 2 (Complet) - 8 semaines**
- 🔄 Chat temps réel (Laravel Echo)
- 🔄 Notifications push
- 🔄 App mobile (Flutter/React Native)
- 🔄 Analytics avancées

### **Phase 3 (Scale) - 12+ semaines**
- 🔄 Microservices
- 🔄 CDN pour vidéos
- 🔄 IA recommandations
- 🔄 Multi-tenant

## 💰 **Modèle Économique API**

### **Commission Automatique**
```php
// Calcul automatique lors du paiement
$commission = $montant * 0.15; // 15%
$montantNet = $montant - $commission;

Paiement::create([
    'montant' => $montant,
    'frais_plateforme' => $commission,
    'montant_net' => $montantNet,
]);
```

### **Revenus Tracking**
- **Dashboard admin** : revenus globaux
- **Dashboard tuteur** : revenus personnels
- **Export automatique** : CSV/PDF/Excel
- **Facturation** : génération automatique

---

## 🎯 **Pitch Technique Investisseur**

**Kay diague.sn** : Plateforme EdTech complète avec architecture Laravel moderne, paiements mobiles intégrés (Orange Money/Wave), et API prête pour le mobile.

**Stack :** Laravel 10 + MySQL + JWT + Tests automatisés
**Sécurité :** Middleware de rôles + Rate limiting + Validation stricte
**Paiements :** Orange Money + Wave + Stripe (frais 1-2.5%)
**Performance :** Index optimisés + Cache Redis + Queue Jobs
**Mobile :** API RESTful prête pour Flutter/React Native

**Différenciation technique :** Seule plateforme EdTech au Sénégal avec intégration native Orange Money/Wave et architecture scalable pour 100k+ utilisateurs.