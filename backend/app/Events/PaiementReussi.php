<?php

namespace App\Events;

use App\Models\Paiement;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PaiementReussi implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public $paiement;

    /**
     * Create a new event instance.
     */
    public function __construct(Paiement $paiement)
    {
        $this->paiement = $paiement->load(['user']);
    }

    /**
     * Get the channels the event should broadcast on.
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('user.' . $this->paiement->user_id),
        ];
    }

    /**
     * The event's broadcast name.
     */
    public function broadcastAs(): string
    {
        return 'paiement.reussi';
    }

    /**
     * Get the data to broadcast.
     */
    public function broadcastWith(): array
    {
        return [
            'paiement' => [
                'id' => $this->paiement->id,
                'montant' => $this->paiement->montant,
                'methode_paiement' => $this->paiement->methode_paiement,
                'statut' => $this->paiement->statut,
            ],
            'message' => 'Paiement réussi',
            'timestamp' => now()->toIso8601String(),
        ];
    }
}



