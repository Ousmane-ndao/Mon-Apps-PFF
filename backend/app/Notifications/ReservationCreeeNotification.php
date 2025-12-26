<?php

namespace App\Notifications;

use App\Models\Reservation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ReservationCreeeNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public $reservation;

    /**
     * Create a new notification instance.
     */
    public function __construct(Reservation $reservation)
    {
        $this->reservation = $reservation->load(['eleve.user', 'tuteur.user', 'cours']);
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
            ? $this->reservation->eleve->user 
            : $this->reservation->tuteur->user;

        $dateHeure = \Carbon\Carbon::parse($this->reservation->date_heure_souhaitee)
            ->locale('fr')
            ->isoFormat('dddd D MMMM YYYY [à] HH:mm');

        return (new MailMessage)
                    ->subject($isTuteur 
                        ? 'Nouvelle réservation reçue - ' . config('app.name')
                        : 'Réservation créée avec succès - ' . config('app.name'))
                    ->greeting($isTuteur 
                        ? 'Bonjour ' . $notifiable->prenom . ' !'
                        : 'Bonjour ' . $notifiable->prenom . ' !')
                    ->line($isTuteur
                        ? 'Vous avez reçu une nouvelle réservation de ' . $autrePersonne->prenom . ' ' . $autrePersonne->nom . '.'
                        : 'Votre réservation a été créée avec succès avec ' . $autrePersonne->prenom . ' ' . $autrePersonne->nom . '.')
                    ->line('**Détails de la réservation :**')
                    ->line('- **Date et heure :** ' . $dateHeure)
                    ->line('- **Durée :** ' . $this->reservation->duree_minutes . ' minutes')
                    ->line('- **Prix :** ' . number_format($this->reservation->prix, 0, ',', ' ') . ' CFA')
                    ->when($this->reservation->cours, function ($mail) {
                        return $mail->line('- **Cours :** ' . $this->reservation->cours->titre);
                    })
                    ->when($this->reservation->notes, function ($mail) {
                        return $mail->line('- **Notes :** ' . $this->reservation->notes);
                    })
                    ->line($isTuteur
                        ? 'Veuillez confirmer ou annuler cette réservation dans votre espace tuteur.'
                        : 'Le tuteur recevra une notification et pourra confirmer votre réservation.')
                    ->action($isTuteur 
                        ? 'Voir la réservation' 
                        : 'Voir mes réservations', 
                        url('/reservations'))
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
            'type' => 'reservation_creee',
            'reservation_id' => $this->reservation->id,
            'message' => $notifiable->role === 'tuteur'
                ? 'Nouvelle réservation reçue de ' . $this->reservation->eleve->user->prenom . ' ' . $this->reservation->eleve->user->nom
                : 'Votre réservation a été créée avec succès',
            'date_heure_souhaitee' => $this->reservation->date_heure_souhaitee->toIso8601String(),
            'prix' => $this->reservation->prix,
        ];
    }
}
