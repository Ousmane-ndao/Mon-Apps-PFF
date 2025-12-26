<?php

namespace App\Listeners;

use App\Events\PaiementReussi;
use App\Notifications\PaiementReussiNotification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;

class EnvoyerNotificationPaiementReussi implements ShouldQueue
{
    use InteractsWithQueue;

    /**
     * Create the event listener.
     */
    public function __construct()
    {
        //
    }

    /**
     * Handle the event.
     */
    public function handle(PaiementReussi $event): void
    {
        $paiement = $event->paiement;

        // Envoyer notification à l'utilisateur qui a effectué le paiement
        if ($paiement->user) {
            $paiement->user->notify(new PaiementReussiNotification($paiement));
        }

        // Si le paiement est pour une session, notifier aussi le tuteur
        if ($paiement->type_paiement === 'session' && $paiement->reference_id) {
            $session = \App\Models\Session::find($paiement->reference_id);
            if ($session && $session->tuteur && $session->tuteur->user) {
                // Le tuteur peut être notifié que le paiement a été effectué
                // Vous pouvez créer une notification spécifique pour cela si nécessaire
            }
        }
    }
}
