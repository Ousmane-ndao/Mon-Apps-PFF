<?php

namespace App\Http\Controllers;

use App\Http\Requests\EvaluationRequest;
use App\Models\Evaluation;
use App\Models\Session;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EvaluationController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des évaluations
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user();
        
        // Charger toutes les relations nécessaires pour l'affichage
        $query = Evaluation::with([
            'session.tuteur.user',
            'session.eleve.user',
            'session.cours.matiere',
            'evaluateur',
            'evalue'
        ]);

        // Filtrer selon le rôle
        if ($user->role === 'eleve') {
            // Les élèves voient uniquement leurs propres évaluations
            $query->where('evaluateur_id', $user->id);
        } elseif ($user->role === 'tuteur') {
            // Les tuteurs voient uniquement les évaluations les concernant et qui sont visibles
            $query->where('evalue_id', $user->id)->where('est_visible', true);
        }
        // Pour les admins, voir toutes les évaluations (pas de filtre)

        // Filtres
        if ($request->has('session_id')) {
            $query->where('session_id', $request->session_id);
        }

        if ($request->has('note_min')) {
            $query->where('note_globale', '>=', $request->note_min);
        }

        $evaluations = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'success' => true,
            'evaluations' => $evaluations
        ]);
    }

    /**
     * Créer une nouvelle évaluation
     */
    public function store(EvaluationRequest $request): JsonResponse
    {
        try {
            $user = auth()->user();

            // Vérifier que la session existe et est terminée
            $session = Session::findOrFail($request->session_id);

            if ($session->statut !== 'terminee') {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous ne pouvez évaluer que les sessions terminées'
                ], 422);
            }

            // Vérifier que l'utilisateur a participé à la session
            if ($user->role === 'eleve') {
                $user->load('eleve');
                if (!$user->eleve || $session->eleve_id !== $user->eleve->id) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Vous ne pouvez évaluer que vos propres sessions'
                    ], 403);
                }
            }

            // Déterminer qui est évalué
            $evalueId = $user->role === 'eleve' 
                ? $session->tuteur->user_id 
                : $session->eleve->user_id;

            // Vérifier si une évaluation existe déjà
            $existeDeja = Evaluation::where('session_id', $session->id)
                ->where('evaluateur_id', $user->id)
                ->exists();

            if ($existeDeja) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous avez déjà évalué cette session'
                ], 422);
            }

            $evaluation = Evaluation::create([
                'session_id' => $session->id,
                'evaluateur_id' => $user->id,
                'evalue_id' => $evalueId,
                'note_globale' => $request->note_globale,
                'critere_pedagogie' => $request->critere_pedagogie,
                'critere_ponctualite' => $request->critere_ponctualite,
                'critere_patience' => $request->critere_patience,
                'critere_clarte' => $request->critere_clarte,
                'commentaire' => $request->commentaire,
                'est_visible' => $request->est_visible ?? true,
            ]);

            // Mettre à jour les statistiques du tuteur
            if ($user->role === 'eleve') {
                $session->tuteur->mettreAJourStatistiques();
            }

            return response()->json([
                'success' => true,
                'message' => 'Évaluation créée avec succès',
                'evaluation' => $evaluation->load(['session', 'evaluateur', 'evalue'])
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de l\'évaluation',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Afficher une évaluation
     */
    public function show(Evaluation $evaluation): JsonResponse
    {
        $user = auth()->user();

        // Vérifier les autorisations
        if ($user->role !== 'admin' && 
            $evaluation->evaluateur_id !== $user->id && 
            $evaluation->evalue_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'evaluation' => $evaluation->load(['session', 'evaluateur', 'evalue'])
        ]);
    }

    /**
     * Modifier une évaluation
     */
    public function update(EvaluationRequest $request, Evaluation $evaluation): JsonResponse
    {
        $user = auth()->user();

        if ($evaluation->evaluateur_id !== $user->id && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Modification non autorisée'
            ], 403);
        }

        try {
            $evaluation->update($request->validated());

            // Recalculer la note globale si les critères changent
            if ($request->hasAny(['critere_pedagogie', 'critere_ponctualite', 'critere_patience', 'critere_clarte'])) {
                $evaluation->update([
                    'note_globale' => $evaluation->calculerNoteMoyenne()
                ]);
            }

            // Mettre à jour les statistiques
            if ($user->role === 'eleve') {
                $evaluation->session->tuteur->mettreAJourStatistiques();
            }

            return response()->json([
                'success' => true,
                'message' => 'Évaluation modifiée avec succès',
                'evaluation' => $evaluation->load(['session', 'evaluateur', 'evalue'])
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
     * Supprimer une évaluation
     */
    public function destroy(Evaluation $evaluation): JsonResponse
    {
        $user = auth()->user();

        if ($evaluation->evaluateur_id !== $user->id && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Suppression non autorisée'
            ], 403);
        }

        try {
            $evaluation->delete();

            return response()->json([
                'success' => true,
                'message' => 'Évaluation supprimée avec succès'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la suppression',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}


