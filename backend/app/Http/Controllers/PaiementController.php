<?php

namespace App\Http\Controllers;

use App\Http\Requests\PaiementRequest;
use App\Models\Paiement;
use App\Services\OrangeMoneyService;
use App\Services\WaveService;
use App\Events\PaiementReussi;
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
        $query = Paiement::with(['user']);

        // Filtrer selon le rôle
        if ($user->role === 'admin') {
            // Les admins voient tous les paiements - pas de filtre
        } elseif ($user->role === 'eleve') {
            // Les élèves voient uniquement leurs propres paiements
            $query->where('user_id', $user->id);
        } elseif ($user->role === 'tuteur' && $user->tuteur) {
            // Les tuteurs voient les paiements liés à leurs sessions
            // Pour les paiements de type 'session', reference_id contient l'ID de la réservation
            // On doit charger les réservations pour trouver les sessions associées
            $query->where(function ($q) use ($user) {
                $q->where('user_id', $user->id) // Leurs propres paiements (s'ils payent quelque chose)
                  ->orWhere(function ($q2) use ($user) {
                      // Ou les paiements de réservations où ils sont tuteurs
                      $q2->where('type_paiement', 'session')
                         ->whereIn('reference_id', function ($subQuery) use ($user) {
                             $subQuery->select('id')
                                      ->from('reservations')
                                      ->where('tuteur_id', $user->tuteur->id);
                         });
                  });
            });
        } else {
            // Si l'utilisateur n'a pas de profil, retourner un tableau vide
            return response()->json([
                'success' => true,
                'paiements' => [
                    'data' => [],
                    'total' => 0,
                    'per_page' => 20,
                    'current_page' => 1,
                    'last_page' => 1
                ]
            ]);
        }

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

        $paiements = $query->orderBy('created_at', 'desc')->paginate(50); // Augmenter à 50 pour voir plus de transactions

        // Pour chaque paiement de type 'session', charger la réservation associée pour enrichir les données
        $paiements->getCollection()->transform(function ($paiement) {
            if ($paiement->type_paiement === 'session' && $paiement->reference_id) {
                try {
                    $reservation = \App\Models\Reservation::with(['cours.matiere', 'tuteur.user', 'eleve.user'])
                        ->find($paiement->reference_id);
                    if ($reservation) {
                        // Ajouter des informations enrichies au paiement
                        $paiement->reservation = $reservation;
                        // Créer une description si elle n'existe pas
                        if (!$paiement->description) {
                            $coursTitre = $reservation->cours ? $reservation->cours->titre : 'Session';
                            $matiere = $reservation->cours && $reservation->cours->matiere 
                                ? $reservation->cours->matiere->nom 
                                : 'Matière';
                            $paiement->description = "Paiement session - {$coursTitre} ({$matiere})";
                        }
                    }
                } catch (\Exception $e) {
                    // Ignorer les erreurs silencieusement
                    \Log::debug('Erreur lors du chargement de la réservation pour paiement', [
                        'paiement_id' => $paiement->id,
                        'reference_id' => $paiement->reference_id,
                        'error' => $e->getMessage()
                    ]);
                }
            }
            return $paiement;
        });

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

            // Calculer la commission de l'admin (20% du montant total)
            $commissionAdmin = $request->montant * 0.20; // 20% pour l'admin
            $montantNetTuteur = $request->montant * 0.80; // 80% pour le tuteur

            // Les frais de transaction (Orange Money, Wave) sont en plus de la commission
            // Pour l'instant, on les inclut dans la commission totale
            // Vous pouvez les séparer si nécessaire
            $fraisTransaction = $this->calculerFraisTransaction($request->montant, $request->methode_paiement);
            
            // La commission totale inclut la commission admin (20%) + les frais de transaction
            // Le montant net pour le tuteur est le montant total - commission admin - frais transaction
            $fraisPlateformeTotal = $commissionAdmin + $fraisTransaction;
            $montantNetFinal = $request->montant - $fraisPlateformeTotal;

            $paiement = Paiement::create([
                'user_id' => $user->id,
                'type_paiement' => $request->type_paiement,
                'reference_id' => $request->reference_id,
                'montant' => $request->montant,
                'methode_paiement' => $request->methode_paiement,
                'numero_telephone' => $request->numero_telephone,
                'frais_plateforme' => $fraisPlateformeTotal, // Commission admin + frais transaction
                'montant_net' => $montantNetFinal, // Montant que le tuteur reçoit (80% - frais transaction)
                'metadata' => [
                    'commission_admin' => $commissionAdmin,
                    'montant_brut_tuteur' => $montantNetTuteur,
                    'frais_transaction' => $fraisTransaction,
                    'pourcentage_commission' => 20
                ]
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
     * Payer une réservation
     */
    public function payerReservation(Request $request, \App\Models\Reservation $reservation): JsonResponse
    {
        try {
            $user = auth()->user();

            // Vérifier que l'utilisateur est un élève
            if ($user->role !== 'eleve') {
                return response()->json([
                    'success' => false,
                    'message' => 'Seuls les élèves peuvent payer leurs réservations'
                ], 403);
            }

            // Vérifier que la réservation appartient à l'élève
            $user->load('eleve');
            if (!$user->eleve || $reservation->eleve_id !== $user->eleve->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cette réservation ne vous appartient pas'
                ], 403);
            }

            // Vérifier que la réservation est confirmée ou en attente
            if (!in_array($reservation->statut, ['confirmee', 'en_attente'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cette réservation ne peut plus être payée'
                ], 422);
            }

            // Vérifier qu'il n'y a pas déjà un paiement réussi pour cette réservation
            $paiementExistant = Paiement::where('type_paiement', 'session')
                ->where('reference_id', $reservation->id)
                ->where('statut', 'reussie')
                ->first();

            if ($paiementExistant) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cette réservation a déjà été payée'
                ], 422);
            }

            // Valider les données de paiement
            $request->validate([
                'methode_paiement' => 'required|in:orange_money,wave,stripe,carte_bancaire',
                'numero_telephone' => 'required_if:methode_paiement,orange_money,wave|nullable|string',
            ]);

            $montant = $reservation->prix;

            // Calculer la commission de l'admin (20% du montant total)
            $commissionAdmin = round($montant * 0.20, 2); // 20% pour l'admin (1000 F sur 5000 F)
            $montantNetTuteur = round($montant * 0.80, 2); // 80% pour le tuteur (4000 F sur 5000 F)

            // Calculer les frais de transaction
            $fraisTransaction = $this->calculerFraisTransaction($montant, $request->methode_paiement);
            
            // La commission totale inclut la commission admin (20%) + les frais de transaction
            $fraisPlateformeTotal = $commissionAdmin + $fraisTransaction;
            $montantNetFinal = $montant - $fraisPlateformeTotal;

            // Créer le paiement
            $paiement = Paiement::create([
                'user_id' => $user->id,
                'type_paiement' => 'session',
                'reference_id' => $reservation->id,
                'montant' => $montant,
                'methode_paiement' => $request->methode_paiement,
                'numero_telephone' => $request->numero_telephone,
                'frais_plateforme' => $fraisPlateformeTotal, // Commission admin + frais transaction
                'montant_net' => $montantNetFinal, // Montant que le tuteur reçoit (80% - frais transaction)
                'metadata' => [
                    'commission_admin' => $commissionAdmin,
                    'montant_brut_tuteur' => $montantNetTuteur,
                    'frais_transaction' => $fraisTransaction,
                    'pourcentage_commission' => 20,
                    'reservation_id' => $reservation->id,
                    'tuteur_id' => $reservation->tuteur_id,
                ]
            ]);

            // Traiter selon la méthode
            $resultat = match($request->methode_paiement) {
                'orange_money' => $this->traiterOrangeMoney($paiement, $request),
                'wave' => $this->traiterWave($paiement, $request),
                'stripe', 'carte_bancaire' => $this->traiterStripe($paiement, $request),
                default => ['success' => false, 'message' => 'Méthode de paiement non supportée']
            };

            if ($resultat['success']) {
                $paiement->update([
                    'statut' => 'en_cours',
                    'transaction_id' => $resultat['transaction_id'] ?? null,
                    'reference_externe' => $resultat['reference'] ?? null,
                ]);

                // Si le paiement est immédiatement réussi (comme Stripe), confirmer automatiquement
                if (isset($resultat['statut']) && $resultat['statut'] === 'reussie') {
                    $paiement->update(['statut' => 'reussie', 'date_transaction' => now()]);
                    
                    // Confirmer la réservation si elle est en attente
                    if ($reservation->statut === 'en_attente') {
                        $reservation->confirmer();
                    }
                    
                    event(new PaiementReussi($paiement));
                }
            }

            return response()->json([
                'success' => $resultat['success'],
                'message' => $resultat['message'] ?? 'Paiement initié avec succès',
                'paiement' => $paiement->load('user'),
                'commission' => [
                    'montant_total' => $montant,
                    'commission_admin' => $commissionAdmin,
                    'montant_net_tuteur' => $montantNetFinal,
                    'pourcentage_commission' => 20,
                    'frais_transaction' => $fraisTransaction
                ],
                'data' => $resultat['data'] ?? null
            ], $resultat['success'] ? 201 : 422);

        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erreur de validation',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erreur lors du paiement de la réservation', [
                'error' => $e->getMessage(),
                'reservation_id' => $reservation->id,
                'user_id' => auth()->id()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erreur lors du traitement du paiement',
                'error' => config('app.debug') ? $e->getMessage() : 'Une erreur est survenue'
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
            $ancienStatut = $paiement->statut;
            $paiement->update([
                'statut' => $statutActuel['statut'],
                'date_transaction' => $statutActuel['statut'] === 'reussie' ? now() : null,
            ]);

            // Diffuser l'événement si le paiement est réussi
            if ($statutActuel['statut'] === 'reussie' && $ancienStatut !== 'reussie') {
                $paiement->refresh();
                
                // Si le paiement est lié à une réservation, mettre à jour la réservation
                if ($paiement->type_paiement === 'session' && $paiement->reference_id) {
                    try {
                        // Vérifier si c'est une réservation ou une session
                        $reservation = \App\Models\Reservation::where('id', $paiement->reference_id)->first();
                        if ($reservation && $reservation->statut === 'en_attente') {
                            // Confirmer automatiquement la réservation si le paiement est réussi
                            $reservation->confirmer();
                        }
                    } catch (\Exception $e) {
                        \Log::error('Erreur lors de la confirmation de la réservation après paiement', [
                            'error' => $e->getMessage(),
                            'paiement_id' => $paiement->id,
                            'reference_id' => $paiement->reference_id
                        ]);
                    }
                }
                
                event(new PaiementReussi($paiement));
            }
        }

        return response()->json([
            'success' => true,
            'paiement' => $paiement->fresh()->load('user'),
            'statut' => $paiement->fresh()->statut,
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
    /**
     * Calculer les frais de transaction (Orange Money, Wave, etc.)
     * Ces frais sont en plus de la commission de l'admin (20%)
     */
    private function calculerFraisTransaction($montant, $methode): float
    {
        $tauxFrais = match($methode) {
            'orange_money' => 0.015, // 1.5%
            'wave' => 0.01, // 1%
            'stripe' => 0.025, // 2.5%
            default => 0
        };

        return round($montant * $tauxFrais, 2);
    }

    /**
     * Calculer la commission de l'admin (20% du montant total)
     */
    private function calculerCommissionAdmin($montant): float
    {
        return round($montant * 0.20, 2); // 20% pour l'admin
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

        // Récupérer les paiements associés aux sessions pour avoir les vraies commissions
        $sessionIds = $sessions->pluck('id');
        $paiements = Paiement::where('type_paiement', 'session')
            ->whereIn('reference_id', $sessionIds)
            ->where('statut', 'reussie')
            ->get()
            ->keyBy('reference_id');

        return $sessions->map(function ($session) use ($paiements) {
            $paiement = $paiements->get($session->id);
            
            // Si un paiement existe, utiliser les données réelles
            if ($paiement) {
                $commissionAdmin = $paiement->metadata['commission_admin'] ?? ($session->prix * 0.20);
                $montantNet = $paiement->montant_net ?? ($session->prix * 0.80);
            } else {
                // Sinon, calculer avec le taux par défaut (20%)
                $commissionAdmin = $session->prix * 0.20; // 20% de commission pour l'admin
                $montantNet = $session->prix * 0.80; // 80% pour le tuteur
            }
            
            return [
                'Date' => $session->date_heure_debut->format('d/m/Y'),
                'Élève' => $session->eleve->user->nom_complet ?? 'Élève',
                'Matière' => $session->cours->matiere->nom ?? 'Session libre',
                'Durée' => $session->duree_formatee ?? $session->duree_minutes . ' min',
                'Prix Brut' => $session->prix,
                'Commission Admin (20%)' => $commissionAdmin,
                'Prix Net (Tuteur)' => $montantNet,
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