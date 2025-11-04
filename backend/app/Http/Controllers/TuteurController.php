<?php

namespace App\Http\Controllers;

use App\Models\Tuteur;
use App\Models\User;
use App\Models\Session;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TuteurController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des tuteurs (recherche)
     */
    public function index(Request $request): JsonResponse
    {
        $query = Tuteur::with(['user', 'specialites'])
                      ->actifs()
                      ->verifies();

        // Filtres de recherche
        if ($request->has('recherche')) {
            $recherche = $request->recherche;
            $query->whereHas('user', function ($q) use ($recherche) {
                $q->where('nom', 'like', "%{$recherche}%")
                  ->orWhere('prenom', 'like', "%{$recherche}%");
            })->orWhereHas('specialites', function ($q) use ($recherche) {
                $q->where('nom', 'like', "%{$recherche}%");
            });
        }

        if ($request->has('matiere')) {
            $query->whereHas('specialites', function ($q) use ($request) {
                $q->where('nom', $request->matiere);
            });
        }

        if ($request->has('niveau')) {
            $query->whereJsonContains('niveaux_acceptes', $request->niveau);
        }

        if ($request->has('tarif_min')) {
            $query->where('tarif_horaire_min', '>=', $request->tarif_min);
        }

        if ($request->has('tarif_max')) {
            $query->where('tarif_horaire_max', '<=', $request->tarif_max);
        }

        if ($request->has('note_min')) {
            $query->where('evaluation_moyenne', '>=', $request->note_min);
        }

        // Tri
        $query->orderBy('evaluation_moyenne', 'desc')
              ->orderBy('nombre_evaluations', 'desc');

        $tuteurs = $query->paginate(12);

        return response()->json([
            'success' => true,
            'tuteurs' => $tuteurs
        ]);
    }

    /**
     * Profil détaillé d'un tuteur
     */
    public function show(Tuteur $tuteur): JsonResponse
    {
        $tuteur->load([
            'user',
            'specialites',
            'sessions' => function ($query) {
                $query->where('statut', 'terminee')
                      ->with(['eleve.user', 'evaluation'])
                      ->latest()
                      ->limit(5);
            }
            // 'disponibilites' - Relation non implémentée, retirée pour éviter l'erreur
        ]);

        return response()->json([
            'success' => true,
            'tuteur' => $tuteur
        ]);
    }

    /**
     * Mes élèves (pour tuteurs)
     */
    public function mesEleves(): JsonResponse
    {
        $user = auth()->user();

        if ($user->role !== 'tuteur') {
            return response()->json([
                'success' => false,
                'message' => 'Accès réservé aux tuteurs'
            ], 403);
        }

        $tuteur = $user->tuteur;
        
        // Récupérer les élèves uniques avec leurs statistiques
        $elevesIds = $tuteur->sessions()->distinct('eleve_id')->pluck('eleve_id');
        
        $eleves = User::whereIn('id', $elevesIds)
                     ->with(['eleve'])
                     ->get()
                     ->map(function ($eleveUser) use ($tuteur) {
                         $sessions = $tuteur->sessions()->where('eleve_id', $eleveUser->eleve->id);
                         
                         return [
                             'id' => $eleveUser->id,
                             'nom' => $eleveUser->nom,
                             'prenom' => $eleveUser->prenom,
                             'email' => $eleveUser->email,
                             'niveau' => $eleveUser->eleve->niveau_etudes,
                             'avatar' => $eleveUser->avatar_url,
                             'date_inscription' => $eleveUser->created_at,
                             'sessions_total' => $sessions->count(),
                             'derniere_session' => $sessions->latest('date_heure_debut')->first()?->date_heure_debut,
                             'progression' => $this->calculerProgression($eleveUser->eleve, $tuteur),
                             'statut' => $eleveUser->actif ? 'actif' : 'inactif',
                         ];
                     });

        return response()->json([
            'success' => true,
            'eleves' => $eleves
        ]);
    }

    /**
     * Statistiques détaillées par niveau
     */
    public function statistiquesNiveaux(): JsonResponse
    {
        $user = auth()->user();

        if ($user->role !== 'tuteur') {
            return response()->json([
                'success' => false,
                'message' => 'Accès réservé aux tuteurs'
            ], 403);
        }

        $tuteur = $user->tuteur;
        
        $statistiques = collect(['6ème', '5ème', '4ème', '3ème', '2nde', '1ère', 'Terminale'])
            ->map(function ($niveau) use ($tuteur) {
                $sessions = $tuteur->sessions()
                    ->whereHas('eleve', function ($q) use ($niveau) {
                        $q->where('niveau_etudes', $niveau);
                    });

                $elevesUniques = $sessions->distinct('eleve_id')->count();
                $sessionsTotal = $sessions->count();

                return [
                    'niveau' => $niveau,
                    'cycle' => in_array($niveau, ['6ème', '5ème', '4ème', '3ème']) ? 'Collège' : 'Lycée',
                    'eleves_count' => $elevesUniques,
                    'sessions_count' => $sessionsTotal,
                    'revenus' => $sessions->where('statut', 'terminee')->sum('prix'),
                ];
            });

        return response()->json([
            'success' => true,
            'statistiques_niveaux' => $statistiques
        ]);
    }

    // Méthodes privées
    private function calculerProgression($eleve, $tuteur): int
    {
        $sessions = $tuteur->sessions()
                          ->where('eleve_id', $eleve->id)
                          ->where('statut', 'terminee')
                          ->with('evaluation')
                          ->get();

        if ($sessions->isEmpty()) return 0;

        $noteMoyenne = $sessions->whereNotNull('evaluation')
                              ->avg('evaluation.note_globale');

        return min(100, max(0, ($noteMoyenne / 5) * 100));
    }
}