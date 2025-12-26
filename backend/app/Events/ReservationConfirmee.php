<?php

namespace App\Events;

use App\Models\Reservation;
use App\Models\Session;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ReservationConfirmee implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $reservation;
    public $session;

    /**
     * Create a new event instance.
     */
    public function __construct(Reservation $reservation, Session $session)
    {
        $this->reservation = $reservation->load(['eleve.user', 'tuteur.user', 'cours']);
        $this->session = $session->load(['eleve.user', 'tuteur.user', 'cours']);
    }

    /**
     * Get the channels the event should broadcast on.
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('tuteur.' . $this->reservation->tuteur_id),
            new PrivateChannel('eleve.' . $this->reservation->eleve_id),
        ];
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'reservation.confirmee';
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        return [
            'reservation' => [
                'id' => $this->reservation->id,
                'statut' => $this->reservation->statut,
            ],
            'session' => [
                'id' => $this->session->id,
                'titre' => $this->session->titre,
                'date_heure_debut' => $this->session->date_heure_debut,
                'lien_videoconference' => $this->session->lien_videoconference,
            ],
            'message' => 'Réservation confirmée - Session créée',
            'timestamp' => now()->toIso8601String(),
        ];
    }
}



