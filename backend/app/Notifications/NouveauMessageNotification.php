<?php

namespace App\Notifications;

use App\Models\Message;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NouveauMessageNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public $message;

    /**
     * Create a new notification instance.
     */
    public function __construct(Message $message)
    {
        $this->message = $message->load(['expediteur', 'destinataire']);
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
        $expediteur = $this->message->expediteur;
        $contenuApercu = \Str::limit($this->message->contenu, 100);

        return (new MailMessage)
                    ->subject('Nouveau message de ' . $expediteur->prenom . ' ' . $expediteur->nom . ' - ' . config('app.name'))
                    ->greeting('Bonjour ' . $notifiable->prenom . ' !')
                    ->line('Vous avez reçu un nouveau message de ' . $expediteur->prenom . ' ' . $expediteur->nom . '.')
                    ->line('**Message :**')
                    ->line($contenuApercu)
                    ->action('Voir le message', url('/messages'))
                    ->line('Merci d\'utiliser ' . config('app.name') . ' !');
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'nouveau_message',
            'message_id' => $this->message->id,
            'expediteur_id' => $this->message->expediteur_id,
            'expediteur_nom' => $this->message->expediteur->prenom . ' ' . $this->message->expediteur->nom,
            'message' => 'Nouveau message de ' . $this->message->expediteur->prenom . ' ' . $this->message->expediteur->nom,
            'contenu_apercu' => \Str::limit($this->message->contenu, 100),
        ];
    }
}
