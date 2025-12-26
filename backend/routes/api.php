<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\SessionController;
use App\Http\Controllers\RessourceController;
use App\Http\Controllers\PaiementController;
use App\Http\Controllers\TuteurController;
use App\Http\Controllers\EvaluationController;
use App\Http\Controllers\CoursController;
use App\Http\Controllers\ReservationController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\ReferenceController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\NiveauScolaireController;
use App\Http\Controllers\DisponibiliteController;
use App\Http\Controllers\LeconController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Routes publiques
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
});

// Route de refresh (accessible même avec token expiré, utilise le middleware jwt.refresh)
Route::post('auth/refresh', [AuthController::class, 'refresh'])->middleware('jwt.refresh');

// Routes protégées
Route::middleware('auth:api')->group(function () {
    
    // Authentification
    Route::prefix('auth')->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('profile', [AuthController::class, 'profile']);
        Route::put('profile', [AuthController::class, 'updateProfile']);
        Route::put('password', [AuthController::class, 'changePassword']);
        Route::post('avatar', [AuthController::class, 'uploadAvatar']);
    });

    // Notifications
    Route::prefix('notifications')->group(function () {
        Route::get('/', [AuthController::class, 'notifications']);
        Route::get('unread-count', [AuthController::class, 'unreadNotificationsCount']);
        Route::post('{notification}/read', [AuthController::class, 'markNotificationAsRead'])->where('notification', '[a-f0-9-]+');
        Route::post('read-all', [AuthController::class, 'markAllNotificationsAsRead']);
    });

    // Sessions
    Route::prefix('sessions')->group(function () {
        Route::get('/', [SessionController::class, 'index']);
        Route::post('/', [SessionController::class, 'store'])->middleware('role:tuteur');
        Route::get('{session}', [SessionController::class, 'show']);
        Route::put('{session}', [SessionController::class, 'update'])->middleware('role:tuteur,admin');
        Route::delete('{session}', [SessionController::class, 'destroy'])->middleware('role:tuteur,admin');
        Route::post('{session}/rejoindre', [SessionController::class, 'rejoindre']);
        Route::get('statistiques/global', [SessionController::class, 'statistiques']);
    });

    // Ressources
    Route::prefix('ressources')->group(function () {
        Route::get('/', [RessourceController::class, 'index']);
        Route::post('/', [RessourceController::class, 'store']);
        Route::get('{ressource}', [RessourceController::class, 'show']);
        Route::put('{ressource}', [RessourceController::class, 'update']);
        Route::delete('{ressource}', [RessourceController::class, 'destroy']);
        Route::get('{ressource}/telecharger', [RessourceController::class, 'telecharger']);
    });

    // Paiements
    Route::prefix('paiements')->group(function () {
        Route::get('/', [PaiementController::class, 'index']);
        Route::post('/', [PaiementController::class, 'store']);
        Route::get('{paiement}/statut', [PaiementController::class, 'verifierStatut']);
        Route::get('export/revenus', [PaiementController::class, 'exporterRevenus'])->middleware('role:tuteur');
        Route::get('commissions', [PaiementController::class, 'commissionsAdmin'])->middleware('role:admin');
    });

    // Tuteurs
    Route::prefix('tuteurs')->group(function () {
        Route::get('/', [TuteurController::class, 'index']); // Recherche publique
        Route::get('{tuteur}', [TuteurController::class, 'show']);
        Route::get('mes-eleves/liste', [TuteurController::class, 'mesEleves'])->middleware('role:tuteur');
        Route::get('statistiques/niveaux', [TuteurController::class, 'statistiquesNiveaux'])->middleware('role:tuteur');
    });

    // Évaluations
    Route::prefix('evaluations')->group(function () {
        Route::get('/', [EvaluationController::class, 'index']);
        Route::post('/', [EvaluationController::class, 'store']);
        Route::get('{evaluation}', [EvaluationController::class, 'show']);
        Route::put('{evaluation}', [EvaluationController::class, 'update']);
        Route::delete('{evaluation}', [EvaluationController::class, 'destroy']);
    });

    // Cours
    Route::prefix('cours')->group(function () {
        Route::get('/', [CoursController::class, 'index']);
        Route::post('/', [CoursController::class, 'store'])->middleware('role:tuteur,admin');
        Route::get('{cours}', [CoursController::class, 'show']);
        Route::put('{cours}', [CoursController::class, 'update'])->middleware('role:tuteur,admin');
        Route::delete('{cours}', [CoursController::class, 'destroy'])->middleware('role:tuteur,admin');
        
        // Routes pour les leçons d'un cours
        Route::get('{cours}/lecons', [LeconController::class, 'index']);
        Route::post('{cours}/lecons', [LeconController::class, 'store'])->middleware('role:tuteur,admin');
    });
    
    // Routes pour les leçons (gestion directe)
    Route::prefix('lecons')->group(function () {
        Route::get('{lecon}', [LeconController::class, 'show']);
        Route::put('{lecon}', [LeconController::class, 'update'])->middleware('role:tuteur,admin');
        Route::delete('{lecon}', [LeconController::class, 'destroy'])->middleware('role:tuteur,admin');
        Route::post('reorder', [LeconController::class, 'reorder'])->middleware('role:tuteur,admin');
    });

    // Réservations
    Route::prefix('reservations')->group(function () {
        Route::get('/', [ReservationController::class, 'index']);
        Route::post('/', [ReservationController::class, 'store'])->middleware('role:eleve');
        Route::get('{reservation}', [ReservationController::class, 'show']);
        Route::put('{reservation}/confirmer', [ReservationController::class, 'confirmer'])->middleware('role:tuteur');
        Route::put('{reservation}/annuler', [ReservationController::class, 'annuler']);
        Route::post('{reservation}/paiement', [PaiementController::class, 'payerReservation'])->middleware('role:eleve');
    });

    // Messages
    Route::prefix('messages')->group(function () {
        Route::get('conversations', [MessageController::class, 'conversations']);
        Route::get('conversation/{participantId}', [MessageController::class, 'messages']);
        Route::post('/', [MessageController::class, 'store']);
    });

    // Routes de référence (matières, niveaux, etc.)
    Route::prefix('references')->group(function () {
        Route::get('matieres', [ReferenceController::class, 'matieres']);
        Route::get('niveaux', [ReferenceController::class, 'niveaux']);
    });

    // Niveaux scolaires (admin uniquement pour CRUD)
    Route::prefix('niveaux-scolaires')->group(function () {
        Route::get('/', [NiveauScolaireController::class, 'index']);
        Route::get('statistiques', [NiveauScolaireController::class, 'statistiques']);
        Route::get('{niveauScolaire}', [NiveauScolaireController::class, 'show']);
        Route::post('/', [NiveauScolaireController::class, 'store'])->middleware('role:admin');
        Route::put('{niveauScolaire}', [NiveauScolaireController::class, 'update'])->middleware('role:admin');
        Route::delete('{niveauScolaire}', [NiveauScolaireController::class, 'destroy'])->middleware('role:admin');
    });

    // Disponibilités des tuteurs
    Route::prefix('disponibilites')->group(function () {
        Route::get('/', [DisponibiliteController::class, 'index']);
        Route::post('/', [DisponibiliteController::class, 'store'])->middleware('role:tuteur');
        Route::get('verifier', [DisponibiliteController::class, 'verifierDisponibilite']);
        Route::put('{disponibilite}', [DisponibiliteController::class, 'update'])->middleware('role:tuteur,admin');
        Route::delete('{disponibilite}', [DisponibiliteController::class, 'destroy'])->middleware('role:tuteur,admin');
    });

    // Routes administrateur
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('dashboard', [AdminController::class, 'dashboard']);
        Route::get('utilisateurs', [AdminController::class, 'utilisateurs']);
        Route::get('statistiques', [AdminController::class, 'statistiques']);
        Route::post('export/{type}', [AdminController::class, 'export']);
        Route::post('utilisateurs/{userId}/toggle-statut', [AdminController::class, 'toggleStatutUtilisateur']);
        Route::put('utilisateurs/{userId}', [AdminController::class, 'updateUtilisateur']);
        
        // Gestion des tuteurs en attente de validation
        Route::get('tuteurs/en-attente', [AdminController::class, 'tuteursEnAttente']);
        Route::get('tuteurs/{tuteurId}', [AdminController::class, 'voirTuteur']);
        Route::get('tuteurs/{tuteurId}/cv', [AdminController::class, 'telechargerCV']);
        Route::get('tuteurs/{tuteurId}/piece-identite', [AdminController::class, 'telechargerPieceIdentite']);
        Route::post('tuteurs/{tuteurId}/valider', [AdminController::class, 'validerTuteur']);
        Route::post('tuteurs/{tuteurId}/rejeter', [AdminController::class, 'rejeterTuteur']);
    });
});

// Webhooks (sans authentification)
Route::prefix('webhooks')->group(function () {
    Route::post('orange-money', [PaiementController::class, 'webhookOrangeMoney']);
    Route::post('wave', [PaiementController::class, 'webhookWave']);
    Route::post('stripe', [PaiementController::class, 'webhookStripe']);
});