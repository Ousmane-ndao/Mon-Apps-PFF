<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Session;
use App\Models\Paiement;
use App\Models\Tuteur;
use App\Models\Eleve;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AdminController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:api');
        $this->middleware('role:admin');
    }

    /**
     * Tableau de bord admin
     */
    public function dashboard(): JsonResponse
    {
        $stats = [
            'utilisateurs' => [
                'total' => User::count(),
                'tuteurs' => User::where('role', 'tuteur')->count(),
                'eleves' => User::where('role', 'eleve')->count(),
                'actifs' => User::where('actif', true)->count(),
                'nouveaux_mois' => User::whereMonth('created_at', now()->month)->count(),
            ],
            'sessions' => [
                'total' => Session::count(),
                'terminees' => Session::where('statut', 'terminee')->count(),
                'en_cours' => Session::where('statut', 'en_cours')->count(),
                'programmees' => Session::where('statut', 'programmee')->count(),
                'revenus_total' => Session::where('statut', 'terminee')->sum('prix'),
                'revenus_mois' => Session::where('statut', 'terminee')
                    ->whereMonth('date_heure_debut', now()->month)
                    ->sum('prix'),
            ],
            'paiements' => [
                'total' => Paiement::count(),
                'reussis' => Paiement::where('statut', 'reussie')->count(),
                'montant_total' => Paiement::where('statut', 'reussie')->sum('montant'),
                'montant_mois' => Paiement::where('statut', 'reussie')
                    ->whereMonth('created_at', now()->month)
                    ->sum('montant'),
                'par_methode' => Paiement::select('methode_paiement', DB::raw('count(*) as total'))
                    ->where('statut', 'reussie')
                    ->groupBy('methode_paiement')
                    ->get(),
            ],
        ];

        return response()->json([
            'success' => true,
            'stats' => $stats
        ]);
    }

    /**
     * Liste des utilisateurs
     */
    public function utilisateurs(Request $request): JsonResponse
    {
        // Charger les relations avec toutes les informations nécessaires pour les tuteurs
        $query = User::with([
            'tuteur.specialites',
            'tuteur.cours',
            'eleve'
        ]);

        // Filtres
        if ($request->has('role')) {
            $query->where('role', $request->role);
        }

        if ($request->has('actif')) {
            $query->where('actif', $request->actif === 'true');
        }

        if ($request->has('recherche')) {
            $recherche = $request->recherche;
            $query->where(function ($q) use ($recherche) {
                $q->where('nom', 'like', "%{$recherche}%")
                  ->orWhere('prenom', 'like', "%{$recherche}%")
                  ->orWhere('email', 'like', "%{$recherche}%");
            });
        }

        $utilisateurs = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json([
            'success' => true,
            'utilisateurs' => $utilisateurs
        ]);
    }

    /**
     * Activer ou désactiver un utilisateur
     */
    public function toggleStatutUtilisateur(Request $request, $userId): JsonResponse
    {
        try {
            $user = User::findOrFail($userId);
            
            // Ne pas permettre de désactiver soi-même
            if ($user->id === auth()->id()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous ne pouvez pas modifier votre propre statut'
                ], 403);
            }

            // Basculer le statut actif
            $user->actif = !$user->actif;
            $user->save();

            return response()->json([
                'success' => true,
                'message' => $user->actif ? 'Utilisateur activé avec succès' : 'Utilisateur désactivé avec succès',
                'utilisateur' => $user->load(['tuteur.specialites', 'tuteur.cours', 'eleve'])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la modification du statut',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mettre à jour le statut d'un utilisateur
     */
    public function updateUtilisateur(Request $request, $userId): JsonResponse
    {
        try {
            $user = User::findOrFail($userId);
            
            // Ne pas permettre de modifier son propre statut
            if ($user->id === auth()->id() && $request->has('actif')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Vous ne pouvez pas modifier votre propre statut'
                ], 403);
            }

            // Mettre à jour les champs autorisés
            if ($request->has('actif')) {
                $user->actif = $request->actif;
            }

            if ($request->has('role') && $user->id !== auth()->id()) {
                $user->role = $request->role;
            }

            $user->save();

            return response()->json([
                'success' => true,
                'message' => 'Utilisateur mis à jour avec succès',
                'utilisateur' => $user->load(['tuteur.specialites', 'tuteur.cours', 'eleve'])
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la mise à jour',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Statistiques globales
     */
    public function statistiques(Request $request): JsonResponse
    {
        $periode = $request->get('periode', 'mois'); // jour, semaine, mois, annee
        $dateDebut = $this->getDateDebut($periode);

        $stats = [
            'inscriptions' => User::where('created_at', '>=', $dateDebut)->count(),
            'sessions' => Session::where('created_at', '>=', $dateDebut)->count(),
            'sessions_terminees' => Session::where('statut', 'terminee')
                ->where('created_at', '>=', $dateDebut)
                ->count(),
            'revenus' => Session::where('statut', 'terminee')
                ->where('created_at', '>=', $dateDebut)
                ->sum('prix'),
            'paiements' => Paiement::where('created_at', '>=', $dateDebut)->count(),
            'paiements_reussis' => Paiement::where('statut', 'reussie')
                ->where('created_at', '>=', $dateDebut)
                ->count(),
            'evolution_inscriptions' => User::select(
                    DB::raw('DATE(created_at) as date'),
                    DB::raw('COUNT(*) as total')
                )
                ->where('created_at', '>=', $dateDebut)
                ->groupBy('date')
                ->orderBy('date')
                ->get(),
            'evolution_revenus' => Session::select(
                    DB::raw('DATE(date_heure_debut) as date'),
                    DB::raw('SUM(prix) as total')
                )
                ->where('statut', 'terminee')
                ->where('created_at', '>=', $dateDebut)
                ->groupBy('date')
                ->orderBy('date')
                ->get(),
        ];

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'periode' => $periode
        ]);
    }

    /**
     * Export de données
     */
    public function export(Request $request): JsonResponse
    {
        $type = $request->get('type', 'utilisateurs');
        $format = $request->get('format', 'csv');

        try {
            $donnees = match($type) {
                'utilisateurs' => $this->exporterUtilisateurs(),
                'sessions' => $this->exporterSessions(),
                'paiements' => $this->exporterPaiements(),
                default => []
            };

            if ($format === 'csv') {
                return $this->exporterCSV($donnees, $type);
            }

            return response()->json([
                'success' => false,
                'message' => 'Format non supporté'
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de l\'export',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Méthodes privées
    private function getDateDebut(string $periode): \Carbon\Carbon
    {
        return match($periode) {
            'jour' => now()->subDay(),
            'semaine' => now()->subWeek(),
            'mois' => now()->subMonth(),
            'annee' => now()->subYear(),
            default => now()->subMonth(),
        };
    }

    private function exporterUtilisateurs(): array
    {
        return User::with(['tuteur', 'eleve'])->get()->map(function ($user) {
            return [
                'ID' => $user->id,
                'Nom' => $user->nom,
                'Prénom' => $user->prenom,
                'Email' => $user->email,
                'Rôle' => $user->role,
                'Téléphone' => $user->telephone,
                'Actif' => $user->actif ? 'Oui' : 'Non',
                'Créé le' => $user->created_at->format('d/m/Y H:i'),
            ];
        })->toArray();
    }

    private function exporterSessions(): array
    {
        return Session::with(['tuteur.user', 'eleve.user'])->get()->map(function ($session) {
            return [
                'ID' => $session->id,
                'Tuteur' => $session->tuteur->user->nom_complet,
                'Élève' => $session->eleve->user->nom_complet,
                'Date' => $session->date_heure_debut->format('d/m/Y H:i'),
                'Durée' => $session->duree_formatee,
                'Prix' => $session->prix,
                'Statut' => $session->statut_format,
            ];
        })->toArray();
    }

    private function exporterPaiements(): array
    {
        return Paiement::with('user')->get()->map(function ($paiement) {
            return [
                'ID' => $paiement->id,
                'Utilisateur' => $paiement->user->nom_complet,
                'Type' => $paiement->type_paiement,
                'Montant' => $paiement->montant,
                'Méthode' => $paiement->methode_formatee,
                'Statut' => $paiement->statut_format,
                'Date' => $paiement->created_at->format('d/m/Y H:i'),
            ];
        })->toArray();
    }

    private function exporterCSV(array $donnees, string $type): JsonResponse
    {
        $csv = fopen('php://temp', 'w+');
        
        if (!empty($donnees)) {
            fputcsv($csv, array_keys($donnees[0]));
            
            foreach ($donnees as $ligne) {
                fputcsv($csv, $ligne);
            }
        }

        rewind($csv);
        $contenuCSV = stream_get_contents($csv);
        fclose($csv);

        return response()->json([
            'success' => true,
            'filename' => $type . '_' . now()->format('Y-m-d') . '.csv',
            'content' => base64_encode($contenuCSV),
            'mime_type' => 'text/csv'
        ]);
    }

    /**
     * Liste des tuteurs en attente de validation
     */
    public function tuteursEnAttente(Request $request): JsonResponse
    {
        try {
            $query = Tuteur::with(['user', 'specialites'])
                ->where('statut_validation', 'en_attente')
                ->orderBy('created_at', 'desc');

            // Filtres optionnels
            if ($request->has('recherche')) {
                $recherche = $request->recherche;
                $query->whereHas('user', function ($q) use ($recherche) {
                    $q->where('nom', 'like', "%{$recherche}%")
                      ->orWhere('prenom', 'like', "%{$recherche}%")
                      ->orWhere('email', 'like', "%{$recherche}%");
                });
            }

            $tuteurs = $query->paginate(20);

            return response()->json([
                'success' => true,
                'tuteurs' => $tuteurs
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la récupération des tuteurs',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Voir les détails complets d'un tuteur (pour validation)
     */
    public function voirTuteur($tuteurId): JsonResponse
    {
        try {
            $tuteur = Tuteur::with(['user', 'specialites', 'cours'])
                ->findOrFail($tuteurId);

            return response()->json([
                'success' => true,
                'tuteur' => $tuteur
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Tuteur non trouvé',
                'error' => $e->getMessage()
            ], 404);
        }
    }

    /**
     * Télécharger le CV d'un tuteur (admin uniquement)
     */
    public function telechargerCV($tuteurId)
    {
        try {
            $tuteur = Tuteur::findOrFail($tuteurId);
            
            if (!$tuteur->cv_url) {
                return response()->json([
                    'success' => false,
                    'message' => 'CV non trouvé pour ce tuteur'
                ], 404);
            }
            
            // Nettoyer le chemin - Storage::url() retourne /storage/cvs/fichier.pdf
            // Mais Storage::disk('public')->exists() a besoin de cvs/fichier.pdf
            $cheminCV = $tuteur->cv_url;
            
            // Enlever /storage/ du début si présent
            if (str_starts_with($cheminCV, '/storage/')) {
                $cheminCV = substr($cheminCV, 9); // Enlever '/storage/'
            }
            // Si l'URL est complète (http://...), extraire le chemin
            elseif (str_starts_with($cheminCV, 'http://') || str_starts_with($cheminCV, 'https://')) {
                $parts = parse_url($cheminCV);
                $path = ltrim($parts['path'] ?? '', '/');
                // Enlever 'storage/' si présent
                if (str_starts_with($path, 'storage/')) {
                    $cheminCV = substr($path, 8); // Enlever 'storage/'
                } else {
                    $cheminCV = $path;
                }
            }
            
            // Vérifier que le fichier existe
            if (!Storage::disk('public')->exists($cheminCV)) {
                \Log::error('CV non trouvé', [
                    'tuteur_id' => $tuteurId,
                    'chemin_essaye' => $cheminCV,
                    'cv_url_original' => $tuteur->cv_url,
                    'fichiers_disponibles' => Storage::disk('public')->files('cvs'),
                    'all_files' => Storage::disk('public')->allFiles('cvs')
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Fichier CV non trouvé sur le serveur. Chemin: ' . $cheminCV
                ], 404);
            }
            
            return Storage::disk('public')->download($cheminCV, $tuteur->cv_nom_fichier ?? 'cv.pdf');
            
        } catch (\Exception $e) {
            \Log::error('Erreur téléchargement CV', [
                'tuteur_id' => $tuteurId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du téléchargement du CV',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Télécharger la pièce d'identité d'un tuteur (admin uniquement)
     */
    public function telechargerPieceIdentite($tuteurId)
    {
        try {
            $tuteur = Tuteur::findOrFail($tuteurId);
            
            if (!$tuteur->piece_identite_url) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pièce d\'identité non trouvée pour ce tuteur'
                ], 404);
            }
            
            // Nettoyer le chemin - Storage::url() retourne /storage/pieces_identite/fichier.pdf
            // Mais Storage::disk('public')->exists() a besoin de pieces_identite/fichier.pdf
            $cheminPiece = $tuteur->piece_identite_url;
            
            // Enlever /storage/ du début si présent
            if (str_starts_with($cheminPiece, '/storage/')) {
                $cheminPiece = substr($cheminPiece, 9); // Enlever '/storage/'
            }
            // Si l'URL est complète (http://...), extraire le chemin
            elseif (str_starts_with($cheminPiece, 'http://') || str_starts_with($cheminPiece, 'https://')) {
                $parts = parse_url($cheminPiece);
                $path = ltrim($parts['path'] ?? '', '/');
                // Enlever 'storage/' si présent
                if (str_starts_with($path, 'storage/')) {
                    $cheminPiece = substr($path, 8); // Enlever 'storage/'
                } else {
                    $cheminPiece = $path;
                }
            }
            
            // Vérifier que le fichier existe
            if (!Storage::disk('public')->exists($cheminPiece)) {
                \Log::error('Pièce d\'identité non trouvée', [
                    'tuteur_id' => $tuteurId,
                    'chemin_essaye' => $cheminPiece,
                    'piece_identite_url_original' => $tuteur->piece_identite_url,
                    'fichiers_disponibles' => Storage::disk('public')->files('pieces_identite'),
                    'all_files' => Storage::disk('public')->allFiles('pieces_identite')
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Fichier pièce d\'identité non trouvé sur le serveur. Chemin: ' . $cheminPiece
                ], 404);
            }
            
            return Storage::disk('public')->download($cheminPiece, $tuteur->piece_identite_nom_fichier ?? 'piece_identite.pdf');
            
        } catch (\Exception $e) {
            \Log::error('Erreur téléchargement pièce d\'identité', [
                'tuteur_id' => $tuteurId,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du téléchargement de la pièce d\'identité',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Valider un tuteur (approuver son profil)
     */
    public function validerTuteur(Request $request, $tuteurId): JsonResponse
    {
        try {
            $tuteur = Tuteur::findOrFail($tuteurId);
            
            $tuteur->update([
                'statut_validation' => 'approuve',
                'verifie' => true,
                'date_validation' => now(),
                'commentaire_validation' => $request->commentaire ?? null
            ]);

            // Activer aussi l'utilisateur
            if ($tuteur->user) {
                $tuteur->user->update(['actif' => true]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Tuteur validé avec succès',
                'tuteur' => $tuteur->load(['user', 'specialites'])
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors de la validation',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Rejeter un tuteur
     */
    public function rejeterTuteur(Request $request, $tuteurId): JsonResponse
    {
        try {
            $tuteur = Tuteur::findOrFail($tuteurId);
            
            $tuteur->update([
                'statut_validation' => 'rejete',
                'verifie' => false,
                'date_validation' => now(),
                'commentaire_validation' => $request->commentaire ?? null
            ]);

            // Désactiver l'utilisateur
            if ($tuteur->user) {
                $tuteur->user->update(['actif' => false]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Tuteur rejeté',
                'tuteur' => $tuteur->load(['user', 'specialites'])
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du rejet',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}


