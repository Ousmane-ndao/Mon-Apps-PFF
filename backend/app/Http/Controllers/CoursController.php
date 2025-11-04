<?php

namespace App\Http\Controllers;

use App\Http\Requests\CoursRequest;
use App\Models\Cours;
use App\Models\Matiere;
use App\Models\NiveauScolaire;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CoursController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des cours
     */
    public function index(Request $request): JsonResponse
    {
        $query = Cours::with(['tuteur.user', 'matiere', 'niveauxScolaires']);

        // Filtres
        if ($request->has('matiere_id')) {
            $query->where('matiere_id', $request->matiere_id);
        }

        if ($request->has('niveau_id')) {
            $query->parNiveau($request->niveau_id);
        }

        if ($request->has('tuteur_id')) {
            $query->where('tuteur_id', $request->tuteur_id);
        }

        if ($request->has('statut')) {
            $query->where('statut', $request->statut);
        } else {
            $query->publies();
        }

        // Recherche
        if ($request->has('recherche')) {
            $recherche = $request->recherche;
            $query->where(function ($q) use ($recherche) {
                $q->where('titre', 'like', "%{$recherche}%")
                  ->orWhere('description', 'like', "%{$recherche}%");
            });
        }

        // Tri
        $tri = $request->get('tri', 'created_at');
        $ordre = $request->get('ordre', 'desc');
        $query->orderBy($tri, $ordre);

        $cours = $query->paginate(15);

        return response()->json([
            'success' => true,
            'cours' => $cours
        ]);
    }

    /**
     * Créer un nouveau cours
     */
    public function store(CoursRequest $request): JsonResponse
    {
        try {
            $user = auth()->user();

            if ($user->role !== 'tuteur' && $user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Seuls les tuteurs peuvent créer des cours'
                ], 403);
            }

            $cours = Cours::create([
                'tuteur_id' => $user->tuteur->id,
                'matiere_id' => $request->matiere_id,
                'titre' => $request->titre,
                'description' => $request->description,
                'duree_minutes' => $request->duree_minutes,
                'prix' => $request->prix,
                'statut' => $request->statut ?? 'brouillon',
                'niveaux_cibles' => $request->niveaux_cibles ?? [],
            ]);

            // Associer les niveaux scolaires
            if ($request->has('niveaux_ids')) {
                $cours->niveauxScolaires()->attach($request->niveaux_ids);
            }

            return response()->json([
                'success' => true,
                'message' => 'Cours créé avec succès',
                'cours' => $cours->load(['tuteur.user', 'matiere', 'niveauxScolaires'])
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création du cours',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Afficher un cours
     */
    public function show(Cours $cours): JsonResponse
    {
        return response()->json([
            'success' => true,
            'cours' => $cours->load(['tuteur.user', 'matiere', 'niveauxScolaires', 'ressources'])
        ]);
    }

    /**
     * Modifier un cours
     */
    public function update(CoursRequest $request, Cours $cours): JsonResponse
    {
        $user = auth()->user();

        if (!$this->peutModifierCours($user, $cours)) {
            return response()->json([
                'success' => false,
                'message' => 'Modification non autorisée'
            ], 403);
        }

        try {
            $cours->update($request->validated());

            // Mettre à jour les niveaux scolaires
            if ($request->has('niveaux_ids')) {
                $cours->niveauxScolaires()->sync($request->niveaux_ids);
            }

            return response()->json([
                'success' => true,
                'message' => 'Cours modifié avec succès',
                'cours' => $cours->load(['tuteur.user', 'matiere', 'niveauxScolaires'])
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
     * Supprimer un cours
     */
    public function destroy(Cours $cours): JsonResponse
    {
        $user = auth()->user();

        if (!$this->peutModifierCours($user, $cours)) {
            return response()->json([
                'success' => false,
                'message' => 'Suppression non autorisée'
            ], 403);
        }

        try {
            $cours->delete();

            return response()->json([
                'success' => true,
                'message' => 'Cours supprimé avec succès'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Méthodes privées
    private function peutModifierCours($user, $cours): bool
    {
        if ($user->role === 'admin') return true;
        if ($user->role === 'tuteur') return $cours->tuteur_id === $user->tuteur->id;
        return false;
    }
}


