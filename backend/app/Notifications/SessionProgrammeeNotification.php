<?php

namespace App\Notifications;

use App\Models\Session;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SessionProgrammeeNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public $session;
    public $typeRappel; // 'confirmation', 'rappel_24h', 'rappel_1h'

    /**
     * Create a new notification instance.
     */
    public function __construct(Session $session, string $typeRappel = 'confirmation')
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
        $isTuteur = $notifiable->role === 'tuteur';
        $autrePersonne = $isTuteur 
            ? $this->session->eleve->user 
            : $this->session->tuteur->user;

        $dateHeure = \Carbon\Carbon::parse($this->session->date_heure_debut)
            ->locale('fr')
            ->isoFormat('dddd D MMMM YYYY [à] HH:mm');

        $sujet = match($this->typeRappel) {
            'rappel_24h' => 'Rappel : Session dans 24h - ' . config('app.name'),
            'rappel_1h' => 'Rappel : Session dans 1 heure - ' . config('app.name'),
            default => 'Session programmée - ' . config('app.name'),
        };

        $message = (new MailMessage)
                    ->subject($sujet)
                    ->greeting('Bonjour ' . $notifiable->prenom . ' !');

        if ($this->typeRappel === 'rappel_24h') {
            $message->line('Rappel : Vous avez une session prévue demain avec ' . $autrePersonne->prenom . ' ' . $autrePersonne->nom . '.');
        } elseif ($this->typeRappel === 'rappel_1h') {
            $message->line('Rappel : Vous avez une session dans 1 heure avec ' . $autrePersonne->prenom . ' ' . $autrePersonne->nom . '.');
        } else {
            $message->line('Une session a été programmée avec ' . $autrePersonne->prenom . ' ' . $autrePersonne->nom . '.');
        }

        $message->line('**Détails de la session :**')
                ->line('- **Titre :** ' . $this->session->titre)
                ->line('- **Date et heure :** ' . $dateHeure)
                ->line('- **Durée :** ' . $this->session->duree_minutes . ' minutes')
                ->line('- **Prix :** ' . number_format($this->session->prix, 0, ',', ' ') . ' CFA');

        if ($this->session->cours) {
            $message->line('- **Cours :** ' . $this->session->cours->titre);
        }

        if ($this->session->lien_videoconference) {
            $message->line('- **Lien vidéoconférence :** ' . $this->session->lien_videoconference);
        }

        if ($this->session->description) {
            $message->line('- **Description :** ' . $this->session->description);
        }

        $message->action('Voir la session', url('/sessions/' . $this->session->id))
                ->line('Merci d\'utiliser ' . config('app.name') . ' !');

        return $message;
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'type' => 'session_programmee',
            'session_id' => $this->session->id,
            'type_rappel' => $this->typeRappel,
            'message' => match($this->typeRappel) {
                'rappel_24h' => 'Rappel : Session dans 24h avec ' . ($notifiable->role === 'tuteur' 
                    ? $this->session->eleve->user->prenom . ' ' . $this->session->eleve->user->nom
                    : $this->session->tuteur->user->prenom . ' ' . $this->session->tuteur->user->nom),
                'rappel_1h' => 'Rappel : Session dans 1 heure',
                default => 'Session programmée',
            },
            'date_heure_debut' => $this->session->date_heure_debut->toIso8601String(),
            'lien_videoconference' => $this->session->lien_videoconference,
        ];
    }
}
