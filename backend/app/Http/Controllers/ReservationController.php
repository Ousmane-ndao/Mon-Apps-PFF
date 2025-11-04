<?php

namespace App\Http\Controllers;

use App\Http\Requests\ReservationRequest;
use App\Models\Reservation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReservationController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des réservations
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user();
        $query = Reservation::with(['eleve.user', 'tuteur.user', 'cours']);

        // Filtrer selon le rôle
        $user->load(['eleve', 'tuteur']);
        if ($user->role === 'eleve' && $user->eleve) {
            $query->where('eleve_id', $user->eleve->id);
        } elseif ($user->role === 'tuteur' && $user->tuteur) {
            $query->where('tuteur_id', $user->tuteur->id);
        } else {
            // Si l'utilisateur n'a pas de profil, retourner un tableau vide
            return response()->json([
                'success' => true,
                'reservations' => [
                    'data' => [],
                    'total' => 0,
                    'per_page' => 15,
                    'current_page' => 1,
                    'last_page' => 1
                ]
            ]);
        }

        // Filtres
        if ($request->has('statut')) {
            $query->where('statut', $request->statut);
        }

        if ($request->has('date_debut')) {
            $query->where('date_heure_souhaitee', '>=', $request->date_debut);
        }

        if ($request->has('date_fin')) {
            $query->where('date_heure_souhaitee', '<=', $request->date_fin);
        }

        $reservations = $query->orderBy('date_heure_souhaitee', 'desc')->paginate(15);

        return response()->json([
            'success' => true,
            'reservations' => $reservations
        ]);
    }

    /**
     * Créer une nouvelle réservation
     */
    public function store(ReservationRequest $request): JsonResponse
    {
        try {
            $user = auth()->user();

            if ($user->role !== 'eleve') {
                return response()->json([
                    'success' => false,
                    'message' => 'Seuls les élèves peuvent créer des réservations'
                ], 403);
            }

            $user->load('eleve');
            if (!$user->eleve) {
                return response()->json([
                    'success' => false,
                    'message' => 'Profil élève incomplet. Veuillez contacter l\'administrateur.'
                ], 422);
            }

            $reservation = Reservation::create([
                'eleve_id' => $user->eleve->id,
                'tuteur_id' => $request->tuteur_id,
                'cours_id' => $request->cours_id,
                'date_heure_souhaitee' => $request->date_heure_souhaitee,
                'duree_minutes' => $request->duree_minutes,
                'prix' => $request->prix,
                'notes' => $request->notes,
                'statut' => 'en_attente',
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Réservation créée avec succès',
                'reservation' => $reservation->load(['eleve.user', 'tuteur.user', 'cours'])
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de la réservation',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Afficher une réservation
     */
    public function show(Reservation $reservation): JsonResponse
    {
        $user = auth()->user();

        // Vérifier les autorisations
        if (!$this->peutAccederReservation($user, $reservation)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'reservation' => $reservation->load(['eleve.user', 'tuteur.user', 'cours'])
        ]);
    }

    /**
     * Confirmer une réservation (tuteur)
     */
    public function confirmer(Reservation $reservation): JsonResponse
    {
        $user = auth()->user();

        if ($user->role !== 'tuteur' && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Seuls les tuteurs peuvent confirmer les réservations'
            ], 403);
        }

        if ($reservation->tuteur_id !== $user->tuteur->id && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Vous ne pouvez confirmer que vos propres réservations'
            ], 403);
        }

        if (!$reservation->peutEtreConfirmee()) {
            return response()->json([
                'success' => false,
                'message' => 'Cette réservation ne peut plus être confirmée'
            ], 422);
        }

        try {
            $reservation->confirmer();

            return response()->json([
                'success' => true,
                'message' => 'Réservation confirmée avec succès',
                'reservation' => $reservation->load(['eleve.user', 'tuteur.user', 'cours'])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la confirmation',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Annuler une réservation
     */
    public function annuler(Reservation $reservation): JsonResponse
    {
        $user = auth()->user();

        if (!$this->peutAccederReservation($user, $reservation)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        if (!$reservation->peutEtreAnnulee()) {
            return response()->json([
                'success' => false,
                'message' => 'Cette réservation ne peut plus être annulée'
            ], 422);
        }

        try {
            $reservation->annuler();

            return response()->json([
                'success' => true,
                'message' => 'Réservation annulée avec succès',
                'reservation' => $reservation
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'annulation',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Méthodes privées
    private function peutAccederReservation($user, $reservation): bool
    {
        $user->load(['eleve', 'tuteur']);
        if ($user->role === 'admin') return true;
        if ($user->role === 'eleve' && $user->eleve) return $reservation->eleve_id === $user->eleve->id;
        if ($user->role === 'tuteur' && $user->tuteur) return $reservation->tuteur_id === $user->tuteur->id;
        return false;
    }
}


