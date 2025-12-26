<?php

namespace App\Http\Controllers;

use App\Models\Disponibilite;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class DisponibiliteController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des disponibilités d'un tuteur
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user();
        $user->load('tuteur');

        // Seuls les tuteurs peuvent voir leurs disponibilités (ou admin pour tous)
        if ($user->role !== 'tuteur' && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        $query = Disponibilite::query();

        // Si tuteur, filtrer par son ID. Si admin, voir toutes
        if ($user->role === 'tuteur' && $user->tuteur) {
            $query->where('tuteur_id', $user->tuteur->id);
        } elseif ($request->has('tuteur_id') && $user->role === 'admin') {
            $query->where('tuteur_id', $request->tuteur_id);
        }

        // Filtrer par jour si fourni
        if ($request->has('jour_semaine')) {
            $query->where('jour_semaine', $request->jour_semaine);
        }

        // Filtrer par statut actif si fourni
        if ($request->has('actif')) {
            $query->where('actif', $request->boolean('actif'));
        }

        $disponibilites = $query->orderBy('jour_semaine')
            ->orderBy('heure_debut')
            ->get();

        return response()->json([
            'success' => true,
            'disponibilites' => $disponibilites
        ]);
    }

    /**
     * Créer une disponibilité
     */
    public function store(Request $request): JsonResponse
    {
        $user = auth()->user();
        $user->load('tuteur');

        // Seuls les tuteurs peuvent créer des disponibilités
        if ($user->role !== 'tuteur' || !$user->tuteur) {
            return response()->json([
                'success' => false,
                'message' => 'Seuls les tuteurs peuvent créer des disponibilités'
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'jour_semaine' => 'required|in:lundi,mardi,mercredi,jeudi,vendredi,samedi,dimanche',
            'heure_debut' => 'required|date_format:H:i',
            'heure_fin' => 'required|date_format:H:i|after:heure_debut',
            'actif' => 'boolean',
        ], [
            'jour_semaine.required' => 'Le jour de la semaine est obligatoire',
            'jour_semaine.in' => 'Jour de la semaine invalide',
            'heure_debut.required' => 'L\'heure de début est obligatoire',
            'heure_debut.date_format' => 'Format d\'heure invalide (HH:mm)',
            'heure_fin.required' => 'L\'heure de fin est obligatoire',
            'heure_fin.date_format' => 'Format d\'heure invalide (HH:mm)',
            'heure_fin.after' => 'L\'heure de fin doit être après l\'heure de début',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $validator->errors()
            ], 422);
        }

        // Vérifier qu'il n'y a pas de chevauchement
        $chevauchement = Disponibilite::where('tuteur_id', $user->tuteur->id)
            ->where('jour_semaine', $request->jour_semaine)
            ->where('actif', true)
            ->where(function ($query) use ($request) {
                $query->whereBetween('heure_debut', [$request->heure_debut, $request->heure_fin])
                    ->orWhereBetween('heure_fin', [$request->heure_debut, $request->heure_fin])
                    ->orWhere(function ($q) use ($request) {
                        $q->where('heure_debut', '<=', $request->heure_debut)
                          ->where('heure_fin', '>=', $request->heure_fin);
                    });
            })
            ->exists();

        if ($chevauchement) {
            return response()->json([
                'success' => false,
                'message' => 'Cette disponibilité chevauche avec une autre disponibilité existante'
            ], 422);
        }

        try {
            $disponibilite = Disponibilite::create([
                'tuteur_id' => $user->tuteur->id,
                'jour_semaine' => $request->jour_semaine,
                'heure_debut' => $request->heure_debut,
                'heure_fin' => $request->heure_fin,
                'actif' => $request->boolean('actif', true),
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Disponibilité créée avec succès',
                'disponibilite' => $disponibilite
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de la disponibilité',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Modifier une disponibilité
     */
    public function update(Request $request, Disponibilite $disponibilite): JsonResponse
    {
        $user = auth()->user();
        $user->load('tuteur');

        // Vérifier les autorisations
        if ($user->role !== 'tuteur' || !$user->tuteur || $disponibilite->tuteur_id !== $user->tuteur->id) {
            if ($user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }
        }

        $validator = Validator::make($request->all(), [
            'jour_semaine' => 'sometimes|required|in:lundi,mardi,mercredi,jeudi,vendredi,samedi,dimanche',
            'heure_debut' => 'sometimes|required|date_format:H:i',
            'heure_fin' => 'sometimes|required|date_format:H:i|after:heure_debut',
            'actif' => 'boolean',
        ], [
            'jour_semaine.required' => 'Le jour de la semaine est obligatoire',
            'jour_semaine.in' => 'Jour de la semaine invalide',
            'heure_debut.required' => 'L\'heure de début est obligatoire',
            'heure_debut.date_format' => 'Format d\'heure invalide (HH:mm)',
            'heure_fin.required' => 'L\'heure de fin est obligatoire',
            'heure_fin.date_format' => 'Format d\'heure invalide (HH:mm)',
            'heure_fin.after' => 'L\'heure de fin doit être après l\'heure de début',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $validator->errors()
            ], 422);
        }

        // Vérifier les chevauchements si les heures changent
        if ($request->has('heure_debut') || $request->has('heure_fin') || $request->has('jour_semaine')) {
            $jour = $request->jour_semaine ?? $disponibilite->jour_semaine;
            $heureDebut = $request->heure_debut ?? $disponibilite->heure_debut;
            $heureFin = $request->heure_fin ?? $disponibilite->heure_fin;

            $chevauchement = Disponibilite::where('tuteur_id', $disponibilite->tuteur_id)
                ->where('id', '!=', $disponibilite->id)
                ->where('jour_semaine', $jour)
                ->where('actif', true)
                ->where(function ($query) use ($heureDebut, $heureFin) {
                    $query->whereBetween('heure_debut', [$heureDebut, $heureFin])
                        ->orWhereBetween('heure_fin', [$heureDebut, $heureFin])
                        ->orWhere(function ($q) use ($heureDebut, $heureFin) {
                            $q->where('heure_debut', '<=', $heureDebut)
                              ->where('heure_fin', '>=', $heureFin);
                        });
                })
                ->exists();

            if ($chevauchement) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cette disponibilité chevauche avec une autre disponibilité existante'
                ], 422);
            }
        }

        try {
            $disponibilite->update($request->only(['jour_semaine', 'heure_debut', 'heure_fin', 'actif']));

            return response()->json([
                'success' => true,
                'message' => 'Disponibilité modifiée avec succès',
                'disponibilite' => $disponibilite->fresh()
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la modification de la disponibilité',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Supprimer une disponibilité
     */
    public function destroy(Disponibilite $disponibilite): JsonResponse
    {
        $user = auth()->user();
        $user->load('tuteur');

        // Vérifier les autorisations
        if ($user->role !== 'tuteur' || !$user->tuteur || $disponibilite->tuteur_id !== $user->tuteur->id) {
            if ($user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }
        }

        try {
            $disponibilite->delete();

            return response()->json([
                'success' => true,
                'message' => 'Disponibilité supprimée avec succès'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la suppression de la disponibilité',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Vérifier si un tuteur est disponible à une date/heure donnée
     */
    public function verifierDisponibilite(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'tuteur_id' => 'required|exists:tuteurs,id',
            'date_heure' => 'required|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $validator->errors()
            ], 422);
        }

        $date = \Carbon\Carbon::parse($request->date_heure);
        $jourSemaine = strtolower($date->format('l'));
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
        $heure = $date->format('H:i');

        $disponible = Disponibilite::where('tuteur_id', $request->tuteur_id)
            ->where('jour_semaine', $jour)
            ->where('actif', true)
            ->where('heure_debut', '<=', $heure)
            ->where('heure_fin', '>=', $heure)
            ->exists();

        return response()->json([
            'success' => true,
            'disponible' => $disponible
        ]);
    }
}



