<?php

namespace App\Events;

use App\Models\Reservation;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
// Désactivé temporairement pour éviter les erreurs si le broadcasting n'est pas configuré
// use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ReservationCreee // implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $reservation;

    /**
     * Create a new event instance.
     */
    public function __construct(Reservation $reservation)
    {
        // Charger les relations seulement si elles ne sont pas déjà chargées
        // Éviter de recharger pour améliorer les performances
        if (!$reservation->relationLoaded('eleve')) {
            $reservation->load(['eleve.user', 'tuteur.user', 'cours']);
        } elseif (!$reservation->relationLoaded('tuteur')) {
            $reservation->load(['tuteur.user', 'cours']);
        } elseif (!$reservation->relationLoaded('cours')) {
            $reservation->load('cours');
        }
        $this->reservation = $reservation;
    }

    // Broadcasting désactivé temporairement
    // Pour réactiver, décommenter ShouldBroadcast et ces méthodes
    
    // /**
    //  * Get the channels the event should broadcast on.
    //  */
    // public function broadcastOn(): array
    // {
    //     return [
    //         new PrivateChannel('tuteur.' . $this->reservation->tuteur_id),
    //         new PrivateChannel('eleve.' . $this->reservation->eleve_id),
    //     ];
    // }

    // /**
    //  * The event's broadcast name.
    //  */
    // public function broadcastAs(): string
    // {
    //     return 'reservation.creee';
    // }

    // /**
    //  * Get the data to broadcast.
    //  */
    // public function broadcastWith(): array
    // {
    //     return [
    //         'reservation' => [
    //             'id' => $this->reservation->id,
    //             'statut' => $this->reservation->statut,
    //             'date_heure_souhaitee' => $this->reservation->date_heure_souhaitee,
    //             'prix' => $this->reservation->prix,
    //             'eleve' => [
    //                 'nom' => $this->reservation->eleve->user->nom ?? '',
    //                 'prenom' => $this->reservation->eleve->user->prenom ?? '',
    //             ],
    //             'tuteur' => [
    //                 'nom' => $this->reservation->tuteur->user->nom ?? '',
    //                 'prenom' => $this->reservation->tuteur->user->prenom ?? '',
    //             ],
    //         ],
    //         'message' => 'Nouvelle réservation reçue',
    //         'timestamp' => now()->toIso8601String(),
    //     ];
    // }
}



