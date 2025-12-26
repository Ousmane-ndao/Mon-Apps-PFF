<?php

namespace App\Http\Controllers;

use App\Http\Requests\ReservationRequest;
use App\Models\Reservation;
use App\Services\VideoConferenceService;
use App\Events\ReservationCreee;
use App\Events\ReservationConfirmee;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class ReservationController extends Controller
{
    protected $videoConferenceService;

    public function __construct(VideoConferenceService $videoConferenceService)
    {
        $this->middleware('auth:api');
        $this->videoConferenceService = $videoConferenceService;
    }

    /**
     * Liste des réservations
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user();
        $query = Reservation::with(['eleve.user', 'tuteur.user', 'cours', 'paiements']);

        // Filtrer selon le rôle
        $user->load(['eleve', 'tuteur']);
        if ($user->role === 'admin') {
            // Les admins voient toutes les réservations - pas de filtre
        } elseif ($user->role === 'eleve' && $user->eleve) {
            // Les élèves voient uniquement leurs propres réservations
            $query->where('eleve_id', $user->eleve->id);
        } elseif ($user->role === 'tuteur' && $user->tuteur) {
            // Les tuteurs voient uniquement les réservations qui leur sont adressées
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

            // Vérifier que le tuteur existe et est actif
            $tuteur = \App\Models\Tuteur::with('user')->find($request->tuteur_id);
            if (!$tuteur) {
                \Log::error('Tuteur non trouvé pour réservation', [
                    'tuteur_id' => $request->tuteur_id,
                    'user_id' => $user->id
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Le tuteur sélectionné n\'existe pas'
                ], 404);
            }
            
            // Vérifier que le tuteur est actif
            if (!$tuteur->user || !$tuteur->user->actif) {
                return response()->json([
                    'success' => false,
                    'message' => 'Le tuteur sélectionné n\'est pas actif'
                ], 422);
            }

            // Vérifier la disponibilité du tuteur (optionnel - peut être désactivé)
            // Cette vérification est optionnelle et ne bloque pas si la table n'existe pas
            try {
                // Vérifier si la table disponibilites existe
                if (\Schema::hasTable('disponibilites')) {
                    $dateHeure = \Carbon\Carbon::parse($request->date_heure_souhaitee);
                    $jourSemaine = strtolower($dateHeure->format('l'));
                    $joursFrancais = [
                        'monday' => 'lundi',
                        'tuesday' => 'mardi',
                        'wednesday' => 'mercredi',
                        'thursday' => 'jeudi',
                        'friday' => 'vendredi',
                        'saturday' => 'samedi',
                        'sunday' => 'dimanche',
                    ];
                    $jour = $joursFrancais[$jourSemaine];
                    $heure = $dateHeure->format('H:i');

                    // Vérifier si le tuteur a des disponibilités définies
                    $disponibilitesCount = \App\Models\Disponibilite::where('tuteur_id', $request->tuteur_id)
                        ->where('actif', true)
                        ->count();

                    // Si le tuteur a des disponibilités définies, vérifier qu'il est disponible
                    if ($disponibilitesCount > 0) {
                        $disponible = \App\Models\Disponibilite::where('tuteur_id', $request->tuteur_id)
                            ->where('jour_semaine', $jour)
                            ->where('actif', true)
                            ->where('heure_debut', '<=', $heure)
                            ->where('heure_fin', '>=', $heure)
                            ->exists();

                        if (!$disponible) {
                            return response()->json([
                                'success' => false,
                                'message' => 'Le tuteur n\'est pas disponible à cette date et heure'
                            ], 422);
                        }
                    }
                }
            } catch (\Exception $disponibiliteError) {
                // Si la table n'existe pas ou s'il y a une erreur, on continue quand même
                // La vérification des disponibilités est optionnelle
                \Log::info('Vérification des disponibilités ignorée (table peut ne pas exister)', [
                    'error' => $disponibiliteError->getMessage(),
                    'tuteur_id' => $request->tuteur_id
                ]);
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

            // Charger les relations avant de diffuser l'événement
            $reservation->load(['eleve.user', 'tuteur.user', 'cours']);

            // Diffuser l'événement de nouvelle réservation (enveloppé dans un try-catch pour ne pas bloquer)
            try {
                event(new ReservationCreee($reservation));
            } catch (\Exception $eventError) {
                // Logger l'erreur de l'événement mais ne pas bloquer la création de la réservation
                \Log::warning('Erreur lors de la diffusion de l\'événement ReservationCreee', [
                    'reservation_id' => $reservation->id,
                    'error' => $eventError->getMessage()
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Réservation créée avec succès',
                'reservation' => $reservation
            ], 201);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erreur lors de la création de la réservation', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
                'user_id' => auth()->id(),
                'request_data' => $request->all()
            ]);
            
            $isDebug = config('app.debug', false);
            
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de la réservation',
                'error' => $isDebug ? $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine() : 'Une erreur est survenue. Veuillez réessayer.',
                'debug' => $isDebug ? [
                    'message' => $e->getMessage(),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ] : null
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
            // Confirmer la réservation et obtenir la session créée
            $session = $reservation->confirmer();
            
            // Générer le lien vidéoconférence automatiquement pour la session créée
            if ($session && !$session->lien_videoconference) {
                $titre = $reservation->cours ? $reservation->cours->titre : 'Session de tutorat';
                $lienVideo = $this->videoConferenceService->genererLienSession(
                    $session->id,
                    $titre
                );
                $session->update([
                    'lien_videoconference' => $lienVideo
                ]);
            }

            // Diffuser l'événement de réservation confirmée
            if ($session) {
                event(new ReservationConfirmee($reservation, $session));
            }

            return response()->json([
                'success' => true,
                'message' => 'Réservation confirmée avec succès',
                'reservation' => $reservation->load(['eleve.user', 'tuteur.user', 'cours']),
                'session' => $session ? $session->load(['tuteur.user', 'eleve.user', 'cours']) : null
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

        // Vérifier les conditions d'annulation
        // Les admins peuvent annuler sans restriction de temps (mais seulement si le statut le permet)
        // Les élèves et tuteurs doivent respecter la règle des 24h
        $user->load(['eleve', 'tuteur']);
        $estAdmin = $user->role === 'admin';
        
        // Vérifier que le statut permet l'annulation
        if (!in_array($reservation->statut, ['en_attente', 'confirmee'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cette réservation ne peut plus être annulée (statut: ' . $reservation->statut . ')'
            ], 422);
        }

        // Vérifier la restriction de 24h (sauf pour les admins)
        if (!$estAdmin && !$reservation->peutEtreAnnulee()) {
            $dateSession = $reservation->date_heure_souhaitee;
            $dateLimite = now()->addHours(24);
            
            if ($dateSession <= $dateLimite) {
                return response()->json([
                    'success' => false,
                    'message' => 'Les réservations ne peuvent être annulées qu\'au moins 24 heures avant la date prévue'
                ], 422);
            }
        }

        try {
            $reservation->annuler();

            return response()->json([
                'success' => true,
                'message' => 'Réservation annulée avec succès',
                'reservation' => $reservation->load(['eleve.user', 'tuteur.user', 'cours'])
            ]);

        } catch (\Exception $e) {
            \Log::error('Erreur lors de l\'annulation de la réservation', [
                'reservation_id' => $reservation->id,
                'user_id' => auth()->id(),
                'error' => $e->getMessage()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'annulation',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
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


