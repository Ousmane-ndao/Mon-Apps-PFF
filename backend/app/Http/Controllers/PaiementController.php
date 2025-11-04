<?php

namespace App\Http\Controllers;

use App\Http\Requests\PaiementRequest;
use App\Models\Paiement;
use App\Services\OrangeMoneyService;
use App\Services\WaveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaiementController extends Controller
{
    protected $orangeMoneyService;
    protected $waveService;

    public function __construct(OrangeMoneyService $orangeMoneyService, WaveService $waveService)
    {
        $this->middleware('auth:api');
        $this->orangeMoneyService = $orangeMoneyService;
        $this->waveService = $waveService;
    }

    /**
     * Liste des paiements
     */
    public function index(Request $request): JsonResponse
    {
        $user = auth()->user();
        $query = Paiement::where('user_id', $user->id);

        // Filtres
        if ($request->has('statut')) {
            $query->where('statut', $request->statut);
        }

        if ($request->has('methode')) {
            $query->where('methode_paiement', $request->methode);
        }

        if ($request->has('date_debut')) {
            $query->where('created_at', '>=', $request->date_debut);
        }

        $paiements = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json([
            'success' => true,
            'paiements' => $paiements
        ]);
    }

    /**
     * Initier un paiement
     */
    public function store(PaiementRequest $request): JsonResponse
    {
        try {
            $user = auth()->user();

            $paiement = Paiement::create([
                'user_id' => $user->id,
                'type_paiement' => $request->type_paiement,
                'reference_id' => $request->reference_id,
                'montant' => $request->montant,
                'methode_paiement' => $request->methode_paiement,
                'numero_telephone' => $request->numero_telephone,
                'frais_plateforme' => $this->calculerFrais($request->montant, $request->methode_paiement),
            ]);

            // Calculer le montant net
            $paiement->update([
                'montant_net' => $paiement->montant - $paiement->frais_plateforme
            ]);

            // Traiter selon la méthode
            $resultat = match($request->methode_paiement) {
                'orange_money' => $this->traiterOrangeMoney($paiement, $request),
                'wave' => $this->traiterWave($paiement, $request),
                'stripe' => $this->traiterStripe($paiement, $request),
                default => ['success' => false, 'message' => 'Méthode de paiement non supportée']
            };

            if ($resultat['success']) {
                $paiement->update([
                    'statut' => 'en_cours',
                    'transaction_id' => $resultat['transaction_id'] ?? null,
                    'reference_externe' => $resultat['reference'] ?? null,
                ]);
            }

            return response()->json([
                'success' => $resultat['success'],
                'message' => $resultat['message'],
                'paiement' => $paiement,
                'data' => $resultat['data'] ?? null
            ], $resultat['success'] ? 201 : 422);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du traitement du paiement',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Vérifier le statut d'un paiement
     */
    public function verifierStatut(Paiement $paiement): JsonResponse
    {
        $user = auth()->user();

        if ($paiement->user_id !== $user->id && $user->role !== 'admin') {
            return response()->json([
                'success' => false,
                'message' => 'Accès non autorisé'
            ], 403);
        }

        // Vérifier le statut selon la méthode
        $statutActuel = match($paiement->methode_paiement) {
            'orange_money' => $this->orangeMoneyService->verifierStatut($paiement->reference_externe),
            'wave' => $this->waveService->verifierStatut($paiement->reference_externe),
            default => ['statut' => $paiement->statut]
        };

        // Mettre à jour si nécessaire
        if ($statutActuel['statut'] !== $paiement->statut) {
            $paiement->update([
                'statut' => $statutActuel['statut'],
                'date_transaction' => $statutActuel['statut'] === 'reussie' ? now() : null,
            ]);
        }

        return response()->json([
            'success' => true,
            'paiement' => $paiement,
            'statut_externe' => $statutActuel
        ]);
    }

    /**
     * Export des revenus (pour tuteurs)
     */
    public function exporterRevenus(Request $request): JsonResponse
    {
        $user = auth()->user();

        if ($user->role !== 'tuteur') {
            return response()->json([
                'success' => false,
                'message' => 'Seuls les tuteurs peuvent exporter leurs revenus'
            ], 403);
        }

        try {
            $tuteur = $user->tuteur;
            $format = $request->get('format', 'csv');
            
            // Récupérer les données de revenus
            $revenus = $this->obtenirDonneesRevenus($tuteur, $request);

            if ($format === 'csv') {
                return $this->exporterCSV($revenus);
            } elseif ($format === 'pdf') {
                return $this->exporterPDF($revenus);
            }

            return response()->json([
                'success' => false,
                'message' => 'Format d\'export non supporté'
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
    private function calculerFrais($montant, $methode): float
    {
        $tauxFrais = match($methode) {
            'orange_money' => 0.015, // 1.5%
            'wave' => 0.01, // 1%
            'stripe' => 0.025, // 2.5%
            default => 0
        };

        return round($montant * $tauxFrais, 2);
    }

    private function traiterOrangeMoney($paiement, $request): array
    {
        return $this->orangeMoneyService->initierPaiement([
            'montant' => $paiement->montant,
            'numero_telephone' => $request->numero_telephone,
            'reference_interne' => $paiement->id,
        ]);
    }

    private function traiterWave($paiement, $request): array
    {
        return $this->waveService->initierPaiement([
            'montant' => $paiement->montant,
            'numero_telephone' => $request->numero_telephone,
            'reference_interne' => $paiement->id,
        ]);
    }

    private function traiterStripe($paiement, $request): array
    {
        // Implémentation Stripe
        return [
            'success' => true,
            'message' => 'Paiement Stripe initié',
            'transaction_id' => 'stripe_' . $paiement->id,
        ];
    }

    private function peutGererRessource($user, $session): bool
    {
        if ($user->role === 'admin') return true;
        if ($user->role === 'tuteur') return $session->tuteur_id === $user->tuteur->id;
        return false;
    }

    private function obtenirDonneesRevenus($tuteur, $request): array
    {
        $dateDebut = $request->get('date_debut', now()->subMonths(6));
        $dateFin = $request->get('date_fin', now());

        $sessions = $tuteur->sessions()
            ->where('statut', 'terminee')
            ->whereBetween('date_heure_debut', [$dateDebut, $dateFin])
            ->with(['eleve.user'])
            ->get();

        return $sessions->map(function ($session) {
            $commission = $session->prix * 0.15; // 15% de commission
            return [
                'Date' => $session->date_heure_debut->format('d/m/Y'),
                'Élève' => $session->eleve->user->nom_complet,
                'Matière' => $session->cours->matiere->nom ?? 'Session libre',
                'Durée' => $session->duree_formatee,
                'Prix Brut' => $session->prix,
                'Commission' => $commission,
                'Prix Net' => $session->prix - $commission,
            ];
        })->toArray();
    }

    private function exporterCSV($donnees): JsonResponse
    {
        $csv = fopen('php://temp', 'w+');
        
        // En-têtes
        if (!empty($donnees)) {
            fputcsv($csv, array_keys($donnees[0]));
            
            // Données
            foreach ($donnees as $ligne) {
                fputcsv($csv, $ligne);
            }
        }

        rewind($csv);
        $contenuCSV = stream_get_contents($csv);
        fclose($csv);

        return response()->json([
            'success' => true,
            'filename' => 'revenus_' . now()->format('Y-m-d') . '.csv',
            'content' => base64_encode($contenuCSV),
            'mime_type' => 'text/csv'
        ]);
    }

    private function exporterPDF($donnees): JsonResponse
    {
        // Implémentation avec DomPDF
        $pdf = app('dompdf.wrapper');
        $html = view('exports.revenus', compact('donnees'))->render();
        $pdf->loadHTML($html);

        return response()->json([
            'success' => true,
            'filename' => 'revenus_' . now()->format('Y-m-d') . '.pdf',
            'content' => base64_encode($pdf->output()),
            'mime_type' => 'application/pdf'
        ]);
    }

    /**
     * Webhook Orange Money
     */
    public function webhookOrangeMoney(Request $request): JsonResponse
    {
        try {
            $resultat = $this->orangeMoneyService->gererWebhook($request->all());

            if ($resultat) {
                return response()->json(['success' => true, 'message' => 'Webhook traité']);
            }

            return response()->json(['success' => false, 'message' => 'Erreur traitement webhook'], 400);

        } catch (\Exception $e) {
            \Log::error('Erreur webhook Orange Money', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Erreur serveur'], 500);
        }
    }

    /**
     * Webhook Wave
     */
    public function webhookWave(Request $request): JsonResponse
    {
        try {
            $resultat = $this->waveService->gererWebhook($request->all());

            if ($resultat) {
                return response()->json(['success' => true, 'message' => 'Webhook traité']);
            }

            return response()->json(['success' => false, 'message' => 'Erreur traitement webhook'], 400);

        } catch (\Exception $e) {
            \Log::error('Erreur webhook Wave', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Erreur serveur'], 500);
        }
    }

    /**
     * Webhook Stripe
     */
    public function webhookStripe(Request $request): JsonResponse
    {
        try {
            // Implémentation webhook Stripe
            $payload = $request->all();
            // Traiter le webhook Stripe
            
            return response()->json(['success' => true, 'message' => 'Webhook Stripe traité']);

        } catch (\Exception $e) {
            \Log::error('Erreur webhook Stripe', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Erreur serveur'], 500);
        }
    }
}