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
    });

    // Sessions
    Route::prefix('sessions')->group(function () {
        Route::get('/', [SessionController::class, 'index']);
        Route::post('/', [SessionController::class, 'store'])->middleware('role:tuteur,admin');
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
    });

    // Réservations
    Route::prefix('reservations')->group(function () {
        Route::get('/', [ReservationController::class, 'index']);
        Route::post('/', [ReservationController::class, 'store'])->middleware('role:eleve');
        Route::get('{reservation}', [ReservationController::class, 'show']);
        Route::put('{reservation}/confirmer', [ReservationController::class, 'confirmer'])->middleware('role:tuteur');
        Route::put('{reservation}/annuler', [ReservationController::class, 'annuler']);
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

    // Routes administrateur
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('dashboard', [AdminController::class, 'dashboard']);
        Route::get('utilisateurs', [AdminController::class, 'utilisateurs']);
        Route::get('statistiques', [AdminController::class, 'statistiques']);
        Route::post('export/{type}', [AdminController::class, 'export']);
    });
});

// Webhooks (sans authentification)
Route::prefix('webhooks')->group(function () {
    Route::post('orange-money', [PaiementController::class, 'webhookOrangeMoney']);
    Route::post('wave', [PaiementController::class, 'webhookWave']);
    Route::post('stripe', [PaiementController::class, 'webhookStripe']);
});