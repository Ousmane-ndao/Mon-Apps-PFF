<?php

namespace App\Listeners;

use App\Events\ReservationConfirmee;
use App\Notifications\SessionProgrammeeNotification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;

class EnvoyerNotificationReservationConfirmee implements ShouldQueue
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
    public function handle(ReservationConfirmee $event): void
    {
        $session = $event->session;

        // Envoyer notification de session programmée au tuteur
        if ($session->tuteur && $session->tuteur->user) {
            $session->tuteur->user->notify(new SessionProgrammeeNotification($session, 'confirmation'));
        }

        // Envoyer notification de session programmée à l'élève
        if ($session->eleve && $session->eleve->user) {
            $session->eleve->user->notify(new SessionProgrammeeNotification($session, 'confirmation'));
        }
    }
}
