<?php

namespace App\Notifications;

use App\Models\Session;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class RappelSessionNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public $session;
    public $typeRappel; // 'rappel_24h', 'rappel_1h'

    /**
     * Create a new notification instance.
     */
    public function __construct(Session $session, string $typeRappel = 'rappel_24h')
    {
        $this->session = $session->load(['eleve.user', 'tuteur.user', 'cours']);
        $this->typeRappel = $typeRappel;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail', 'database'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        // Utiliser SessionProgrammeeNotification pour les rappels
        // Cette notification est un alias pour SessionProgrammeeNotification avec typeRappel
        $notification = new SessionProgrammeeNotification($this->session, $this->typeRappel);
        return $notification->toMail($notifiable);
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $notification = new SessionProgrammeeNotification($this->session, $this->typeRappel);
        return $notification->toArray($notifiable);
    }
}
