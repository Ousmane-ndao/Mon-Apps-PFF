<?php

namespace App\Http\Controllers;

use App\Http\Requests\SessionRequest;
use App\Models\Session;
use App\Models\Tuteur;
use App\Models\Eleve;
use App\Services\VideoConferenceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Carbon\Carbon;

class SessionController extends Controller
{
    protected $videoConferenceService;

    public function __construct(VideoConferenceService $videoConferenceService)
    {
        $this->middleware('auth:api');
        $this->videoConferenceService = $videoConferenceService;
    }

    /**
     * Liste des sessions
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user()->load(['tuteur', 'eleve']);
        $query = Session::with(['tuteur.user', 'eleve.user', 'cours', 'ressources']);

        // Filtrer selon le rôle
        if ($user->role === 'admin') {
            // Les admins voient toutes les sessions - pas de filtre
        } elseif ($user->role === 'tuteur' && $user->tuteur) {
            // Les tuteurs voient uniquement leurs sessions
            $query->where('tuteur_id', $user->tuteur->id);
        } elseif ($user->role === 'eleve' && $user->eleve) {
            // Les élèves voient uniquement leurs sessions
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

        // Marquer automatiquement les sessions comme terminées si leur date de fin est passée
        // (seulement pour les sessions programmées ou en cours, et uniquement si la date de fin est vraiment passée)
        Session::whereIn('statut', ['programmee', 'en_cours'])->get()->each(function ($session) {
            // Calculer la date de fin si elle n'est pas définie
            $dateFin = $session->date_heure_fin;
            if (!$dateFin && $session->date_heure_debut && $session->duree_minutes) {
                $dateFin = $session->date_heure_debut->copy()->addMinutes($session->duree_minutes);
                // Mettre à jour la date_heure_fin dans la base de données si elle était manquante
                $session->update(['date_heure_fin' => $dateFin]);
            }

            // Vérifier si la session doit être marquée comme terminée
            if ($dateFin && $dateFin <= Carbon::now()) {
                $session->marquerCommeTerminee();
            }
        });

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

        // Pour les élèves, ajouter l'information sur le paiement pour chaque session
        if ($user->role === 'eleve' && $user->eleve) {
            $sessions->getCollection()->transform(function ($session) use ($user) {
                $session->paiement_reussi = $session->aPaiementReussi($user->id);
                $session->peut_acceder_video = $session->paiement_reussi;
                return $session;
            });
        } elseif ($user->role === 'tuteur') {
            // Pour les tuteurs, toujours autoriser l'accès à leurs sessions
            $sessions->getCollection()->transform(function ($session) {
                $session->paiement_reussi = true;
                $session->peut_acceder_video = true;
                return $session;
            });
        } elseif ($user->role === 'admin') {
            // Pour les admins, toujours autoriser l'accès à toutes les sessions
            $sessions->getCollection()->transform(function ($session) {
                $session->paiement_reussi = true;
                $session->peut_acceder_video = true;
                return $session;
            });
        }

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

            // Charger la relation tuteur et vérifier qu'elle existe
            $user->load('tuteur');
            if (!$user->tuteur) {
                return response()->json([
                    'success' => false,
                    'message' => 'Profil tuteur non trouvé'
                ], 404);
            }

            // Vérifier que l'élève existe
            if ($request->eleve_id) {
                $eleve = \App\Models\Eleve::find($request->eleve_id);
                if (!$eleve) {
                    \Log::warning('Tentative de création de session avec un eleve_id invalide', [
                        'eleve_id' => $request->eleve_id,
                        'tuteur_id' => $user->tuteur->id,
                        'user_id' => $user->id
                    ]);
                    return response()->json([
                        'success' => false,
                        'message' => 'L\'élève sélectionné n\'existe pas. Veuillez sélectionner un élève valide.'
                    ], 422);
                }
                
                // Vérifier que l'élève a bien un utilisateur associé
                if (!$eleve->user) {
                    \Log::warning('Profil Eleve sans utilisateur associé', [
                        'eleve_id' => $eleve->id
                    ]);
                    return response()->json([
                        'success' => false,
                        'message' => 'Le profil de l\'élève est incomplet'
                    ], 422);
                }
            }

            // Calculer date_heure_fin si non fournie
            $dateHeureFin = $request->date_heure_fin;
            if (!$dateHeureFin && $request->date_heure_debut && $request->duree_minutes) {
                $dateDebut = \Carbon\Carbon::parse($request->date_heure_debut);
                $dateHeureFin = $dateDebut->copy()->addMinutes($request->duree_minutes)->toDateTimeString();
            }

            // Générer le lien de vidéoconférence automatiquement si non fourni
            $lienVideo = $request->lien_videoconference;
            if (!$lienVideo) {
                $lienVideo = $this->videoConferenceService->genererLienSession(
                    $sessionId = Session::max('id') + 1, // Estimation de l'ID suivant
                    $request->titre,
                    ['config' => [
                        'config.startWithAudioMuted' => 'false',
                        'config.startWithVideoMuted' => 'false',
                    ]]
                );
            }

            $session = Session::create([
                'tuteur_id' => $user->tuteur->id,
                'eleve_id' => $request->eleve_id,
                'cours_id' => $request->cours_id,
                'titre' => $request->titre,
                'description' => $request->description ?? '',
                'date_heure_debut' => $request->date_heure_debut,
                'date_heure_fin' => $dateHeureFin,
                'duree_minutes' => $request->duree_minutes,
                'prix' => $request->prix,
                'lien_videoconference' => $lienVideo,
            ]);

            // Mettre à jour le lien avec l'ID réel de la session
            if (!$request->lien_videoconference) {
                $lienVideoFinal = $this->videoConferenceService->genererLienSession(
                    $session->id,
                    $request->titre
                );
                $session->update([
                    'lien_videoconference' => $lienVideoFinal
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

        // Pour les élèves, ajouter l'information sur le paiement
        $sessionData = $session->load(['tuteur.user', 'eleve.user', 'cours', 'ressources', 'evaluation']);
        
        if ($user->role === 'eleve' && $user->eleve) {
            $sessionData->paiement_reussi = $session->aPaiementReussi($user->id);
            $sessionData->peut_acceder_video = $sessionData->paiement_reussi;
        } else {
            $sessionData->paiement_reussi = true; // Tuteurs et admins ont toujours accès
            $sessionData->peut_acceder_video = true;
        }

        return response()->json([
            'success' => true,
            'session' => $sessionData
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
            // Préparer les données à mettre à jour
            $donnees = $request->validated();
            
            // Calculer date_heure_fin si date_heure_debut ou duree_minutes ont changé
            if (isset($donnees['date_heure_debut']) || isset($donnees['duree_minutes'])) {
                $dateDebut = isset($donnees['date_heure_debut']) 
                    ? Carbon::parse($donnees['date_heure_debut']) 
                    : Carbon::parse($session->date_heure_debut);
                $duree = $donnees['duree_minutes'] ?? $session->duree_minutes;
                $donnees['date_heure_fin'] = $dateDebut->copy()->addMinutes($duree)->toDateTimeString();
            }
            
            $session->update($donnees);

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

        // Pour les élèves, vérifier que la session a été payée
        if ($user->role === 'eleve' && $user->eleve) {
            if (!$session->aPaiementReussi($user->id)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous devez payer cette session pour y accéder',
                    'session_id' => $session->id,
                    'prix' => $session->prix,
                    'paiement_requis' => true
                ], 402); // 402 Payment Required
            }
        }

        // Vérifier que la session peut être rejointe (programmée ou en cours)
        if (!in_array($session->statut, ['programmee', 'en_cours'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cette session n\'est pas disponible'
            ], 422);
        }

        // Marquer comme en cours si c'est l'heure
        $maintenant = now();
        $debutSession = Carbon::parse($session->date_heure_debut);
        
        if ($session->statut === 'programmee' && $maintenant->diffInMinutes($debutSession, false) <= 15) {
            $session->update(['statut' => 'en_cours']);
        }

        return response()->json([
            'success' => true,
            'lien_videoconference' => $session->lien_videoconference,
            'session' => $session->load(['tuteur.user', 'eleve.user', 'cours'])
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
        // Les admins peuvent accéder à toutes les sessions
        if ($user->role === 'admin') return true;
        // Les tuteurs peuvent accéder à leurs propres sessions
        if ($user->role === 'tuteur' && $user->tuteur) {
            return $session->tuteur_id === $user->tuteur->id;
        }
        // Les élèves peuvent accéder à leurs propres sessions
        if ($user->role === 'eleve' && $user->eleve) {
            return $session->eleve_id === $user->eleve->id;
        }
        return false;
    }

    private function peutModifierSession($user, $session): bool
    {
        // Seuls les admins et les tuteurs (propriétaires) peuvent modifier
        if ($user->role === 'admin') return true;
        if ($user->role === 'tuteur' && $user->tuteur) {
            // Vérifier que le tuteur est le propriétaire de la session
            return $session->tuteur_id === $user->tuteur->id;
        }
        // Les élèves ne peuvent jamais modifier de sessions
        return false;
    }
}