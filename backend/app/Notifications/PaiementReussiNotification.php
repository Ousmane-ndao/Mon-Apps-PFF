<?php

namespace App\Notifications;

use App\Models\Paiement;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PaiementReussiNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public $paiement;

    /**
     * Create a new notification instance.
     */
    public function __construct(Paiement $paiement)
    {
        $this->paiement = $paiement->load(['user']);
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
        $methodePaiement = match($this->paiement->methode_paiement) {
            'orange_money' => 'Orange Money',
            'wave' => 'Wave',
            'stripe' => 'Carte bancaire',
            'carte_bancaire' => 'Carte bancaire',
            default => $this->paiement->methode_paiement,
        };

        $typePaiement = match($this->paiement->type_paiement) {
            'session' => 'Session de tutorat',
            'abonnement' => 'Abonnement',
            'recharge' => 'Recharge de compte',
            default => 'Paiement',
        };

        return (new MailMessage)
                    ->subject('Paiement réussi - ' . config('app.name'))
                    ->greeting('Bonjour ' . $notifiable->prenom . ' !')
                    ->line('Votre paiement a été traité avec succès.')
                    ->line('**Détails du paiement :**')
                    ->line('- **Type :** ' . $typePaiement)
                    ->line('- **Montant :** ' . number_format($this->paiement->montant, 0, ',', ' ') . ' ' . $this->paiement->devise)
                    ->line('- **Méthode :** ' . $methodePaiement)
                    ->when($this->paiement->frais_plateforme > 0, function ($mail) {
                        return $mail->line('- **Frais de plateforme :** ' . number_format($this->paiement->frais_plateforme, 0, ',', ' ') . ' CFA')
                                    ->line('- **Montant net :** ' . number_format($this->paiement->montant_net, 0, ',', ' ') . ' CFA');
                    })
                    ->when($this->paiement->transaction_id, function ($mail) {
                        return $mail->line('- **Référence transaction :** ' . $this->paiement->transaction_id);
                    })
                    ->when($this->paiement->reference_externe, function ($mail) {
                        return $mail->line('- **Référence externe :** ' . $this->paiement->reference_externe);
                    })
                    ->line('- **Date :** ' . $this->paiement->date_transaction?->locale('fr')->isoFormat('dddd D MMMM YYYY [à] HH:mm') ?? now()->locale('fr')->isoFormat('dddd D MMMM YYYY [à] HH:mm'))
                    ->action('Voir mes paiements', url('/paiements'))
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
            'type' => 'paiement_reussi',
            'paiement_id' => $this->paiement->id,
            'message' => 'Paiement de ' . number_format($this->paiement->montant, 0, ',', ' ') . ' ' . $this->paiement->devise . ' réussi',
            'montant' => $this->paiement->montant,
            'methode_paiement' => $this->paiement->methode_paiement,
            'type_paiement' => $this->paiement->type_paiement,
            'transaction_id' => $this->paiement->transaction_id,
        ];
    }
}
