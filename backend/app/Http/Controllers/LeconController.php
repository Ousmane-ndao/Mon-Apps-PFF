<?php

namespace App\Http\Controllers;

use App\Http\Requests\LeconRequest;
use App\Models\Lecon;
use App\Models\Cours;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class LeconController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
    }

    /**
     * Liste des leçons d'un cours
     */
    public function index(Request $request, Cours $cours): JsonResponse
    {
        $user = auth()->user();
        $coursId = $cours->id;

        // Vérifier les autorisations
        // Les tuteurs peuvent voir toutes leurs leçons (actives et inactives)
        // Les élèves peuvent voir seulement les leçons actives des cours qu'ils ont réservés
        if ($user->role === 'tuteur' && $user->tuteur) {
            if ($cours->tuteur_id !== $user->tuteur->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }
            // Tuteurs voient toutes les leçons (actives et inactives)
            $lecons = $cours->lecons()->orderBy('ordre', 'asc')->get();
        } elseif ($user->role === 'eleve' && $user->eleve) {
            // Vérifier que l'élève a réservé ou a une session avec ce cours
            $aReservation = $user->eleve->reservations()
                ->where('cours_id', $coursId)
                ->whereIn('statut', ['confirmee', 'en_attente', 'terminee'])
                ->exists();
            
            $aSession = $user->eleve->sessions()
                ->where('cours_id', $coursId)
                ->whereIn('statut', ['programmee', 'en_cours', 'terminee'])
                ->exists();
            
            $aAcces = $aReservation || $aSession;

            // Si l'élève n'a pas accès complet, vérifier s'il peut voir les leçons gratuites
            if (!$aAcces) {
                // Les élèves peuvent toujours voir les leçons gratuites sans réservation
                $leconsGratuites = $cours->leconsActives()
                    ->where('est_gratuit', true)
                    ->orderBy('ordre', 'asc')
                    ->get();
                
                if ($leconsGratuites->isEmpty()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Vous devez réserver ce cours pour accéder à son contenu. Réservez maintenant pour accéder à toutes les leçons.'
                    ], 403);
                }
                
                // Retourner seulement les leçons gratuites
                return response()->json([
                    'success' => true,
                    'lecons' => $leconsGratuites,
                    'message' => 'Vous visualisez les leçons gratuites. Réservez le cours pour accéder à tout le contenu.',
                    'acces_limite' => true
                ]);
            }
            
            // Élèves avec accès complet voient toutes les leçons actives
            $lecons = $cours->leconsActives()->orderBy('ordre', 'asc')->get();
        } elseif ($user->role === 'admin') {
            // Admins voient toutes les leçons
            $lecons = $cours->lecons()->orderBy('ordre', 'asc')->get();
        } else {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'lecons' => $lecons
        ]);
    }

    /**
     * Afficher une leçon
     */
    public function show(Lecon $lecon): JsonResponse
    {
        $user = auth()->user();
        $cours = $lecon->cours;

        // Vérifier les autorisations
        if ($user->role === 'tuteur' && $user->tuteur) {
            if ($cours->tuteur_id !== $user->tuteur->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }
        } elseif ($user->role === 'eleve' && $user->eleve) {
            // Vérifier que l'élève a réservé ou a une session avec ce cours
            $aReservation = $user->eleve->reservations()
                ->where('cours_id', $cours->id)
                ->whereIn('statut', ['confirmee', 'en_attente', 'terminee'])
                ->exists();
            
            $aSession = $user->eleve->sessions()
                ->where('cours_id', $cours->id)
                ->whereIn('statut', ['programmee', 'en_cours', 'terminee'])
                ->exists();
            
            $aAcces = $aReservation || $aSession;

            // Si la leçon est gratuite, permettre l'accès même sans réservation
            if (!$aAcces && !$lecon->est_gratuit) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous devez réserver ce cours pour accéder à cette leçon. Les leçons gratuites sont accessibles sans réservation.'
                ], 403);
            }
            
            // Si la leçon n'est pas active, les élèves ne peuvent pas y accéder (sauf si réservé)
            if (!$lecon->est_actif && !$aAcces) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cette leçon n\'est plus disponible'
                ], 404);
            }
        } elseif ($user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        return response()->json([
            'success' => true,
            'lecon' => $lecon->load('cours')
        ]);
    }

    /**
     * Créer une nouvelle leçon
     */
    public function store(LeconRequest $request, Cours $cours): JsonResponse
    {
        try {
            $user = auth()->user();

            if ($user->role !== 'tuteur' && $user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Seuls les tuteurs peuvent créer des leçons'
                ], 403);
            }

            // Vérifier que le tuteur est le propriétaire du cours
            if ($user->role === 'tuteur' && $user->tuteur && $cours->tuteur_id !== $user->tuteur->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous ne pouvez créer des leçons que pour vos propres cours'
                ], 403);
            }

            $fichierUrl = null;
            $fichierNom = null;
            $fichierType = null;
            $fichierTaille = null;

            // Gérer l'upload du fichier si présent
            if ($request->hasFile('fichier')) {
                $fichier = $request->file('fichier');
                $nomFichier = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $fichier->getClientOriginalName());
                $cheminFichier = $fichier->storeAs('lecons', $nomFichier, 'public');
                $fichierUrl = Storage::url($cheminFichier);
                $fichierNom = $fichier->getClientOriginalName();
                $fichierType = $fichier->getMimeType();
                $fichierTaille = $fichier->getSize();
            }

            // Déterminer l'ordre si non fourni
            $ordre = $request->ordre ?? ($cours->lecons()->max('ordre') ?? 0) + 1;

            $lecon = Lecon::create([
                'cours_id' => $cours->id,
                'titre' => $request->titre,
                'description' => $request->description,
                'contenu' => $request->contenu,
                'ordre' => $ordre,
                'duree_minutes' => $request->duree_minutes,
                'type' => $request->type,
                'url_video' => $request->url_video,
                'fichier_url' => $fichierUrl,
                'fichier_nom' => $fichierNom,
                'fichier_type' => $fichierType,
                'fichier_taille' => $fichierTaille,
                'est_gratuit' => $request->est_gratuit ?? false,
                'est_actif' => $request->est_actif ?? true,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Leçon créée avec succès',
                'lecon' => $lecon->load('cours')
            ], 201);

        } catch (\Exception $e) {
            \Log::error('Erreur lors de la création de la leçon', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la création de la leçon',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
            ], 500);
        }
    }

    /**
     * Mettre à jour une leçon
     */
    public function update(Request $request, Lecon $lecon): JsonResponse
    {
        try {
            $user = auth()->user();
            $cours = $lecon->cours;
            
            // Valider les données (sans LeconRequest pour permettre FormData)
            $validated = $request->validate([
                'cours_id' => 'sometimes|exists:cours,id',
                'titre' => 'sometimes|required|string|max:255',
                'description' => 'nullable|string|max:1000',
                'contenu' => 'nullable|string',
                'ordre' => 'nullable|integer|min:0',
                'duree_minutes' => 'nullable|integer|min:1|max:600',
                'type' => 'sometimes|required|in:video,document,texte,exercice,quiz',
                'url_video' => 'nullable|url',
                'fichier' => 'nullable|file|mimes:pdf,doc,docx,ppt,pptx,zip,rar|max:51200',
                'est_gratuit' => 'nullable|boolean',
                'est_actif' => 'nullable|boolean',
            ]);

            // Vérifier les autorisations
            if ($user->role === 'tuteur' && $user->tuteur) {
                if ($cours->tuteur_id !== $user->tuteur->id) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Vous ne pouvez modifier que vos propres leçons'
                    ], 403);
                }
            } elseif ($user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            // Mettre à jour le cours_id si fourni
            if ($request->has('cours_id') && $request->cours_id !== $cours->id) {
                $nouveauCours = Cours::findOrFail($request->cours_id);
                if ($user->role === 'tuteur' && $nouveauCours->tuteur_id !== $user->tuteur->id) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Vous ne pouvez déplacer une leçon que vers vos propres cours'
                    ], 403);
                }
            }

            $fichierUrl = $lecon->fichier_url;
            $fichierNom = $lecon->fichier_nom;
            $fichierType = $lecon->fichier_type;
            $fichierTaille = $lecon->fichier_taille;

            // Gérer l'upload d'un nouveau fichier si présent
            if ($request->hasFile('fichier')) {
                // Supprimer l'ancien fichier s'il existe
                if ($lecon->fichier_url) {
                    $ancienChemin = str_replace('/storage/', '', $lecon->fichier_url);
                    if (Storage::disk('public')->exists($ancienChemin)) {
                        Storage::disk('public')->delete($ancienChemin);
                    }
                }

                $fichier = $request->file('fichier');
                $nomFichier = time() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $fichier->getClientOriginalName());
                $cheminFichier = $fichier->storeAs('lecons', $nomFichier, 'public');
                $fichierUrl = Storage::url($cheminFichier);
                $fichierNom = $fichier->getClientOriginalName();
                $fichierType = $fichier->getMimeType();
                $fichierTaille = $fichier->getSize();
            }

            $lecon->update([
                'cours_id' => $request->input('cours_id', $lecon->cours_id),
                'titre' => $request->input('titre', $lecon->titre),
                'description' => $request->input('description', $lecon->description),
                'contenu' => $request->input('contenu', $lecon->contenu),
                'ordre' => $request->input('ordre', $lecon->ordre),
                'duree_minutes' => $request->input('duree_minutes', $lecon->duree_minutes),
                'type' => $request->input('type', $lecon->type),
                'url_video' => $request->input('url_video', $lecon->url_video),
                'fichier_url' => $fichierUrl,
                'fichier_nom' => $fichierNom,
                'fichier_type' => $fichierType,
                'fichier_taille' => $fichierTaille,
                'est_gratuit' => $request->has('est_gratuit') ? (bool)$request->input('est_gratuit') : $lecon->est_gratuit,
                'est_actif' => $request->has('est_actif') ? (bool)$request->input('est_actif') : $lecon->est_actif,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Leçon mise à jour avec succès',
                'lecon' => $lecon->load('cours')
            ]);

        } catch (\Exception $e) {
            \Log::error('Erreur lors de la mise à jour de la leçon', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la mise à jour de la leçon',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
            ], 500);
        }
    }

    /**
     * Supprimer une leçon
     */
    public function destroy(Lecon $lecon): JsonResponse
    {
        try {
            $user = auth()->user();
            $cours = $lecon->cours;

            // Vérifier les autorisations
            if ($user->role === 'tuteur' && $user->tuteur) {
                if ($cours->tuteur_id !== $user->tuteur->id) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Vous ne pouvez supprimer que vos propres leçons'
                    ], 403);
                }
            } elseif ($user->role !== 'admin') {
                return response()->json([
                    'success' => false,
                    'message' => 'Accès non autorisé'
                ], 403);
            }

            // Supprimer le fichier associé s'il existe
            if ($lecon->fichier_url) {
                $chemin = str_replace('/storage/', '', $lecon->fichier_url);
                if (Storage::disk('public')->exists($chemin)) {
                    Storage::disk('public')->delete($chemin);
                }
            }

            $lecon->delete();

            return response()->json([
                'success' => true,
                'message' => 'Leçon supprimée avec succès'
            ]);

        } catch (\Exception $e) {
            \Log::error('Erreur lors de la suppression de la leçon', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la suppression de la leçon',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
            ], 500);
        }
    }

    /**
     * Réorganiser l'ordre des leçons
     */
    public function reorder(Request $request): JsonResponse
    {
        try {
            $user = auth()->user();
            $lecons = $request->input('lecons', []); // Array de ['id' => X, 'ordre' => Y]

            if (empty($lecons)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Aucune leçon à réorganiser'
                ], 422);
            }

            foreach ($lecons as $leconData) {
                $lecon = Lecon::findOrFail($leconData['id']);
                $cours = $lecon->cours;

                // Vérifier les autorisations
                if ($user->role === 'tuteur' && $user->tuteur) {
                    if ($cours->tuteur_id !== $user->tuteur->id) {
                        continue; // Ignorer cette leçon
                    }
                } elseif ($user->role !== 'admin') {
                    continue;
                }

                $lecon->update(['ordre' => $leconData['ordre']]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Ordre des leçons mis à jour avec succès'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la réorganisation',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
            ], 500);
        }
    }
}

