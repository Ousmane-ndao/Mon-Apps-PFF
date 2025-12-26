<?php

namespace App\Http\Controllers;

use App\Models\NiveauScolaire;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class NiveauScolaireController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des niveaux scolaires
     */
    public function index(Request $request): JsonResponse
    {
        $query = NiveauScolaire::query();

        // Filtrer par cycle si fourni
        if ($request->has('cycle')) {
            $query->where('cycle', $request->cycle);
        }

        // Filtrer par statut actif si fourni
        if ($request->has('actif')) {
            $query->where('actif', $request->boolean('actif'));
        }

        // Trier par ordre par défaut
        $niveaux = $query->orderBy('ordre', 'asc')->get();

        // Compter le nombre de cours et d'élèves pour chaque niveau
        $niveaux->transform(function ($niveau) {
            $niveau->nombre_cours = $niveau->cours()->count();
            // Compter les élèves dont le niveau_etudes correspond au nom du niveau
            $niveau->nombre_eleves = \App\Models\Eleve::where('niveau_etudes', $niveau->nom)->count();
            return $niveau;
        });

        return response()->json([
            'success' => true,
            'niveaux' => $niveaux
        ]);
    }

    /**
     * Afficher un niveau scolaire
     */
    public function show(NiveauScolaire $niveauScolaire): JsonResponse
    {
        $niveauScolaire->load('cours');
        $niveauScolaire->nombre_cours = $niveauScolaire->cours()->count();
        $niveauScolaire->nombre_eleves = \App\Models\Eleve::where('niveau_etudes', $niveauScolaire->nom)->count();

        return response()->json([
            'success' => true,
            'niveau' => $niveauScolaire
        ]);
    }

    /**
     * Créer un nouveau niveau scolaire
     */
    public function store(Request $request): JsonResponse
    {
        $user = auth()->user();

        // Seuls les admins peuvent créer des niveaux
        if ($user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Seuls les administrateurs peuvent créer des niveaux scolaires'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'nom' => 'required|string|max:255|unique:niveaux_scolaires,nom',
            'cycle' => 'required|in:Collège,Lycée',
            'ordre' => 'required|integer|min:1|unique:niveaux_scolaires,ordre',
            'description' => 'nullable|string',
            'actif' => 'boolean',
        ], [
            'nom.required' => 'Le nom du niveau est obligatoire',
            'nom.unique' => 'Ce nom de niveau existe déjà',
            'cycle.required' => 'Le cycle est obligatoire',
            'cycle.in' => 'Le cycle doit être "Collège" ou "Lycée"',
            'ordre.required' => 'L\'ordre est obligatoire',
            'ordre.unique' => 'Cet ordre est déjà utilisé',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $niveau = NiveauScolaire::create([
                'nom' => $request->nom,
                'cycle' => $request->cycle,
                'ordre' => $request->ordre,
                'description' => $request->description,
                'actif' => $request->boolean('actif', true),
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Niveau scolaire créé avec succès',
                'niveau' => $niveau
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création du niveau',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Modifier un niveau scolaire
     */
    public function update(Request $request, NiveauScolaire $niveauScolaire): JsonResponse
    {
        $user = auth()->user();

        // Seuls les admins peuvent modifier des niveaux
        if ($user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Seuls les administrateurs peuvent modifier des niveaux scolaires'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'nom' => 'sometimes|required|string|max:255|unique:niveaux_scolaires,nom,' . $niveauScolaire->id,
            'cycle' => 'sometimes|required|in:Collège,Lycée',
            'ordre' => 'sometimes|required|integer|min:1|unique:niveaux_scolaires,ordre,' . $niveauScolaire->id,
            'description' => 'nullable|string',
            'actif' => 'boolean',
        ], [
            'nom.required' => 'Le nom du niveau est obligatoire',
            'nom.unique' => 'Ce nom de niveau existe déjà',
            'cycle.required' => 'Le cycle est obligatoire',
            'cycle.in' => 'Le cycle doit être "Collège" ou "Lycée"',
            'ordre.required' => 'L\'ordre est obligatoire',
            'ordre.unique' => 'Cet ordre est déjà utilisé',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $niveauScolaire->update($request->only(['nom', 'cycle', 'ordre', 'description', 'actif']));

            return response()->json([
                'success' => true,
                'message' => 'Niveau scolaire modifié avec succès',
                'niveau' => $niveauScolaire->fresh()
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la modification du niveau',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Supprimer un niveau scolaire
     */
    public function destroy(NiveauScolaire $niveauScolaire): JsonResponse
    {
        $user = auth()->user();

        // Seuls les admins peuvent supprimer des niveaux
        if ($user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Seuls les administrateurs peuvent supprimer des niveaux scolaires'
            ], 403);
        }

        // Vérifier si le niveau est utilisé par des cours
        if ($niveauScolaire->cours()->count() > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Ce niveau ne peut pas être supprimé car il est associé à des cours'
            ], 422);
        }

        try {
            $niveauScolaire->delete();

            return response()->json([
                'success' => true,
                'message' => 'Niveau scolaire supprimé avec succès'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la suppression du niveau',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Statistiques des niveaux scolaires
     */
    public function statistiques(): JsonResponse
    {
        $statistiques = [];

        // Statistiques par cycle
        $statistiques['college'] = [
            'nombre_niveaux' => NiveauScolaire::where('cycle', 'Collège')->where('actif', true)->count(),
            'nombre_cours' => NiveauScolaire::where('cycle', 'Collège')->where('actif', true)
                ->withCount('cours')
                ->get()
                ->sum('cours_count'),
        ];

        $statistiques['lycee'] = [
            'nombre_niveaux' => NiveauScolaire::where('cycle', 'Lycée')->where('actif', true)->count(),
            'nombre_cours' => NiveauScolaire::where('cycle', 'Lycée')->where('actif', true)
                ->withCount('cours')
                ->get()
                ->sum('cours_count'),
        ];

        return response()->json([
            'success' => true,
            'statistiques' => $statistiques
        ]);
    }
}

