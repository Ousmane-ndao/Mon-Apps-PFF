<?php

namespace App\Http\Controllers;

use App\Http\Requests\SessionRequest;
use App\Models\Session;
use App\Models\Tuteur;
use App\Models\Eleve;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Carbon\Carbon;

class SessionController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des sessions
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user()->load(['tuteur', 'eleve']);
        $query = Session::with(['tuteur.user', 'eleve.user', 'cours', 'ressources']);

        // Filtrer selon le rôle
        if ($user->role === 'tuteur' && $user->tuteur) {
            $query->where('tuteur_id', $user->tuteur->id);
        } elseif ($user->role === 'eleve' && $user->eleve) {
            $query->where('eleve_id', $user->eleve->id);
        } else {
            // Si l'utilisateur n'a pas de profil, retourner un tableau vide
            return response()->json([
                'success' => true,
                'sessions' => [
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
            $query->where('date_heure_debut', '>=', $request->date_debut);
        }

        if ($request->has('date_fin')) {
            $query->where('date_heure_debut', '<=', $request->date_fin);
        }

        // Tri
        $query->orderBy('date_heure_debut', 'desc');

        $sessions = $query->paginate(15);

        return response()->json([
            'success' => true,
            'sessions' => $sessions
        ]);
    }

    /**
     * Créer une nouvelle session
     */
    public function store(SessionRequest $request): JsonResponse
    {
        try {
            $user = auth()->user();

            // Vérifier que l'utilisateur est un tuteur
            if ($user->role !== 'tuteur') {
                return response()->json([
                    'success' => false,
                    'message' => 'Seuls les tuteurs peuvent créer des sessions'
                ], 403);
            }

            $session = Session::create([
                'tuteur_id' => $user->tuteur->id,
                'eleve_id' => $request->eleve_id,
                'cours_id' => $request->cours_id,
                'titre' => $request->titre,
                'description' => $request->description,
                'date_heure_debut' => $request->date_heure_debut,
                'date_heure_fin' => $request->date_heure_fin,
                'duree_minutes' => $request->duree_minutes,
                'prix' => $request->prix,
                'lien_videoconference' => $request->lien_videoconference,
            ]);

            // Générer le lien de vidéoconférence si non fourni
            if (!$session->lien_videoconference) {
                $session->update([
                    'lien_videoconference' => "https://meet.kaydiague.sn/room/{$session->id}"
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Session créée avec succès',
                'session' => $session->load(['tuteur.user', 'eleve.user', 'cours'])
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de la session',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Afficher une session
     */
    public function show(Session $session): JsonResponse
    {
        $user = auth()->user();

        // Vérifier les autorisations
        if (!$this->peutAccederSession($user, $session)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'session' => $session->load(['tuteur.user', 'eleve.user', 'cours', 'ressources', 'evaluation'])
        ]);
    }

    /**
     * Modifier une session
     */
    public function update(SessionRequest $request, Session $session): JsonResponse
    {
        $user = auth()->user();

        // Vérifier les autorisations
        if (!$this->peutModifierSession($user, $session)) {
            return response()->json([
                'success' => false,
                'message' => 'Modification non autorisée'
            ], 403);
        }

        // Vérifier si la session peut être modifiée
        if (!$session->peutEtreModifiee()) {
            return response()->json([
                'success' => false,
                'message' => 'Cette session ne peut plus être modifiée'
            ], 422);
        }

        try {
            $session->update($request->validated());

            return response()->json([
                'success' => true,
                'message' => 'Session modifiée avec succès',
                'session' => $session->load(['tuteur.user', 'eleve.user', 'cours'])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la modification',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Supprimer une session
     */
    public function destroy(Session $session): JsonResponse
    {
        $user = auth()->user();

        if (!$this->peutModifierSession($user, $session)) {
            return response()->json([
                'success' => false,
                'message' => 'Suppression non autorisée'
            ], 403);
        }

        if (!$session->peutEtreAnnulee()) {
            return response()->json([
                'success' => false,
                'message' => 'Cette session ne peut plus être annulée'
            ], 422);
        }

        try {
            $session->update(['statut' => 'annulee']);

            return response()->json([
                'success' => true,
                'message' => 'Session annulée avec succès'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'annulation',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Rejoindre une session
     */
    public function rejoindre(Session $session): JsonResponse
    {
        $user = auth()->user();

        if (!$this->peutAccederSession($user, $session)) {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        if ($session->statut !== 'programmee') {
            return response()->json([
                'success' => false,
                'message' => 'Cette session n\'est pas disponible'
            ], 422);
        }

        // Marquer comme en cours si c'est l'heure
        $maintenant = now();
        $debutSession = Carbon::parse($session->date_heure_debut);
        
        if ($maintenant->diffInMinutes($debutSession, false) <= 15) {
            $session->update(['statut' => 'en_cours']);
        }

        return response()->json([
            'success' => true,
            'lien_videoconference' => $session->lien_videoconference,
            'session' => $session
        ]);
    }

    /**
     * Statistiques des sessions
     */
    public function statistiques(): JsonResponse
    {
        $user = auth()->user()->load(['tuteur', 'eleve']);
        
        if ($user->role === 'tuteur' && $user->tuteur) {
            $tuteur = $user->tuteur;
            $stats = [
                'sessions_total' => $tuteur->sessions()->count(),
                'sessions_terminees' => $tuteur->sessions()->where('statut', 'terminee')->count(),
                'revenus_total' => $tuteur->sessions()->where('statut', 'terminee')->sum('prix'),
                'revenus_mois' => method_exists($tuteur, 'calculerRevenusMois') ? $tuteur->calculerRevenusMois() : 0,
                'evaluation_moyenne' => $tuteur->evaluation_moyenne ?? 0,
                'eleves_uniques' => $tuteur->sessions()->distinct('eleve_id')->count(),
            ];
        } elseif ($user->role === 'eleve' && $user->eleve) {
            $eleve = $user->eleve;
            $stats = [
                'sessions_total' => $eleve->sessions()->count(),
                'sessions_terminees' => $eleve->sessions()->where('statut', 'terminee')->count(),
                'heures_apprentissage' => $eleve->sessions()->where('statut', 'terminee')->sum('duree_minutes') / 60,
                'progression_moyenne' => $eleve->progression_moyenne ?? 0,
                'tuteurs_differents' => $eleve->sessions()->distinct('tuteur_id')->count(),
            ];
        } else {
            return response()->json([
                'success' => false,
                'message' => 'Profil incomplet. Veuillez contacter l\'administrateur.'
            ], 422);
        }

        return response()->json([
            'success' => true,
            'statistiques' => $stats
        ]);
    }

    // Méthodes privées
    private function peutAccederSession($user, $session): bool
    {
        if ($user->role === 'admin') return true;
        if ($user->role === 'tuteur' && $user->tuteur) return $session->tuteur_id === $user->tuteur->id;
        if ($user->role === 'eleve' && $user->eleve) return $session->eleve_id === $user->eleve->id;
        return false;
    }

    private function peutModifierSession($user, $session): bool
    {
        if ($user->role === 'admin') return true;
        if ($user->role === 'tuteur' && $user->tuteur) return $session->tuteur_id === $user->tuteur->id;
        return false;
    }
}