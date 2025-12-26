<?php

namespace App\Jobs;

use App\Events\PaiementReussi;
use App\Models\Paiement;
use App\Services\OrangeMoneyService;
use App\Services\WaveService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class VerifierPaiementsEnAttente implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $orangeMoneyService;
    protected $waveService;

    /**
     * Create a new job instance.
     */
    public function __construct()
    {
        $this->orangeMoneyService = app(OrangeMoneyService::class);
        $this->waveService = app(WaveService::class);
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        // Récupérer les paiements en attente ou en cours depuis moins de 24h
        $paiements = Paiement::whereIn('statut', ['en_attente', 'en_cours'])
            ->where('created_at', '>=', now()->subDay())
            ->whereNotNull('reference_externe')
            ->get();

        Log::info('Vérification des paiements en attente', [
            'nombre' => $paiements->count()
        ]);

        foreach ($paiements as $paiement) {
            try {
                $ancienStatut = $paiement->statut;
                $nouveauStatut = null;

                // Vérifier le statut selon la méthode de paiement
                if ($paiement->methode_paiement === 'orange_money') {
                    $resultat = $this->orangeMoneyService->verifierStatut($paiement->reference_externe);
                    $nouveauStatut = $resultat['statut'] ?? null;
                } elseif ($paiement->methode_paiement === 'wave') {
                    $resultat = $this->waveService->verifierStatut($paiement->reference_externe);
                    $nouveauStatut = $resultat['statut'] ?? null;
                }

                // Mettre à jour le statut si différent
                if ($nouveauStatut && $nouveauStatut !== $ancienStatut) {
                    $paiement->update([
                        'statut' => $nouveauStatut,
                        'date_transaction' => $nouveauStatut === 'reussie' ? now() : null,
                    ]);

                    // Diffuser l'événement si le paiement est réussi
                    if ($nouveauStatut === 'reussie' && $ancienStatut !== 'reussie') {
                        event(new PaiementReussi($paiement->fresh()));
                    }

                    Log::info('Paiement mis à jour', [
                        'paiement_id' => $paiement->id,
                        'ancien_statut' => $ancienStatut,
                        'nouveau_statut' => $nouveauStatut,
                        'reference' => $paiement->reference_externe
                    ]);
                }
            } catch (\Exception $e) {
                Log::error('Erreur lors de la vérification du paiement', [
                    'paiement_id' => $paiement->id,
                    'error' => $e->getMessage()
                ]);
            }
        }
    }
}
