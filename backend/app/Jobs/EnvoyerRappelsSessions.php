<?php

namespace App\Jobs;

use App\Models\Session;
use App\Notifications\SessionProgrammeeNotification;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class EnvoyerRappelsSessions implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $typeRappel; // 'rappel_24h' ou 'rappel_1h'

    /**
     * Create a new job instance.
     */
    public function __construct(string $typeRappel = 'rappel_24h')
    {
        $this->typeRappel = $typeRappel;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $now = now();
        
        // Définir la plage de temps pour les rappels
        if ($this->typeRappel === 'rappel_24h') {
            // Sessions dans 24h (± 1h de marge)
            $debut = $now->copy()->addHours(23);
            $fin = $now->copy()->addHours(25);
        } elseif ($this->typeRappel === 'rappel_1h') {
            // Sessions dans 1h (± 15 minutes de marge)
            $debut = $now->copy()->addMinutes(45);
            $fin = $now->copy()->addMinutes(75);
        } else {
            Log::warning('Type de rappel inconnu', ['type' => $this->typeRappel]);
            return;
        }

        // Récupérer les sessions programmées dans la plage de temps
        $sessions = Session::where('statut', 'programmee')
            ->whereBetween('date_heure_debut', [$debut, $fin])
            ->with(['tuteur.user', 'eleve.user', 'cours'])
            ->get();

        Log::info('Envoi des rappels de sessions', [
            'type' => $this->typeRappel,
            'nombre' => $sessions->count()
        ]);

        foreach ($sessions as $session) {
            try {
                // Envoyer notification au tuteur
                if ($session->tuteur && $session->tuteur->user) {
                    $session->tuteur->user->notify(new SessionProgrammeeNotification($session, $this->typeRappel));
                }

                // Envoyer notification à l'élève
                if ($session->eleve && $session->eleve->user) {
                    $session->eleve->user->notify(new SessionProgrammeeNotification($session, $this->typeRappel));
                }

                Log::info('Rappel de session envoyé', [
                    'session_id' => $session->id,
                    'type' => $this->typeRappel,
                    'date_heure_debut' => $session->date_heure_debut
                ]);
            } catch (\Exception $e) {
                Log::error('Erreur lors de l\'envoi du rappel de session', [
                    'session_id' => $session->id,
                    'type' => $this->typeRappel,
                    'error' => $e->getMessage()
                ]);
            }
        }
    }
}
