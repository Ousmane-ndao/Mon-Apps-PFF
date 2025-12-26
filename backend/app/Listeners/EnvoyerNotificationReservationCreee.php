<?php

namespace App\Listeners;

use App\Events\ReservationCreee;
use App\Notifications\ReservationCreeeNotification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;

class EnvoyerNotificationReservationCreee implements ShouldQueue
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
    public function handle(ReservationCreee $event): void
    {
        $reservation = $event->reservation;

        // Envoyer notification au tuteur
        if ($reservation->tuteur && $reservation->tuteur->user) {
            $reservation->tuteur->user->notify(new ReservationCreeeNotification($reservation));
        }

        // Envoyer notification à l'élève
        if ($reservation->eleve && $reservation->eleve->user) {
            $reservation->eleve->user->notify(new ReservationCreeeNotification($reservation));
        }
    }
}
