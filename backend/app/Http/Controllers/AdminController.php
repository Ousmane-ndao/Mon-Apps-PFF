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
        $query = User::with(['tuteur', 'eleve']);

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
}


