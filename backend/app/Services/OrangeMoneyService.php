<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OrangeMoneyService
{
    private $apiUrl;
    private $apiKey;
    private $secret;

    public function __construct()
    {
        $this->apiUrl = config('services.orange_money.api_url', 'https://api.orange.com/orange-money-webpay/dev/v1');
        $this->apiKey = config('services.orange_money.api_key');
        $this->secret = config('services.orange_money.secret');
    }

    /**
     * Initier un paiement Orange Money
     */
    public function initierPaiement(array $donnees): array
    {
        try {
            // Simulation pour la démo - remplacer par l'API réelle
            $reference = 'OM' . time() . rand(1000, 9999);
            
            // Dans un vrai environnement, faire l'appel API ici
            $response = $this->simulerApiOrangeMoney($donnees, $reference);

            if ($response['success']) {
                Log::info('Paiement Orange Money initié', [
                    'reference' => $reference,
                    'montant' => $donnees['montant'],
                    'telephone' => $donnees['numero_telephone']
                ]);

                return [
                    'success' => true,
                    'message' => 'Paiement Orange Money initié',
                    'reference' => $reference,
                    'transaction_id' => $response['transaction_id'],
                    'data' => [
                        'ussd_code' => $response['ussd_code'],
                        'instructions' => 'Composez le code USSD affiché pour confirmer le paiement'
                    ]
                ];
            }

            return [
                'success' => false,
                'message' => 'Erreur lors de l\'initiation du paiement Orange Money'
            ];

        } catch (\Exception $e) {
            Log::error('Erreur Orange Money', ['error' => $e->getMessage()]);
            
            return [
                'success' => false,
                'message' => 'Erreur technique Orange Money'
            ];
        }
    }

    /**
     * Vérifier le statut d'un paiement
     */
    public function verifierStatut(string $reference): array
    {
        try {
            // Simulation - remplacer par l'API réelle
            $statuts = ['en_cours', 'reussie', 'echec'];
            $statut = $statuts[array_rand($statuts)];

            return [
                'statut' => $statut,
                'reference' => $reference,
                'date_completion' => $statut === 'reussie' ? now() : null
            ];

        } catch (\Exception $e) {
            Log::error('Erreur vérification Orange Money', ['error' => $e->getMessage()]);
            
            return [
                'statut' => 'echec',
                'reference' => $reference
            ];
        }
    }

    /**
     * Simulation de l'API Orange Money (à remplacer)
     */
    private function simulerApiOrangeMoney(array $donnees, string $reference): array
    {
        // Simulation d'une réponse API
        return [
            'success' => true,
            'transaction_id' => 'OM_' . $reference,
            'ussd_code' => '#144*1*' . $donnees['montant'] . '*' . substr($reference, -6) . '#',
            'status' => 'pending'
        ];
    }

    /**
     * Webhook pour les notifications Orange Money
     */
    public function gererWebhook(array $donnees): bool
    {
        try {
            // Traiter la notification de statut
            $reference = $donnees['reference'] ?? null;
            $statut = $donnees['status'] ?? null;

            if ($reference && $statut) {
                $paiement = \App\Models\Paiement::where('reference_externe', $reference)->first();
                
                if ($paiement) {
                    $nouveauStatut = match($statut) {
                        'SUCCESS' => 'reussie',
                        'FAILED' => 'echec',
                        'PENDING' => 'en_cours',
                        default => 'echec'
                    };

                    $paiement->update([
                        'statut' => $nouveauStatut,
                        'date_transaction' => $nouveauStatut === 'reussie' ? now() : null,
                    ]);

                    return true;
                }
            }

            return false;

        } catch (\Exception $e) {
            Log::error('Erreur webhook Orange Money', ['error' => $e->getMessage()]);
            return false;
        }
    }
}