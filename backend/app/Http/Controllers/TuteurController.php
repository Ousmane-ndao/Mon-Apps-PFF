<?php

namespace App\Http\Controllers;

use App\Models\Tuteur;
use App\Models\User;
use App\Models\Session;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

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
        // Log pour déboguer
        $totalTuteurs = Tuteur::count();
        $tuteursAvecUser = Tuteur::whereNotNull('user_id')->count();
        $tuteursAvecUserActif = Tuteur::whereHas('user', function ($userQuery) {
            $userQuery->where('actif', true);
        })->count();
        
        Log::info('Tuteurs - Total: ' . $totalTuteurs . ', Avec user: ' . $tuteursAvecUser . ', Avec user actif: ' . $tuteursAvecUserActif);
        
        $user = auth()->user();
        
        $query = Tuteur::with(['user', 'specialites'])
                      ->whereHas('user', function ($userQuery) {
                          // Vérifier que l'utilisateur User est actif
                          $userQuery->where('actif', true);
                      });
        
        // Pour les élèves, ne montrer que les tuteurs validés et approuvés
        // Pour les admins et tuteurs, montrer tous les tuteurs (y compris en attente)
        if ($user && $user->role === 'eleve') {
            $query->where('statut_validation', 'approuve')
                  ->where('verifie', true);
        }
        
        // Masquer les documents sensibles dans la liste pour les élèves
        // (ils seront masqués aussi dans show(), mais on peut aussi les masquer ici)
        
        // Filtrer par statut du tuteur si nécessaire (optionnel, car on vérifie déjà user.actif)
        // ->actifs() peut être retiré si on veut afficher tous les tuteurs avec utilisateur actif
        
        // Filtrer par vérification si demandé
        // Par défaut, afficher TOUS les tuteurs avec utilisateur actif (même non vérifiés)
        // Les élèves peuvent voir tous les tuteurs actifs
        // L'admin peut aussi utiliser le paramètre ?verifie=true pour filtrer
        if ($request->has('verifie')) {
            if ($request->verifie === 'true') {
                $query->verifies();
            }
            // Si verifie=false, on n'applique pas le filtre (afficher tous)
        }
        // Sinon, par défaut, on affiche tous les tuteurs avec utilisateur actif
        
        // Log après filtres de base
        $countApresFiltresBase = $query->count();
        Log::info('Tuteurs après filtres de base (user actif): ' . $countApresFiltresBase);

        // Filtres de recherche (full-text amélioré)
        if ($request->has('recherche') && !empty($request->recherche)) {
            $recherche = $request->recherche;
            $query->where(function ($q) use ($recherche) {
                // Recherche dans les noms/prénoms des utilisateurs
                $q->whereHas('user', function ($userQuery) use ($recherche) {
                    $userQuery->where('nom', 'like', "%{$recherche}%")
                              ->orWhere('prenom', 'like', "%{$recherche}%")
                              ->orWhere('email', 'like', "%{$recherche}%");
                })
                // Recherche dans les spécialités
                ->orWhereHas('specialites', function ($specQuery) use ($recherche) {
                    $specQuery->where('nom', 'like', "%{$recherche}%");
                })
                // Recherche dans la présentation/description
                ->orWhere('presentation', 'like', "%{$recherche}%")
                ->orWhere('experience', 'like', "%{$recherche}%")
                // Recherche dans la localisation
                ->orWhere('localisation', 'like', "%{$recherche}%")
                // Recherche dans les cours du tuteur
                ->orWhereHas('cours', function ($coursQuery) use ($recherche) {
                    $coursQuery->where('titre', 'like', "%{$recherche}%")
                               ->orWhere('description', 'like', "%{$recherche}%");
                });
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

        // Filtrer par tuteur_id (pour trouver le tuteur d'un cours spécifique)
        if ($request->has('tuteur_id')) {
            $query->where('id', $request->tuteur_id);
        }

        // Filtrer par cours_id (trouver le tuteur qui a créé ce cours)
        if ($request->has('cours_id')) {
            $query->whereHas('cours', function ($q) use ($request) {
                $q->where('id', $request->cours_id);
            });
        }

        // Tri
        $tri = $request->get('tri', 'note'); // Par défaut: tri par note
        $ordre = $request->get('ordre', 'desc'); // Par défaut: décroissant
        
        switch ($tri) {
            case 'prix_croissant':
                $query->orderBy('tarif_horaire_min', 'asc');
                break;
            case 'prix_decroissant':
                $query->orderBy('tarif_horaire_max', 'desc');
                break;
            case 'note':
                $query->orderBy('evaluation_moyenne', $ordre)
                      ->orderBy('nombre_evaluations', 'desc');
                break;
            case 'evaluations':
                $query->orderBy('nombre_evaluations', $ordre)
                      ->orderBy('evaluation_moyenne', 'desc');
                break;
            case 'nom':
                $query->join('users', 'tuteurs.user_id', '=', 'users.id')
                      ->orderBy('users.nom', $ordre)
                      ->orderBy('users.prenom', $ordre)
                      ->select('tuteurs.*');
                break;
            default:
                $query->orderBy('evaluation_moyenne', 'desc')
                      ->orderBy('nombre_evaluations', 'desc');
        }

        // Filtre par localisation (recherche partielle)
        if ($request->has('localisation')) {
            $query->where('localisation', 'like', "%{$request->localisation}%");
        }

        // Filtre par langue
        if ($request->has('langue')) {
            $query->whereJsonContains('langues_enseignees', $request->langue);
        }

        // Augmenter la limite de pagination pour permettre de voir plus de tuteurs
        $perPage = $request->get('per_page', 100); // Par défaut 100 tuteurs par page (augmenté)
        $perPage = min($perPage, 200); // Limiter à 200 maximum pour éviter les surcharges
        
        // Log avant pagination
        $countAvantPagination = $query->count();
        Log::info('Tuteurs avant pagination: ' . $countAvantPagination);
        
        $tuteurs = $query->paginate($perPage);
        
        // Log après pagination
        Log::info('Tuteurs après pagination - Total: ' . $tuteurs->total() . ', Par page: ' . $tuteurs->perPage() . ', Page actuelle: ' . $tuteurs->currentPage() . ', Dernière page: ' . $tuteurs->lastPage());

        // Pour les élèves, masquer les documents sensibles dans la liste
        if ($user && $user->role === 'eleve') {
            $tuteurs->getCollection()->transform(function ($tuteur) {
                $tuteur->makeHidden([
                    'cv_url',
                    'cv_nom_fichier',
                    'piece_identite_url',
                    'piece_identite_nom_fichier',
                    'numero_cni',
                    'date_naissance',
                    'adresse',
                    'code_postal',
                    'statut_validation',
                    'commentaire_validation',
                    'date_validation'
                ]);
                return $tuteur;
            });
        }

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
        $user = auth()->user();
        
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

        // Pour les élèves, masquer les documents sensibles (CV, pièce d'identité)
        // Seuls les admins et le tuteur lui-même peuvent voir ces documents
        if ($user && $user->role === 'eleve') {
            $tuteur->makeHidden([
                'cv_url',
                'cv_nom_fichier',
                'piece_identite_url',
                'piece_identite_nom_fichier',
                'numero_cni',
                'date_naissance',
                'adresse',
                'code_postal',
                'statut_validation',
                'commentaire_validation',
                'date_validation'
            ]);
        }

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

        // Charger la relation tuteur
        $user->load('tuteur');
        $tuteur = $user->tuteur;
        
        if (!$tuteur) {
            return response()->json([
                'success' => false,
                'message' => 'Profil tuteur non trouvé'
            ], 404);
        }
        
        // Récupérer les élèves uniques avec leurs statistiques
        // eleve_id dans sessions fait référence au profil Eleve, pas à l'utilisateur User
        $elevesProfilsIds = $tuteur->sessions()->distinct('eleve_id')->pluck('eleve_id')->filter();
        
        // Récupérer les profils élèves avec leurs utilisateurs
        $elevesProfils = \App\Models\Eleve::whereIn('id', $elevesProfilsIds)
                                          ->with('user')
                                          ->get();
        
        $eleves = $elevesProfils->map(function ($eleveProfil) use ($tuteur) {
            // Vérifier que l'utilisateur existe
            if (!$eleveProfil->user) {
                return null;
            }
            
            $user = $eleveProfil->user;
            $sessions = $tuteur->sessions()->where('eleve_id', $eleveProfil->id);
            
            return [
                'id' => $eleveProfil->id, // ID du profil Eleve (utilisé pour créer des sessions)
                'user_id' => $user->id, // ID de l'utilisateur (pour référence)
                'nom' => $user->nom,
                'prenom' => $user->prenom,
                'email' => $user->email,
                'niveau' => $eleveProfil->niveau_etudes ?? 'Non défini',
                'avatar' => $user->avatar_url,
                'date_inscription' => $user->created_at,
                'sessions_total' => $sessions->count(),
                'derniere_session' => $sessions->latest('date_heure_debut')->first()?->date_heure_debut,
                'progression' => $this->calculerProgression($eleveProfil, $tuteur),
                'statut' => $user->actif ? 'actif' : 'inactif',
            ];
        })
        ->filter(); // Retirer les valeurs null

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